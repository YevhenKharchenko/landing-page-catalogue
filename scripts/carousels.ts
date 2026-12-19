import { carouselSourceVersion, isCarouselAnalysis, type CarouselAnalysis } from '../core/carousel.ts'
import type { Project } from '../core/catalogue.ts'
import { resolveProject } from '../core/search.ts'
import { settings } from './files.ts'
import { extractCarouselAnalysis, scriptSources } from './carousel-source.ts'

async function read(url: URL) {
  const response = await fetch(url, { signal: AbortSignal.timeout(15000), redirect: 'error' })
  if (!response.ok) throw new Error('HTTP ' + response.status)
  return response.text()
}

export async function inspectCarouselSource(project: Project, load = read): Promise<CarouselAnalysis> {
  const { deployedUrl: url, lastIndexedRevision: revision } = project
  if (!url || !revision) throw new Error('Missing deployment or revision for ' + project.fullName)
  const base = new URL(url)
  let html: string
  try { html = await load(base) }
  catch {
    return { version: carouselSourceVersion, url, revision, status: 'failed', carousels: [], issues: ['Landing page unavailable'] }
  }
  const issues: string[] = []
  const scripts: string[] = []
  for (const { src, code } of scriptSources(html)) {
    if (!src) {
      scripts.push(code)
      continue
    }
    const target = URL.parse(src, base)
    if (!target || target.origin !== base.origin || target.username || target.password
      || !target.pathname.startsWith(new URL('.', base).pathname)) {
      issues.push('Skipped external script')
      continue
    }
    try { scripts.push(await load(target)) }
    catch { issues.push('Script unavailable: ' + target.pathname) }
  }
  return extractCarouselAnalysis({ html, scripts, revision, url, issues })
}

async function main() {
  const args = process.argv.slice(2)
  if (!args.length || args.length > 14 || args.some(n => n.startsWith('-'))) {
    throw new Error('Specify 1–14 project names')
  }
  const { catalogue } = await settings()
  const projects = new Set(args.map(n => resolveProject(catalogue.projects, n)))
  const results = []
  for (const project of projects) {
    const carouselAnalysis = await inspectCarouselSource(project)
    if (!isCarouselAnalysis(carouselAnalysis)) throw new Error('Invalid extraction for ' + project.fullName)
    if (carouselAnalysis.status === 'failed') process.exitCode = 2
    results.push({ fullName: project.fullName, carouselAnalysis })
  }
  console.log(JSON.stringify(results, null, 2))
}

if (import.meta.main) main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
