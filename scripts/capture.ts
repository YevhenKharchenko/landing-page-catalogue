import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { replaceChanged } from './files.ts'
import type { Browser } from 'playwright'
import sharp from 'sharp'
import { currentLegalAnalysis, privacyCaptureMode, privacyShotKinds, shotKinds, type Project, type ShotKind } from '../core/catalogue.ts'
import { openMenu, prepare } from './browser.ts'

export const mobileOptions = {
  viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
  deviceScaleFactor: 1, reducedMotion: 'reduce', serviceWorkers: 'block', acceptDownloads: false,
} as const

export type CaptureTarget = 'screenshots' | 'privacyScreenshots'

function privacyUrl(project: Project) {
  const analysis = currentLegalAnalysis(project)
  if (project.legalAnalysisPending || analysis?.privacy?.format !== 'HTML') return null
  const url = analysis.privacy.url
  return new URL(url).origin === new URL(analysis.url).origin ? url : null
}

export function pending(project: Project, force: boolean, target: CaptureTarget = 'screenshots') {
  const privacy = target === 'privacyScreenshots'
  const url = privacy ? privacyUrl(project) : project.deployedUrl
  if (privacy && !url) return []
  const kinds = privacy ? privacyShotKinds : shotKinds
  const shots: Project['screenshots'] = project[target]
  return kinds.filter(kind => {
    const shot = shots?.[kind]
    return force || !shot || shot.status === 'failed' || shot.revision !== project.lastIndexedRevision
      || (privacy && project.privacyScreenshots?.desktop?.mode !== privacyCaptureMode)
      || shot.url !== url || (shot.path !== null && !existsSync('public/' + shot.path))
  })
}

export async function capture(browser: Browser, project: Project, kinds: ShotKind[], target: CaptureTarget = 'screenshots') {
  const privacy = target === 'privacyScreenshots'
  const source = { revision: project.lastIndexedRevision, url: privacy ? privacyUrl(project) : project.deployedUrl }
  if (privacy && (!source.url || kinds.some(k => k !== 'desktop'))) throw new Error('Invalid Privacy capture')
  const shots: NonNullable<Project['screenshots']> = project[target] ??= {}
  const directory = 'screenshots/' + project.fullName + (privacy ? '/privacy' : '')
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
      await prepare(page, source.url, privacy)
      if (privacy && page.url() !== source.url) throw new Error('Unexpected Privacy redirect')
      for (const kind of needed) {
        try {
          if (kind === 'mobile-menu' && !await openMenu(page)) {
            if (shots[kind]?.path) throw new Error('Previously captured menu no longer detected')
            shots[kind] = { ...source, status: 'not-applicable', path: null }
            continue
          }
          const fullPage = !privacy && (kind === 'desktop' || kind === 'mobile')
          if (privacy && !await page.evaluate(() => document.contentType === 'text/html'
            && document.body.innerText.trim().length > 0 && scrollY === 0)) throw new Error('Expected Privacy HTML at page top')
          const png = await page.screenshot({ fullPage, animations: 'disabled', caret: 'hide' })
          const image = sharp(png)
          if (kind === 'thumbnail') image.resize(560)
          const { data, info } = await image.webp({ quality: kind === 'thumbnail' ? 74 : 80 }).toBuffer({ resolveWithObject: true })
          if (privacy && (info.width !== 1440 || info.height !== 900)) throw new Error('Unexpected Privacy viewport')
          const path = directory + '/' + kind + '.webp'
          await replaceChanged('public/' + path, data)
          shots[kind] = { ...source, status: 'success', path, ...(privacy && { mode: privacyCaptureMode }) }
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
