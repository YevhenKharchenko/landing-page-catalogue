import type { MobileMenu } from '../core/analysis.ts'
import type { Page } from 'playwright'

export async function prepare(page: Page, url: string) {
  const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 })
  if (!response?.ok()) throw new Error('Navigation failed: ' + response?.status())
  await page.addStyleTag({ content: [
    'html, body { scroll-behavior: auto !important; }',
    '#cookie-banner, .cookie-banner, [id="cookie-consent"] { display: none !important; }',
  ].join('\n') })
  await page.waitForLoadState('load')
  await page.evaluate(async () => {
    await document.fonts.ready
    for (const image of document.images) image.loading = 'eager'
    await new Promise(resolve => setTimeout(resolve, 350))
    // Trigger intersection observers and reveal animations all the way down.
    for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.5) {
      if (y > 30000) throw new Error('Unbounded page height')
      scrollTo(0, y)
      await new Promise(resolve => setTimeout(resolve, 160))
    }
    scrollTo(0, 0)
  })
  await settle(page)
}

async function settle(page: Page) {
  await page.waitForTimeout(400)
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.allSettled([...document.images].filter(img => img.currentSrc).map(img => img.decode()))
    const transitions = document.getAnimations().filter(animation =>
      Number(animation.effect?.getComputedTiming().endTime) < 5000)
    await Promise.allSettled(transitions.map(animation => animation.finished))
    const broken = [...document.images].filter(img =>
      img.currentSrc && img.offsetWidth > 8 && img.offsetHeight > 8 && !img.naturalWidth)
    if (broken.length) throw new Error(broken.length + ' images failed to load')
  })
}

function snapshot(geometry: boolean) {
  const links = [...document.querySelectorAll('a[href], [role="menuitem"], nav button')].filter(el => {
    const rect = el.getBoundingClientRect()
    if (!rect.width || !rect.height || el.closest('[hidden], [aria-hidden="true"]')) return false
    for (let p: Element | null = el; p; p = p.parentElement) {
      if (Number(getComputedStyle(p).opacity) === 0) return false
    }
    const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
    return !!hit && el.contains(hit)
  }).map(el => ({ el, key: el.textContent?.trim() + '|' + el.getAttribute('href') }))
  const boxes = new Map((geometry ? [...document.querySelectorAll('*')] : []).map(el => [el, {
    rect: el.getBoundingClientRect(), visible: el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }),
  }]))
  const header = [...boxes].find(([el, { rect, visible }]) => visible && rect.height > 0
    && rect.top < 100 && rect.bottom > 0 && el.matches('header, [role="banner"]'))?.[0]
  return { links, boxes, header }
}

