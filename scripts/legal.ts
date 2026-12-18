import { legalAnalysisVersion, needsLegalAnalysis, type Catalogue, type LegalAnalysis, type Project } from '../core/catalogue.ts'
import type { Evidence } from '../core/evidence.ts'
import { resolveProject } from '../core/search.ts'
import { readOptional, saveCatalogue, settings } from './files.ts'
import { documents, fragmentMenu, landingLinks, privacyNavigation } from './legal-html.ts'

type Inspection = Pick<Evidence, 'page' | 'tree'> & { url: string | null }

async function readHtml(url: string) {
  const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(15000) })
  if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) {
    throw new Error('Expected HTML, HTTP ' + response.status)
  }
  return response.text()
}

export async function inspectLegal(project: Project, cached?: Inspection, read = readHtml): Promise<LegalAnalysis> {
  const { deployedUrl: url, lastIndexedRevision: revision } = project
  if (!url || !revision) throw new Error('Missing deployment or revision')
  const site = new URL(url)
  if (site.protocol !== 'https:' || site.host !== project.fullName.split('/')[0].toLowerCase() + '.github.io') {
    throw new Error('Expected owner GitHub Pages deployment')
  }
  const page = cached?.url === url && cached.tree?.revision === revision ? cached.page : undefined
  let docs = documents(url, (page?.links ?? []).map(href => ({ href })))
  // Older inspections omit anchor labels, including the meaning of PDF fragments.
  let landing: string | undefined
  if (!docs.privacy || !docs.terms) {
    landing = await read(url)
    docs = documents(url, landingLinks(landing))
  }
  let nav: LegalAnalysis['privacyNavigation'] = 'unknown'
  if (docs.privacy?.format === 'PDF') nav = 'not-applicable'
  else if (docs.privacy && new URL(docs.privacy.url).origin === site.origin) {
    const html = await read(docs.privacy.url)
    nav = privacyNavigation(html, docs.privacy.url, url)
    const menu = nav === 'unknown' && fragmentMenu(html)
    if (menu && menu.links.every(link => !menu.ids.has(link.slice(1)))) {
      const home = fragmentMenu(landing ?? await read(url))
      if (home && home.links.length === menu.links.length
        && menu.links.every((link, i) => home.links[i] === link && home.ids.has(link.slice(1)))) nav = 'full'
    }
  }
  return { version: legalAnalysisVersion, revision, url, ...docs, privacyNavigation: nav }
}

export async function analyseLegal(catalogue: Catalogue, selected: Project[]) {
  const jobs = selected.filter(needsLegalAnalysis)
  console.log('Projects requiring legal analysis:', jobs.length)
  if (!jobs.length) return 0
  const raw = await readOptional('discovery/inspections.json')
  const cache: Record<string, Inspection> = raw ? JSON.parse(raw.toString()) : {}
  const queue = jobs.values()
  let failures = 0
  async function worker() {
    for (const project of queue) {
      try {
        project.legalAnalysis = await inspectLegal(project, cache[project.fullName])
        delete project.legalAnalysisPending
      } catch (error) {
        project.legalAnalysisPending = true
        failures++
        console.error(project.fullName, error instanceof Error ? error.message : 'Legal inspection failed')
      }
    }
  }
  await Promise.all(Array.from({ length: 3 }, worker))
  await saveCatalogue(catalogue)
  return failures
}

async function main() {
  const names = process.argv.slice(2)
  if (!names.length) throw new Error('Specify repository names or --all')
  const { catalogue } = await settings()
  const selected = names.length === 1 && names[0] === '--all' ? catalogue.projects
    : [...new Set(names.map(n => resolveProject(catalogue.projects, n)))]
  if (await analyseLegal(catalogue, selected)) process.exitCode = 2
}

if (import.meta.main) main().catch(error => {
  console.error(error instanceof Error ? error.message : 'Legal inspection failed')
  process.exitCode = 1
})
