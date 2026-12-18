import { chromium } from 'playwright'
import { currentAnalysis } from '../core/analysis.ts'
import { resolveProject } from '../core/search.ts'
import { openMenu, prepare } from './browser.ts'
import { mobileOptions } from './capture.ts'
import { saveCatalogue, settings } from './files.ts'

const names = process.argv.slice(2)
if (!names.length || names.length > 30 || names.includes('--all')) {
  throw new Error('Specify 1 to 30 pilot project names')
}
const { catalogue } = await settings()
const projects = new Set(names.map(name => resolveProject(catalogue.projects, name)))
const browser = await chromium.launch()
try {
  const queue = projects.values()
  async function worker() {
    for (const project of queue) {
      const page = await browser.newPage(mobileOptions)
      const timer = setTimeout(() => void page.close().catch(() => {}), 60000)
      try {
        const a = currentAnalysis(project)
        const shot = project.screenshots?.['mobile-menu']
        if (!a || shot?.status !== 'success' || shot.revision !== a.revision || shot.url !== a.url) {
          throw new Error('Requires current analysis and matching open-menu capture')
        }
        await prepare(page, a.url)
        if (!await openMenu(page, menu => { a.mobileMenu = menu })) throw new Error('No toggle found')
        a.components['burger menu'] = true
        console.log(project.fullName, a.mobileMenu)
      } catch (error) {
        console.error(project.fullName, String(error).split('\n')[0])
        process.exitCode = 2
      } finally {
        clearTimeout(timer)
        await page.close().catch(() => {})
      }
    }
  }
  await Promise.all(Array.from({ length: 3 }, worker))
  await saveCatalogue(catalogue)
} finally {
  await browser.close()
}
