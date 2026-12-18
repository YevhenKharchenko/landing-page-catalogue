import type { Catalogue, Project } from '../core/catalogue.ts'
import { needsHeaderAnalysis, headerVersion } from '../core/header.ts'
import { resolveProject } from '../core/search.ts'
import { saveCatalogue, settings } from './files.ts'
import { measureLandingViews } from './landing-views.ts'
import { measureHeader } from './header-view.ts'

export async function analyseHeaders(catalogue: Catalogue, selected: Project[], force = false, dryRun = false) {
  const jobs = force ? selected : selected.filter(needsHeaderAnalysis)
  console.log('Header projects queued:', jobs.length)
  if (!jobs.length || dryRun) return 0
  const failures = await measureLandingViews(jobs, measureHeader, (p, pair) => {
    p.headerAnalysis = { version: headerVersion, ...pair }
    delete p.headerAnalysisPending
  }, p => { p.headerAnalysisPending = true })
  await saveCatalogue(catalogue)
  return failures
}

async function main() {
  const args = process.argv.slice(2)
  const names = args.filter(n => !n.startsWith('--'))
  const all = args.includes('--all')
  const force = args.includes('--force')
  if (args.some(n => n.startsWith('--') && !['--all', '--force', '--dry-run'].includes(n))
    || (all ? names.length || force : !names.length || names.length > 20)) {
    throw new Error('Specify 1–20 project names [--force] or --all, optionally with --dry-run')
  }
  const { catalogue } = await settings()
  const selected = all ? catalogue.projects.filter(p => p.indexingStatus === 'indexed')
    : [...new Set(names.map(n => resolveProject(catalogue.projects, n)))]
  const failures = await analyseHeaders(catalogue, selected, force, args.includes('--dry-run'))
  console.log('Header failures:', failures)
  if (failures) process.exitCode = 2
}

if (import.meta.main) main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
