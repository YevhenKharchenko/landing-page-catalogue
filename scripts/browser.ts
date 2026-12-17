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

function visibleLinks() {
  return [...document.querySelectorAll('a[href], [role="menuitem"], nav button')].filter(el => {
    const rect = el.getBoundingClientRect()
    if (!rect.width || !rect.height || el.closest('[hidden], [aria-hidden="true"]')) return false
    for (let p: Element | null = el; p; p = p.parentElement) {
      if (Number(getComputedStyle(p).opacity) === 0) return false
    }
    const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
    return !!hit && el.contains(hit)
  }).map(el => el.textContent?.trim() + '|' + el.getAttribute('href'))
}

export async function openMenu(page: Page) {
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
  const before = await page.evaluate(visibleLinks)
  const url = page.url()
  await controls.nth(index).click({ timeout: 3500 })
  await settle(page)
  const after = await page.evaluate(visibleLinks)
  if (page.url() !== url || after.filter(link => !before.includes(link)).length < 2) {
    throw new Error('Toggle found but no visible navigation confirmed')
  }
  return true
}
