import { currentLegalAnalysis, needsLegalAnalysis, type Catalogue, type Project } from '../core/catalogue.ts'
import { footerVersion, needsFooterAnalysis } from '../core/footer.ts'
import { resolveProject } from '../core/search.ts'
import { saveCatalogue, settings } from './files.ts'
import { measureFooter } from './footer-view.ts'
import { measureLandingViews } from './landing-views.ts'
import { analyseLegal } from './legal.ts'

// Sync has already attempted legal analysis. Never visit a footer with stale or pending evidence.
export async function analyseFooters(catalogue: Catalogue, selected: Project[], force = false) {
  const candidates = force ? selected : selected.filter(needsFooterAnalysis)
  const jobs = candidates.filter(p => !needsLegalAnalysis(p))
  console.log('Footer projects queued:', jobs.length)
  for (const p of candidates.filter(needsLegalAnalysis)) console.error('Footer deferred for legal analysis:', p.fullName)
  if (!jobs.length) return 0
  const failures = await measureLandingViews(jobs, (page, p) =>
    measureFooter(page, currentLegalAnalysis(p)), (p, pair) => {
    p.footerAnalysis = { version: footerVersion, ...pair }
    delete p.footerAnalysisPending
  }, p => { p.footerAnalysisPending = true })
  await saveCatalogue(catalogue)
  return failures
}

async function main() {
  const args = process.argv.slice(2)
  const names = args.filter(n => !n.startsWith('-'))
  const all = args.includes('--all')
  const force = args.includes('--force')
  if (args.some(n => n.startsWith('-') && !['--all', '--force', '--dry-run'].includes(n))
    || (all ? names.length || force : !names.length || names.length > 20)) {
    throw new Error('Specify 1–20 project names [--force] or --all, optionally with --dry-run')
  }
  const { catalogue } = await settings()
  const selected = all ? catalogue.projects.filter(p => p.indexingStatus === 'indexed')
    : [...new Set(names.map(n => resolveProject(catalogue.projects, n)))]
  const jobs = force ? selected : selected.filter(needsFooterAnalysis)
  if (args.includes('--dry-run')) {
    console.log('Footer projects queued:', jobs.length)
    console.log('Requiring legal refresh first:', jobs.filter(needsLegalAnalysis).length)
    return
  }
  const legalFailures = await analyseLegal(catalogue, jobs)
  const failures = await analyseFooters(catalogue, jobs, force)
  console.log('Legal failures:', legalFailures)
  console.log('Footer failures:', failures)
  if (legalFailures || failures) process.exitCode = 2
}

if (import.meta.main) main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
