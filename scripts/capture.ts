import { existsSync } from 'node:fs'
import { mkdir, rename, writeFile } from 'node:fs/promises'
import type { Browser } from 'playwright'
import sharp from 'sharp'
import { shotKinds, type Project, type ShotKind } from '../core/catalogue.ts'
import { openMenu, prepare } from './browser.ts'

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
    const viewport = mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }
    const page = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile,
      deviceScaleFactor: 1, reducedMotion: 'reduce', serviceWorkers: 'block', acceptDownloads: false })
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
          const temp = 'public/' + path + '.' + process.pid + '.tmp'
          await writeFile(temp, data)
          await rename(temp, 'public/' + path)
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
