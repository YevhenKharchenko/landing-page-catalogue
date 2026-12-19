import { readFile } from 'node:fs/promises'
import type { Project } from '../core/catalogue.ts'
import { carouselSourceVersion, currentCarouselAnalysis, isCarouselAnalysis } from '../core/carousel.ts'
import { measureCarouselViews } from './carousel-view.ts'
import { measureLandingViews } from './landing-views.ts'
import { settings, save } from './files.ts'

export function pilotProjects(input: unknown, catalogue: Project[]) {
  if (!Array.isArray(input) || !input.length || input.length > 14) throw new Error('Expected 1–14 source reports')
  const names = new Set<string>()
  return input.map(({ fullName, carouselAnalysis }) => {
    const project = catalogue.find(p => p.fullName === fullName)
    if (!project || names.has(fullName) || !isCarouselAnalysis(carouselAnalysis)
      || !currentCarouselAnalysis({ ...project, carouselAnalysis }, carouselSourceVersion) || !carouselAnalysis.carousels.length) {
      throw new Error('Unknown, duplicate, stale or invalid source report: ' + fullName)
    }
    names.add(fullName)
    return { ...project, carouselAnalysis: structuredClone(carouselAnalysis) }
  })
}

async function main() {
  const [file, ...extra] = process.argv.slice(2)
  if (!file || extra.length) throw new Error('Specify one carousel source JSON report')
  const { catalogue } = await settings()
  const jobs = pilotProjects(JSON.parse(await readFile(file, 'utf8')), catalogue.projects)
  const failures = await measureLandingViews(jobs, (page, p) =>
    measureCarouselViews(page, p.carouselAnalysis!.carousels), (p, pair) => {
    const analysis = p.carouselAnalysis!
    for (const width of ['desktop', 'mobile'] as const) {
      analysis.carousels.forEach((c, i) => {
        const view = pair[width][i]
        if (!view) throw new Error('Unresolved ' + width + ' root: ' + c.selector)
        c[width] = view
      })
    }
    if (!isCarouselAnalysis(analysis)) throw new Error('Invalid measurement')
  }, () => {})
  if (failures) throw new Error('Incomplete pilot. Previous report preserved.')
  await save('discovery/stage22-geometry-pilot.json', jobs.map(({ fullName, carouselAnalysis }) =>
    ({ fullName, carouselAnalysis })))
}

if (import.meta.main) main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
