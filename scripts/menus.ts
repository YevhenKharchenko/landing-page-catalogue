import { chromium, type Browser } from 'playwright'
import { currentAnalysis, hasMenuCapture, mobileMenuVersion, needsMenu, type MobileMenu } from '../core/analysis.ts'
import type { Catalogue, Project } from '../core/catalogue.ts'
import { resolveProject } from '../core/search.ts'
import { openMenu, prepare } from './browser.ts'
import { mobileOptions } from './capture.ts'
import { saveCatalogue, settings } from './files.ts'

async function measureMenu(browser: Browser, url: string) {
  const page = await browser.newPage(mobileOptions)
  const timer = setTimeout(() => void page.close().catch(() => {}), 60000)
  try {
    await prepare(page, url)
    let result: MobileMenu | undefined
    await openMenu(page, menu => { result = menu })
    if (!result) throw new Error('No toggle found')
    return result
  } finally {
    clearTimeout(timer)
    await page.close().catch(() => {})
  }
}

export async function menus(catalogue: Catalogue, selected: Project[], force = false) {
  const jobs = force ? selected : selected.filter(needsMenu)
  console.log('Projects requiring menu measurement:', jobs.length)
  if (!jobs.length) return 0
  const browser = await chromium.launch()
  const queue = jobs.values()
  let failures = 0
  async function worker() {
    for (const project of queue) {
      const a = currentAnalysis(project)
      try {
        if (!a || !hasMenuCapture(project)) {
          throw new Error('Requires current analysis and matching open-menu capture')
        }
        a.mobileMenu = await measureMenu(browser, a.url)
        a.mobileMenuVersion = mobileMenuVersion
        delete a.mobileMenuPending
        a.components['burger menu'] = true
        console.log(project.fullName, a.mobileMenu)
      } catch (error) {
        if (a && hasMenuCapture(project)) a.mobileMenuPending = true
        failures++
        console.error(project.fullName, String(error).split('\n')[0])
      }
    }
  }
  try {
    await Promise.all(Array.from({ length: 3 }, worker))
    await saveCatalogue(catalogue)
    return failures
  } finally {
    await browser.close()
  }
}

if (import.meta.main) {
  const names = process.argv.slice(2)
  if (!names.length || names.length > 30 || names.includes('--all')) {
    throw new Error('Specify 1 to 30 project names')
  }
  const { catalogue } = await settings()
  const projects = new Set(names.map(name => resolveProject(catalogue.projects, name)))
  if (await menus(catalogue, [...projects], true)) process.exitCode = 2
}