export async function openMenu(page: Page, classify?: (menu: MobileMenu) => void) {
  const controls = page.locator('button, [role="button"], summary, [aria-expanded], [aria-controls], ' +
    '[class*="burger" i], [class*="menu-toggle" i], [data-menu-open], header label, header a')
  const index = await controls.evaluateAll(elements => {
    let best = -1
    let highest = 0
    elements.forEach((el, i) => {
      const rect = el.getBoundingClientRect()
      if (!rect.width || !rect.height || rect.bottom <= 0 || rect.top >= innerHeight) return
      if (!el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return
      const header = el.closest('header, nav, [role="banner"]')
      const label = [el.getAttribute('aria-label'), el.getAttribute('title'), el.textContent?.trim().slice(0, 60),
        el.getAttribute('aria-controls'), el.getAttribute('class'), el.id].join(' ')
      if (/close|dismiss|cookie|language|search|account/i.test(label)) return
      if (el.matches('a[href]') && !el.getAttribute('href')?.startsWith('#')) return
      const icon = el.querySelector('svg, img, i, [class*="bar"]')
      const hint = /menu|burger|nav[-_ ]?(toggle|btn|button)|navigation/i.test(label)
        || el.hasAttribute('data-menu-open') || /menu|burger/i.test(icon?.outerHTML.slice(0, 500) ?? '')
      const expanded = el.getAttribute('aria-expanded') === 'false'
      if (!hint && !(header && (expanded || (icon && !el.textContent?.trim() && el.matches('button'))))) return
      const score = (hint ? 5 : 0) + (expanded ? 3 : 0) + (header ? 2 : 0) + (rect.top < 140 ? 1 : 0)
      if (score > highest) {
        highest = score
        best = i
      }
    })
    return best
  })
  if (index < 0) return false
  const before = await page.evaluateHandle(snapshot, !!classify)
  let after: typeof before | undefined
  try {
    const url = page.url()
    await controls.nth(index).click({ timeout: 3500 })
    await settle(page)
    if (page.url() !== url) throw new Error('Toggle navigated away')
    after = await page.evaluateHandle(snapshot, !!classify)
    const menu = await page.evaluate(measureMenu, { before, after })
    if (!menu) throw new Error('Toggle found but no visible navigation confirmed')
    classify?.(menu)
    return true
  } finally {
    await before.dispose()
    await after?.dispose()
  }
}

type Snapshot = ReturnType<typeof snapshot>

function measureMenu({ before, after }: { before: Snapshot, after: Snapshot }): MobileMenu | null {
  const added = after.links.filter(link => !before.links.some(old => old.key === link.key))
  if (added.length < 2) return null

  if (!after.boxes.size) return { type: 'unknown', direction: null, overlay: null }

  // Walk out from revealed links to the panel, stopping before a wrapping backdrop.
  let panel: Element | undefined
  let count = 1
  for (const { el } of added) {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      if (!['fixed', 'absolute'].includes(getComputedStyle(p).position)) continue
      const n = added.filter(link => p.contains(link.el)).length
      if (n > count) {
        panel = p
        count = n
      }
      if (n >= 2) break
    }
  }
  // Sample the original header, excluding the opened panel even when nested in it.
  const header = before.header
  let headerVisible: boolean | null = null
  let headerBottom = 0
  if (header && header !== panel) {
    const box = header.getBoundingClientRect()
    headerBottom = box.bottom
    const hits = Array.from({ length: 9 }, (_, i) => document.elementFromPoint(
      box.left + box.width * (i + 0.5) / 9, box.top + Math.min(40, box.height / 2)))
    const exposed = hits.filter((hit): hit is Element => !!hit && header.contains(hit) && !panel?.contains(hit))
    // A narrow, transparent strip alone cannot confirm a visible header.
    const content = exposed.some(el => el.closest('a, button, img, svg, [role="button"]'))
    headerVisible = !exposed.length ? false : content || exposed.length >= 5 ? true : null
  }
  if (!panel) return { type: 'unknown', direction: null, overlay: null, backdrop: null, headerVisible }
  const r = panel.getBoundingClientRect()
  const w = r.width / innerWidth
  const h = r.height / innerHeight
  const top = r.top / innerHeight
  const edge = Math.min(Math.abs(r.left), Math.abs(innerWidth - r.right)) < innerWidth * 0.04
  // Only infer an origin from a measurable closed box, never from alignment alone.
  const old = before.boxes.get(panel)?.rect
  let direction: MobileMenu['direction'] = null
  if (old?.width && old.height) {
    const dx = old.left - r.left
    const dy = old.top - r.top
    if (Math.abs(dx) > Math.max(40, 2 * Math.abs(dy))) direction = dx > 0 ? 'right' : 'left'
    if (Math.abs(dy) > Math.max(40, 2 * Math.abs(dx))) direction = dy > 0 ? 'bottom' : 'top'
  }

  // A backdrop must newly cover the viewport and paint a layer behind the panel.
  let painted = false
  for (const [el, { rect, visible }] of after.boxes) {
    if (!visible || panel.contains(el) || rect.right < innerWidth * 0.95 || rect.bottom < innerHeight * 0.95
      || rect.top > 4 || rect.left > 4) continue
    const style = getComputedStyle(el)
    if (!['fixed', 'absolute'].includes(style.position)) continue
    const prior = before.boxes.get(el)
    if (prior?.visible && prior.rect.left <= 4 && prior.rect.top <= 4
      && prior.rect.right >= innerWidth * 0.95 && prior.rect.bottom >= innerHeight * 0.95) continue
    if (style.backgroundColor === 'rgba(0, 0, 0, 0)' && style.backgroundImage === 'none'
      && style.backdropFilter === 'none') continue
    painted = true
    break
  }

  const centered = Math.abs(r.left - (innerWidth - r.right)) < innerWidth * 0.1
  const side = direction === 'left' || direction === 'right'
  const detached = headerVisible && r.top >= headerBottom + 8 && r.left > 8 && r.right < innerWidth - 8
  const type: MobileMenu['type'] = h >= 0.88 && w >= 0.9 ? 'fullscreen'
    : edge && w < 0.9 && (side || h >= 0.85) ? (h >= 0.93 ? 'drawer' : 'partial-drawer')
    : centered && r.bottom < innerHeight && (painted || top > 0.2) && w < 0.95 ? 'modal'
    : detached && centered && (direction === 'bottom' || w < 0.75) ? 'popover'
    : top >= -0.05 && top <= 0.2 && h < 0.88 ? 'dropdown' : 'unknown'
  const backdrop = painted ? true : type === 'fullscreen' || type === 'unknown' ? null : false
  return { type, direction, overlay: backdrop, backdrop, headerVisible }
}
