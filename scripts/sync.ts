import { mkdir } from 'node:fs/promises'
import { classify, override, project, type Decision } from '../core/classification.ts'
import { legalFormat } from '../core/evidence.ts'
import { discover, type Repository } from './discovery.ts'
import { readOptional, save, saveCatalogue, settings } from './files.ts'
import { github, inspect } from './inspect.ts'
import { screenshots } from './screenshots.ts'
import { analyse } from './analyse.ts'
import { menus } from './menus.ts'
import { analyseLegal } from './legal.ts'
import { analyseHeaders } from './headers.ts'
import { analyseContainers } from './containers.ts'
import { analyseFooters } from './footers.ts'
import { analyseCarousels } from './carousel-index.ts'

interface Check {
  pushedAt: string | null
  branch: string | null
  url: string
  revision: string
  included: boolean
  decision: Decision
}

const statePath = 'sync-state.json'

async function main() {
  const { config, catalogue, account } = await settings()
  const client = github()
  // Keep the sync credential out of browser subprocesses launched below.
  delete process.env.GITHUB_TOKEN
  const raw = await readOptional(statePath)
  const state = raw && JSON.parse(raw.toString())
  if (state && (state.schemaVersion !== 1 || !state.checks)) throw new Error('Invalid sync state')
  const checks: Record<string, Check> = state?.sourceAccount === account ? state.checks : {}
  const projects = new Map(catalogue.projects.map(p => [p.fullName.toLowerCase(), p]))
  for (const name of config.exclude) {
    projects.delete(name.toLowerCase())
    delete checks[name.toLowerCase()]
  }

  await mkdir('discovery', { recursive: true })
  const report = await discover(client, account)
  const partial = !report.listingComplete || report.failures.length || report.summary.pagesUnknown
    || report.summary.unresolvedUrls
  const path = partial ? 'discovery/repositories.partial.json' : 'discovery/repositories.json'
  const previous = await readOptional(path)
  // Keep the original timestamp if this snapshot is otherwise identical.
  if (previous) {
    const old = JSON.parse(previous.toString())
    if (JSON.stringify({ ...report, discoveredAt: old.discoveredAt }) === JSON.stringify(old)) {
      report.discoveredAt = old.discoveredAt
    }
  }
  await save(path, report)
  for (const issue of report.failures) console.error(issue)
  const changed: Repository[] = []
  const ready = new Set<string>()
  let skipped = 0
  let failed = 0
  for (const repo of report.repositories) {
    const key = repo.fullName.toLowerCase()
    if (key.split('/')[0] !== account.toLowerCase()) throw new Error('Unexpected repository owner')
    const manual = override(config, key)
    if (manual === 'rejected' || !repo.hasPages || !repo.deployedUrl) continue
    // Publishing this catalogue must not trigger another inspection of itself.
    if (!manual && key === process.env.GITHUB_REPOSITORY?.toLowerCase()) continue
    const last = checks[key]
    const old = projects.get(key)
    const current = last && repo.pushedAt && last.pushedAt === repo.pushedAt
      && last.branch === repo.defaultBranch && last.url === repo.deployedUrl
      && last.included === (manual === 'accepted')
      && (last.decision === 'accepted'
        ? old?.indexingStatus === 'indexed' && old.lastIndexedRevision === last.revision
          && old.deployedUrl === repo.deployedUrl && old.fullName === repo.fullName
        : !old || last.decision === 'needs review')
    if (current) {
      skipped++
      if (old && last.decision === 'accepted') ready.add(key)
    } else changed.push(repo)
  }

  const evidence = await inspect(changed, client)
  const results = []
  for (const repo of changed) {
    const key = repo.fullName.toLowerCase()
    const item = evidence.get(repo.fullName)!
    const result = classify(repo, item, config)
    results.push(result)
    if (item.errors.length || !item.tree || !item.page) {
      failed++
      console.error(repo.fullName, 'Incomplete inspection', item.errors)
      continue
    }
    const revision = item.tree.revision
    checks[key] = {
      pushedAt: repo.pushedAt, branch: repo.defaultBranch, url: repo.deployedUrl!,
      revision, included: override(config, key) === 'accepted', decision: result.decision,
    }
    if (result.decision === 'rejected') projects.delete(key)
    if (result.decision !== 'accepted') continue
    const old = projects.get(key)
    const entry = project(repo, revision)
    entry.legalFormat = legalFormat(item)
    if (old?.fullName === repo.fullName && old.screenshots) entry.screenshots = old.screenshots
    if (old?.fullName === repo.fullName && old.privacyScreenshots) entry.privacyScreenshots = old.privacyScreenshots
    if (old?.analysis) entry.analysis = old.analysis
    if (old?.legalAnalysis) entry.legalAnalysis = old.legalAnalysis
    if (old?.legalAnalysisPending) entry.legalAnalysisPending = true
    if (old?.headerAnalysis) entry.headerAnalysis = old.headerAnalysis
    if (old?.headerAnalysisPending) entry.headerAnalysisPending = true
    if (old?.footerAnalysis) entry.footerAnalysis = old.footerAnalysis
    if (old?.footerAnalysisPending) entry.footerAnalysisPending = true
    if (old?.carouselAnalysis) entry.carouselAnalysis = old.carouselAnalysis
    if (old?.carouselAnalysisPending) entry.carouselAnalysisPending = true
    if (old?.containerAnalysis) entry.containerAnalysis = old.containerAnalysis
    if (old?.containerAnalysisPending) entry.containerAnalysisPending = true
    if (!old?.analysis || old.analysisPending) entry.analysisPending = true
    projects.set(key, entry)
    ready.add(key)
  }
  if (results.length) await save('discovery/sync-inspections.json', results)
  catalogue.projects = [...projects.values()]
  await saveCatalogue(catalogue)
  await save(statePath, { schemaVersion: 1, sourceAccount: account, checks })
  const eligible = catalogue.projects.filter(p => ready.has(p.fullName.toLowerCase()))
  const captureFailures = await screenshots(catalogue, eligible)
  const analysisFailures = await analyse(catalogue, eligible)
  const menuFailures = await menus(catalogue, eligible)
  const legalFailures = await analyseLegal(catalogue, eligible)
  const privacyCaptureFailures = await screenshots(catalogue, eligible, false, 'privacyScreenshots')
  const headerFailures = await analyseHeaders(catalogue, eligible)
  const footerFailures = await analyseFooters(catalogue, eligible)
  const carouselFailures = await analyseCarousels(catalogue, eligible)
  const containerFailures = await analyseContainers(catalogue, eligible)
  console.log(JSON.stringify({ ...report.summary, inspected: changed.length, skipped, failed,
    captureFailures, analysisFailures, menuFailures, legalFailures, privacyCaptureFailures, headerFailures, footerFailures,
    carouselFailures, containerFailures, published: projects.size }))
  if (partial || failed || captureFailures || analysisFailures || menuFailures || legalFailures || privacyCaptureFailures
    || headerFailures || footerFailures || carouselFailures || containerFailures) {
    process.exitCode = 2
  }
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : 'Synchronization failed')
  process.exitCode = 1
})
