import { classify, project } from '../core/classification.ts'
import { legalFormat } from '../core/evidence.ts'
import { github, inspect } from './inspect.ts'
import { inputs, save, saveCatalogue } from './files.ts'

async function main() {
  const { config, repos, catalogue } = await inputs()
  const client = process.argv.includes('--pages-only') ? undefined : github()
  const evidence = await inspect(repos.filter(repo => repo.hasPages), client)
  const results = repos.map(repo => classify(repo, evidence.get(repo.fullName) ?? { errors: [] }, config))
  const candidates = results.filter((_, i) => repos[i].hasPages)
  const accepted = candidates.filter(r => r.decision === 'accepted').length
  const uncertain = candidates.filter(r => r.decision === 'needs review').map(r => r.fullName)
  const expected = 298
  const summary = {
    total: repos.length, deployed: candidates.length, accepted,
    rejected: candidates.filter(r => r.decision === 'rejected').length,
    needsReview: uncertain.length, expected, difference: accepted - expected,
    inspectedTrees: candidates.filter(r => r.evidence.tree).length,
    inspectionErrors: candidates.filter(r => r.evidence.errors.length).length,
  }
  const previous = new Map(catalogue.projects.map(p => [p.fullName.toLowerCase(), p]))
  const projects = results.flatMap((result, i) => {
    const old = previous.get(result.fullName.toLowerCase())
    if (result.decision === 'accepted') {
      const entry = project(repos[i], result.evidence.tree?.revision ?? old?.lastIndexedRevision ?? null)
      entry.legalFormat = legalFormat(result.evidence)
      if (old?.screenshots && old.fullName === entry.fullName) entry.screenshots = old.screenshots
      if (old?.privacyScreenshots && old.fullName === entry.fullName) entry.privacyScreenshots = old.privacyScreenshots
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
      if (old?.analysisPending || !old || old.lastIndexedRevision !== entry.lastIndexedRevision) entry.analysisPending = true
      return [entry]
    }
    if (old && result.decision === 'needs review' && result.evidence.errors.length) return [old]
    return []
  })
  await save('discovery/classification.json', {
    schemaVersion: 1, sourceAccount: config.sourceAccount, summary, uncertain, results,
  })
  console.log(JSON.stringify({ summary, uncertain }, null, 2))
  if (client && summary.inspectedTrees < candidates.length) {
    throw new Error('Source inspection incomplete. Report saved, catalogue unchanged. Retry after checking gh and API limits.')
  }
  await saveCatalogue({ schemaVersion: 1, projects })
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : 'Classification failed')
  process.exitCode = 1
})
