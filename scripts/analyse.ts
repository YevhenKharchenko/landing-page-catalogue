import { chromium } from 'playwright'
import { analysisVersion, currentAnalysis, isAnalysis } from '../core/analysis.ts'
import type { Catalogue, Project } from '../core/catalogue.ts'
import type { Evidence } from '../core/evidence.ts'
import { readOptional, saveCatalogue, settings } from './files.ts'
import { measure } from './measure.ts'
import { resolveProject } from '../core/search.ts'

export async function analyse(catalogue: Catalogue, selected: Project[], force = false) {
  // A previously failed mobile capture may have succeeded since desktop analysis.
  for (const p of selected) {
    const cached = currentAnalysis(p)
    const menu = p.screenshots?.['mobile-menu']
    if (cached && !cached.components['burger menu'] && menu?.status === 'success'
      && menu.revision === cached.revision && menu.url === cached.url) {
      cached.components['burger menu'] = true
      await saveCatalogue(catalogue)
    }
  }
  const jobs = selected.filter(p => force || !currentAnalysis(p) || p.analysisPending)
  console.log('Projects requiring analysis:', jobs.length)
  if (!jobs.length) return 0
  const raw = await readOptional('discovery/inspections.json')
  const cache: Record<string, Evidence> = raw ? JSON.parse(raw.toString()) : {}
  const browser = await chromium.launch()
  let failures = 0
  try {
    for (const p of jobs) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce',
        serviceWorkers: 'block', acceptDownloads: false })
      try {
        const { deployedUrl: url, lastIndexedRevision: revision } = p
        if (!url || !revision) throw new Error('Missing deployment or revision')
        const response = await page.goto(url, { timeout: 25000 })
        if (!response?.ok() || !response.headers()['content-type']?.includes('text/html')) {
          throw new Error('Expected deployed HTML, HTTP ' + response?.status())
        }
        await page.evaluate(() => document.fonts.ready.then(() => undefined))
        const result = await page.evaluate(measure)
        const tree = cache[p.fullName]?.tree
        const source = tree?.revision === revision ? tree : undefined
        const menu = p.screenshots?.['mobile-menu']
        const burger = menu?.status === 'success' && menu.revision === revision && menu.url === url
        if (source?.vite) result.technologies.push('Vite')
        const analysis = {
          version: analysisVersion, revision, url, ...result,
          mobileMenu: currentAnalysis(p)?.mobileMenu,
          components: { ...result.components, 'burger menu': burger || null },
          structure: source ? { entries: source.entries, partials: source.partials }
            : p.analysis?.revision === revision ? p.analysis.structure : null,
        }
        if (!isAnalysis(analysis)) throw new Error('Invalid analysis')
        p.analysis = analysis
        delete p.analysisPending
        console.log(p.fullName, analysis.heroLayout, analysis.sectionCount)
      } catch (error) {
        failures++
        p.analysisPending = true
        console.error(p.fullName, error instanceof Error ? error.message.split('\n')[0] : 'Analysis failed')
      } finally {
        await page.close()
      }
    }
    await saveCatalogue(catalogue)
  } finally {
    await browser.close()
  }
  return failures
}

async function main() {
  const { catalogue } = await settings()
  const args = process.argv.slice(2)
  const names = args.filter(arg => arg !== '--force')
  if (!names.length) throw new Error('Specify repository names or --all')
  const projects = names.length === 1 && names[0] === '--all' ? catalogue.projects
    : names.map(name => resolveProject(catalogue.projects, name))
  if (await analyse(catalogue, [...new Set(projects)], args.includes('--force'))) process.exitCode = 2
}

if (import.meta.main) main().catch(error => {
  console.error(error instanceof Error ? error.message : 'Analysis failed')
  process.exitCode = 1
})
