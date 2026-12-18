import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { replaceChanged } from './files.ts'
import type { Browser } from 'playwright'
import sharp from 'sharp'
import { shotKinds, type Project, type ShotKind } from '../core/catalogue.ts'
import { openMenu, prepare } from './browser.ts'

export const mobileOptions = {
  viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
  deviceScaleFactor: 1, reducedMotion: 'reduce', serviceWorkers: 'block', acceptDownloads: false,
} as const

export function pending(project: Project, force: boolean) {
  return shotKinds.filter(kind => {
    const shot = project.screenshots?.[kind]
    return force || !shot || shot.status === 'failed' || shot.revision !== project.lastIndexedRevision
      || shot.url !== project.deployedUrl || (shot.path !== null && !existsSync('public/' + shot.path))
  })
}

export async function capture(browser: Browser, project: Project, kinds: ShotKind[]) {
  const shots = project.screenshots ??= {}
  const source = { revision: project.lastIndexedRevision, url: project.deployedUrl }
  const directory = 'screenshots/' + project.fullName
  await mkdir('public/' + directory, { recursive: true })
  function fail(kind: ShotKind, error: unknown) {
    const path = shots[kind]?.path
    shots[kind] = { ...source, status: 'failed', path: path && existsSync('public/' + path) ? path : null }
    console.error(project.fullName, kind, String(error).split('\n')[0])
  }

  for (const mobile of [false, true]) {
    const needed = kinds.filter(kind => kind.startsWith('mobile') === mobile)
    if (!needed.length) continue
    const page = await browser.newPage(mobile ? mobileOptions : {
      ...mobileOptions, viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false,
    })
    page.setDefaultTimeout(12000)
    const timer = setTimeout(() => void page.close().catch(() => {}), 60000)
    try {
      if (!source.url) throw new Error('Missing deployment URL')
      await prepare(page, source.url)
      for (const kind of needed) {
        try {
          if (kind === 'mobile-menu' && !await openMenu(page)) {
            if (shots[kind]?.path) throw new Error('Previously captured menu no longer detected')
            shots[kind] = { ...source, status: 'not-applicable', path: null }
            continue
          }
          const fullPage = kind === 'desktop' || kind === 'mobile'
          const png = await page.screenshot({ fullPage, animations: 'disabled', caret: 'hide' })
          const image = sharp(png)
          if (kind === 'thumbnail') image.resize(560)
          const { data, info } = await image.webp({ quality: kind === 'thumbnail' ? 74 : 80 }).toBuffer({ resolveWithObject: true })
          const path = directory + '/' + kind + '.webp'
          await replaceChanged('public/' + path, data)
          shots[kind] = { ...source, status: 'success', path }
          console.log(kind, info.width + 'x' + info.height, data.length, 'bytes')
        } catch (error) {
          fail(kind, error)
        }
      }
    } catch (error) {
      for (const kind of needed) fail(kind, error)
    } finally {
      clearTimeout(timer)
      await page.close().catch(() => {})
    }
  }
}
