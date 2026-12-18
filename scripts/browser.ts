import { backdropFlag, type BackdropStatus, type MobileMenu } from '../core/analysis.ts'
import type { Page } from 'playwright'

export async function prepare(page: Page, url: string, viewportOnly = false) {
  const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 })
  if (!response?.ok()) throw new Error('Navigation failed: ' + response?.status())
  await page.addStyleTag({ content: [
    'html, body { scroll-behavior: auto !important; }',
    '#cookie-banner, .cookie-banner, [id="cookie-consent"] { display: none !important; }',
  ].join('\n') })
  await page.waitForLoadState('load')
  await page.evaluate(async viewportOnly => {
    await document.fonts.ready
    for (const image of document.images) image.loading = 'eager'
    await new Promise(resolve => setTimeout(resolve, 350))
    // Trigger intersection observers and reveal animations all the way down.
    for (let y = 0; !viewportOnly && y < document.documentElement.scrollHeight; y += innerHeight * 0.5) {
      if (y > 30000) throw new Error('Unbounded page height')
      scrollTo(0, y)
      await new Promise(resolve => setTimeout(resolve, 160))
    }
    scrollTo(0, 0)
  }, viewportOnly)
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
  // Compare paint as well as geometry. A persistent transparent layer may
  // acquire a tint or blur without moving when the menu opens.
  const layers = new Map<Element, Map<string, string>>()
  const samples = []
  if (geometry) {
    for (let y = 0.15; y < 1; y += 0.1) {
      for (let x = 0.05; x < 1; x += 0.1) {
        const px = x * innerWidth, py = y * innerHeight
        samples.push({ index: samples.length, x: px, y: py, hit: document.elementFromPoint(px, py) })
      }
    }
    for (const [el, { visible, rect }] of boxes) {
      if (!visible) continue
      for (const pseudo of ['', '::before', '::after', ...(el.matches('dialog:modal') ? ['::backdrop'] : [])]) {
        const css = getComputedStyle(el, pseudo || null)
        if (pseudo && pseudo !== '::backdrop' && css.content === 'none') continue
        if (css.display === 'none' || css.visibility !== 'visible' || Number(css.opacity) === 0) continue
        if (!['fixed', 'absolute'].includes(css.position) && pseudo !== '::backdrop') continue
        if (css.backgroundColor === 'rgba(0, 0, 0, 0)' && css.backgroundImage === 'none'
          && css.backdropFilter === 'none') continue
        const width = pseudo ? parseFloat(css.width) : rect.width
        const height = pseudo ? parseFloat(css.height) : rect.height
        if (pseudo !== '::backdrop' && (width < innerWidth * 0.45 || height < innerHeight * 0.45)) continue
        const paint = [css.backgroundColor, css.backgroundImage, css.backdropFilter, css.opacity,
          css.transform, css.inset, css.zIndex, width, height, rect.left, rect.top].join('|')
        if (!layers.has(el)) layers.set(el, new Map())
        layers.get(el)!.set(pseudo, paint)
      }
    }
  }
  return { links, boxes, header, layers, samples }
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
    if (classify) {
      const { type, direction, headerVisible, backdropStatus } = menu
      const backdrop = backdropFlag(backdropStatus)
      classify({ type, direction, overlay: backdrop, backdrop, headerVisible: headerVisible ?? null, backdropStatus })
    }
    return true
  } finally {
    await before.dispose()
    await after?.dispose()
  }
}

type Snapshot = ReturnType<typeof snapshot>

type Measurement = Pick<MobileMenu, 'type' | 'direction' | 'headerVisible'> & { backdropStatus: BackdropStatus }

function measureMenu({ before, after }: { before: Snapshot, after: Snapshot }): Measurement | null {
  const added = after.links.filter(link => !before.links.some(old => old.key === link.key))
  if (added.length < 2) return null

  if (!after.boxes.size) return { type: 'unknown', direction: null, backdropStatus: 'unknown' }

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
  if (!panel) return { type: 'unknown', direction: null, backdropStatus: 'unknown', headerVisible }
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

  // Only a separate layer can dim the page outside the panel. Ignore panel
  // artwork, including translucent fills, images and backdrop-filter effects.
  const outside = after.samples.filter(({ x, y }) =>
    x < r.left || x >= r.right || y < r.top || y >= r.bottom)
  let ambiguous = false
  let painted = false
  for (const [el, layers] of after.layers) {
    for (const [pseudo, paint] of layers) {
      if (before.layers.get(el)?.get(pseudo) === paint) continue
      if (pseudo === '::backdrop') {
        if (el.contains(panel)) painted = true
        continue
      }
      const css = getComputedStyle(el, pseudo || null)
      if (panel.contains(el) && !(pseudo && css.position === 'fixed')) continue
      if (Number(css.zIndex) < 0 && !el.contains(panel)) {
        ambiguous = true
        continue
      }
      const box = el.getBoundingClientRect()
      if (pseudo) {
        // Computed pseudo styles have no client rect. Only accept an explicit
        // viewport origin and size, otherwise avoid inferring absence.
        if (css.position === 'fixed' && css.left === '0px' && css.top === '0px'
          && parseFloat(css.width) >= innerWidth * 0.95 && parseFloat(css.height) >= innerHeight * 0.95
          && css.transform === 'none') painted = true
        else ambiguous = true
        continue
      }
      const covered = outside.filter(({ x, y }) => x >= box.left && x < box.right && y >= box.top && y < box.bottom)
      if (!covered.length) continue
      if (covered.length >= outside.length * 0.85 && (el.contains(panel)
        || covered.some(({ hit }) => el.contains(hit)) || css.pointerEvents === 'none')) painted = true
      else ambiguous = true
    }
  }

  const centered = Math.abs(r.left - (innerWidth - r.right)) < innerWidth * 0.1
  const side = direction === 'left' || direction === 'right'
  const detached = headerVisible && r.top >= headerBottom + 8 && r.left > 8 && r.right < innerWidth - 8
  const type: MobileMenu['type'] = h >= 0.88 && w >= 0.9 ? 'fullscreen'
    : edge && w < 0.9 && (side || h >= 0.85) ? (h >= 0.93 ? 'drawer' : 'partial-drawer')
    : centered && r.bottom < innerHeight && (painted || top > 0.2) && w < 0.95 ? 'modal'
    : detached && centered && (direction === 'bottom' || w < 0.75) ? 'popover'
    : top >= -0.05 && top <= 0.2 && h < 0.88 ? 'dropdown' : 'unknown'
  const stable = outside.filter(point => point.hit && before.samples[point.index].hit === point.hit)
  const backdropStatus: BackdropStatus = type === 'fullscreen' && !outside.length ? 'not-applicable'
    : painted ? 'present'
    : type === 'unknown' || ambiguous || outside.length < 3 || stable.length < outside.length * 0.8 ? 'unknown'
    : 'absent'
  return { type, direction, backdropStatus, headerVisible }
}
