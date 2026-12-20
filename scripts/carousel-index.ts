import { currentAnalysis } from '../core/analysis.ts'
import { correctDesktopGrids } from '../core/responsive-grid.ts'
import { carouselVersion, isCarouselAnalysis, needsCarouselAnalysis, type CarouselAnalysis } from '../core/carousel.ts'
import type { Catalogue, Project } from '../core/catalogue.ts'
import { resolveProject } from '../core/search.ts'
import { measure, ready } from './carousel-behavior.ts'
import { inspectCarouselSource } from './carousels.ts'
import { saveCatalogue, settings } from './files.ts'
import { measureLandingViews } from './landing-views.ts'

export function carouselQueue(selected: Project[], force = false) {
  return selected.filter(p => p.indexingStatus === 'indexed' && (force || needsCarouselAnalysis(p)))
}

// Work on detached source snapshots until both viewport visits have succeeded.
export async function analyseCarousels(catalogue: Catalogue, selected: Project[], force = false,
  inspect = inspectCarouselSource) {
  const jobs = carouselQueue(selected, force)
  console.log('Carousel projects queued:', jobs.length)
  if (!jobs.length) return 0
  const sources = new Map<Project, CarouselAnalysis>()
  let failures = 0
  let completed = 0
  function failed(p: Project, reason: unknown) {
    p.carouselAnalysisPending = true
    failures++
    console.error('Carousel failed', ++completed + '/' + jobs.length, p.fullName, String(reason).split('\n')[0])
  }
  function publish(p: Project, analysis: CarouselAnalysis) {
    const result = { ...analysis, version: carouselVersion }
    if (!isCarouselAnalysis(result)) throw Error('Invalid carousel measurement')
    p.carouselAnalysis = result
    delete p.carouselAnalysisPending
    correctDesktopGrids(p)
    console.log('Carousel indexed', ++completed + '/' + jobs.length, p.fullName, result.status, result.carousels.length)
  }
  const queue = jobs.values()
  async function scan() {
    for (const p of queue) {
      try {
        const a = await inspect(p)
        if (a.status === 'failed' || a.issues.some(s => s.startsWith('Script unavailable:'))) {
          throw Error(a.issues.join(', '))
        }
        if (a.url !== p.deployedUrl || a.revision !== p.lastIndexedRevision) throw Error('Stale source')
        if (a.carousels.length) sources.set(p, a)
        else {
          if (currentAnalysis(p)?.components.carousel) {
            a.status = 'partial'
            a.issues.push('Desktop carousel without a matched source instance')
          }
          publish(p, a)
        }
      } catch (error) { failed(p, error) }
    }
  }
  await Promise.all(Array.from({ length: 4 }, scan))
  // Start larger projects first so a single multi-instance page cannot trail the queue.
  const visits = [...sources.keys()].sort((a, b) =>
    sources.get(b)!.carousels.length - sources.get(a)!.carousels.length)
  console.log('Carousel browser projects:', visits.length)
  if (visits.length) {
    await measureLandingViews(visits, (page, p) => measure(page, sources.get(p)!.carousels, true),
      (p, pair) => {
        const analysis = sources.get(p)!
        for (const width of ['desktop', 'mobile'] as const) {
          pair[width].forEach((sample, i) => {
            const c = analysis.carousels[i]
            c[width] = sample.view
            for (const issue of sample.issues) {
              analysis.status = 'partial'
              analysis.issues.push(width + ' ' + c.selector + ': ' + issue)
            }
          })
        }
        publish(p, analysis)
      }, p => failed(p, 'Incomplete viewport pair'), ready)
  }
  await saveCatalogue(catalogue)
  return failures
}

async function main() {
  const args = process.argv.slice(2)
  const names = args.filter(n => !n.startsWith('-'))
  const all = args.includes('--all'), force = args.includes('--force')
  if (args.some(n => n.startsWith('-') && !['--all', '--force', '--dry-run'].includes(n))
    || (all ? names.length || force : !names.length || names.length > 20)) {
    throw Error('Specify 1–20 project names [--force] or --all, optionally with --dry-run')
  }
  const { catalogue } = await settings()
  const selected = all ? catalogue.projects : [...new Set(names.map(n => resolveProject(catalogue.projects, n)))]
  if (args.includes('--dry-run')) {
    const jobs = carouselQueue(selected, force)
    console.log('Carousel projects queued:', jobs.length)
    console.log('Pending retries:', jobs.filter(p => p.carouselAnalysisPending).length)
    console.log('With cached desktop carousel:', jobs.filter(p => currentAnalysis(p)?.components.carousel).length)
    return
  }
  if (await analyseCarousels(catalogue, selected, force)) process.exitCode = 2
}

if (import.meta.main) main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
