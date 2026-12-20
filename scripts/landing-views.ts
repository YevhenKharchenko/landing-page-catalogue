import { chromium, type Page } from 'playwright'
import type { Project } from '../core/catalogue.ts'
import { mobileOptions } from './capture.ts'
import { prepare } from './browser.ts'

// Measure both widths in fresh contexts. Publish the pair only after both visits succeed.
export async function measureLandingViews<T>(jobs: Project[], measure: (page: Page, p: Project) => Promise<T>,
  store: (p: Project, result: { url: string, revision: string, desktop: T, mobile: T }) => void,
  markPending: (p: Project) => void, ready?: 'prepare' | ((page: Page) => Promise<void>)) {
  const browser = await chromium.launch()
  const queue = jobs.values()
  let failures = 0
  let completed = 0
  async function inspect(p: Project, url: string, mobile: boolean) {
    const page = await browser.newPage(mobile ? mobileOptions : {
      ...mobileOptions, viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false,
    })
    try {
      if (ready === 'prepare') {
        await prepare(page, url)
        return await measure(page, p)
      }
      const response = await page.goto(url, { timeout: 25000 })
      if (!response?.ok() || !response.headers()['content-type']?.includes('text/html')) throw new Error('Expected HTML')
      await page.evaluate(() => document.fonts.ready.then(() => undefined))
      if (ready) await ready(page)
      else await page.waitForTimeout(550)
      return await measure(page, p)
    } finally {
      await page.close()
    }
  }
  async function worker() {
    for (const p of queue) {
      try {
        const { deployedUrl: url, lastIndexedRevision: revision } = p
        if (!url || !revision) throw new Error('Missing deployment or revision')
        const desktop = await inspect(p, url, false)
        const mobile = await inspect(p, url, true)
        store(p, { revision, url, desktop, mobile })
        console.log(++completed + '/' + jobs.length, p.fullName)
      } catch (error) {
        markPending(p)
        failures++
        console.error(++completed + '/' + jobs.length, p.fullName, String(error).split('\n')[0])
      }
    }
  }
  try {
    await Promise.all([worker(), worker(), worker()])
    return failures
  } finally {
    await browser.close()
  }
}
