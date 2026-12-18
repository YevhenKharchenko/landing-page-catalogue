import { chromium } from 'playwright'
import type { Catalogue, Project } from '../core/catalogue.ts'
import { needsHeaderAnalysis, headerVersion } from '../core/header.ts'
import { resolveProject } from '../core/search.ts'
import { saveCatalogue, settings } from './files.ts'
import { mobileOptions } from './capture.ts'
import { measureHeader } from './header-view.ts'

export async function analyseHeaders(catalogue: Catalogue, selected: Project[], force = false, dryRun = false) {
  const jobs = force ? selected : selected.filter(needsHeaderAnalysis)
  console.log('Header projects queued:', jobs.length)
  if (!jobs.length || dryRun) return 0
  let failures = 0
  let completed = 0
  const browser = await chromium.launch()
  const queue = jobs.values()
  async function inspect(url: string, mobile: boolean) {
    const page = await browser.newPage(mobile ? mobileOptions : {
      ...mobileOptions, viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false,
    })
    try {
      const response = await page.goto(url, { timeout: 25000 })
      if (!response?.ok() || !response.headers()['content-type']?.includes('text/html')) throw new Error('Expected HTML')
      await page.evaluate(() => document.fonts.ready.then(() => undefined))
      await page.waitForTimeout(550)
      return await measureHeader(page)
    } finally {
      await page.close()
    }
  }
  async function worker() {
    for (const p of queue) {
      try {
        const { deployedUrl: url, lastIndexedRevision: revision } = p
        if (!url || !revision) throw new Error('Missing deployment or revision')
        const desktop = await inspect(url, false)
        const mobile = await inspect(url, true)
        p.headerAnalysis = { version: headerVersion, revision, url, desktop, mobile }
        delete p.headerAnalysisPending
        console.log(++completed + '/' + jobs.length, p.fullName)
      } catch (error) {
        p.headerAnalysisPending = true
        failures++
        console.error(++completed + '/' + jobs.length, p.fullName, String(error).split('\n')[0])
      }
    }
  }
  try {
    await Promise.all([worker(), worker(), worker()])
    await saveCatalogue(catalogue)
    return failures
  } finally {
    await browser.close()
  }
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
