import type { Page } from 'playwright'
import type { HeaderView } from '../core/header.ts'

// Self-contained for page.evaluate. Keep paint signatures transient.
function snapshot() {
  const rect = (e: Element) => e.getBoundingClientRect()
  const visible = (e: Element) => {
    const r = rect(e)
    return r.width > 0 && r.height > 0 && r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight
      && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && !e.closest('dialog,[hidden],footer')
  }
  const roots = (selector: string) => [...document.querySelectorAll(selector)].filter(e =>
    visible(e) && rect(e).top < 150 && !e.closest('article,aside'))
  const banners = roots('header,[role=banner]')
  const candidates = banners.length ? banners : roots('nav,[role=navigation]')
  if (candidates.length !== 1) return null
  const h = candidates[0]
  const all = (selector: string) => [...h.querySelectorAll(selector)].filter(visible)
  const label = (e: Element) => [e.className, e.getAttribute('aria-label'), e.textContent?.trim()].join(' ')
  const controls = all('a[href],button,[role=button],[role=link]')
  const toggle = controls.find(e => (/burger|menu|nav-btn|navigation/i.test(label(e))
    || e.matches('[aria-expanded=false][aria-controls]')) && !e.matches('a[href]'))
  const badges = controls.filter(e => {
    const image = e.querySelector('img,svg')
    if (!image || !visible(image)) return false
    const description = [label(e), e.getAttribute('title'), e.getAttribute('href'),
      image.getAttribute('alt'), image.getAttribute('src'), image.getAttribute('aria-label')].join(' ')
    return /google[\s_-]*play|app[\s_-]*store|play\.google\.com|apps\.apple\.com/i.test(description)
  })
  const inBadge = (e: Element) => badges.some(b => b.contains(e))
  const wideMark = (e: Element) => {
    if (!e.matches('a') || rect(e).width < innerWidth * .7 || !e.textContent?.trim()) return
    return [...e.querySelectorAll('img,svg')].find(mark => visible(mark)
      && /logo|brand/i.test(label(e) + ' ' + mark.getAttribute('alt')))
  }
  const logos = all('[class*="logo" i],[class*="brand" i],a:has(img),a:has(svg),h1,a[href="./"],a[href="/"],a[href="index.html"]')
    .filter(e => !e.closest('button,li') && e !== toggle && !inBadge(e)
      && (rect(e).width < innerWidth * .7 || wideMark(e)))
  const logo = logos[0]
  const items = controls.filter(e => e !== toggle && !logos.some(l => l.contains(e) || e.contains(l)))
  const painted = (e: Element) => {
    const s = getComputedStyle(e)
    return s.backgroundColor !== 'rgba(0, 0, 0, 0)' || s.backgroundImage !== 'none'
      || (parseFloat(s.borderTopWidth) > 0 && s.borderTopColor !== 'rgba(0, 0, 0, 0)')
  }
  // Section tracking can leave the last visited link highlighted at the top.
  const actions = items.filter(e => badges.includes(e) || !e.matches('.active,[aria-current]:not([aria-current=false])')
    && (e.matches('[class*="cta" i]') || /^(start|play|download|get|contact|sign up|register|join|book|try|buy|registrati|accedi)\b/i
      .test(e.textContent?.trim() || e.getAttribute('aria-label') || ''))
    && painted(e) && (!e.closest('li') || items.some(other => !painted(other))))
  const links = items.filter(e => e.matches('a[href],[role=link]') && !actions.includes(e))
  const bounds = (els: Element[]) => {
    const left = Math.min(...els.map(e => rect(e).left))
    const right = Math.max(...els.map(e => rect(e).right))
    return { width: right-left, center: (right+left)/2/innerWidth }
  }
  function position(els: Element[]): 'left' | 'center' | 'right' {
    const {center} = bounds(els)
    return center < .4 ? 'left' : center > .6 ? 'right' : 'center'
  }
  const separated = (els: Element[]) =>
    Math.max(...els.map(e => rect(e).top)) >= Math.min(...els.map(e => rect(e).bottom))
  const group = [logo, ...links, ...actions, toggle].filter((e): e is Element => !!e)
  const composition: HeaderView['composition'] = !group.length ? 'unknown' : separated(group) ? 'stacked' : 'single-row'
  let navigation: HeaderView['navigation']
  let navigationAlignment: HeaderView['navigationAlignment'] = null
  if (links.length >= 2) {
    navigation = !separated(links) ? 'horizontal' : links.every(e => Math.abs(rect(e).left - rect(links[0]).left) < 8)
      ? 'vertical' : 'multi-row'
    navigationAlignment = bounds(links).width > innerWidth * .8 ? 'distributed' : position(links)
  } else if (toggle) navigation = 'collapsed'
  else if (links.length || items.some(e => !actions.includes(e))) {
    navigation = 'unknown'
    navigationAlignment = 'unknown'
  } else if (group.length) navigation = 'none'
  else {
    navigation = 'unknown'
    navigationAlignment = 'unknown'
  }

  const root = rect(h)
  // A fixed wrapper can carry both positioning and paint for a transparent banner.
  let container = h
  while (container.parentElement && container.parentElement !== document.body
    && rect(container.parentElement).height <= root.height + 48
    && ['sticky', 'fixed'].includes(getComputedStyle(container.parentElement).position)) {
    container = container.parentElement
  }
  const wrappers = all('div,nav,ul,section,[role=navigation]')
  const layers = [...new Set([container, h]), ...wrappers.filter(e => {
    const r = rect(e)
    // Stacked headers can paint each full-width row on a separate sibling.
    const row = composition === 'stacked' && r.width >= root.width * .9
      && group.some(el => e.contains(el)) && r.height >= root.height * .25
    return r.width >= innerWidth * .45 && r.top < root.bottom
      && (row || (r.height >= root.height * .5 && group.every(el => e.contains(el))))
  })]
  let background: HeaderView['background'] = 'transparent'
  let surface = h
  let backdropBlur = false
  const signature: string[] = []
  // A compact bar can cover the primary links without painting the whole banner.
  for (const el of wrappers) {
    if (layers.includes(el) || links.length < 2 || !links.every(link => el.contains(link))) continue
    const filter = getComputedStyle(el).backdropFilter
    if (/blur\((?!0px)/.test(filter)) {
      backdropBlur = true
      signature.push(filter)
    }
  }
  for (const el of layers) {
    for (const pseudo of [null, '::before', '::after']) {
      const css = getComputedStyle(el, pseudo)
      if (css.display === 'none' || css.visibility === 'hidden' || Number(css.opacity) === 0) continue
      if (pseudo && (['none','normal'].includes(css.content) || parseFloat(css.width) < innerWidth * .45
        || parseFloat(css.height) < root.height * .5)) continue
      const {backgroundImage: image, backgroundColor: color, backdropFilter: filter} = css
      const alpha = Number(color.match(/^rgba\(.*,\s*([\d.]+)\)$/)?.[1] ?? 1)
      if (!alpha && image === 'none' && filter === 'none') continue
      signature.push([image,color,filter,css.opacity].join('|'))
      surface = el
      backdropBlur ||= /blur\((?!0px)/.test(filter)
      background = image !== 'none' ? image.includes('url(') ? 'image' : 'gradient'
        : alpha < 1 || Number(css.opacity) < 1 ? 'translucent' : 'solid'
    }
  }
  const r = rect(surface)
  const floating = background !== 'transparent' && r.left > 6 && r.right < innerWidth - 6
    && (r.top > 2 || parseFloat(getComputedStyle(surface).borderTopLeftRadius) > 0)
  const positioning = getComputedStyle(container).position as HeaderView['positioning']
  const ambiguous = !group.length || navigation === 'unknown'
  const unidentified = all('img,svg').some(e => !toggle?.contains(e) && !inBadge(e)
    && !(links.some(link => link.contains(e) && link.textContent?.trim())
      && Math.max(rect(e).width, rect(e).height) <= 12))
  const view: HeaderView = {
    composition, navigation, navigationAlignment, positioning, background, backdropBlur, floating,
    logoPosition: logo ? position([wideMark(logo) ?? logo]) : ambiguous || unidentified ? 'unknown' : 'none',
    ctaPosition: actions.length ? position(actions) : ambiguous ? 'unknown' : 'none',
    scrolledBackground: null, backgroundChanged: null,
  }
  return { view, signature: JSON.stringify(signature), y: scrollY, root: h }
}

export async function measureHeader(page: Page): Promise<HeaderView> {
  const initialHandle = await page.evaluateHandle(snapshot)
  const initial = await initialHandle.jsonValue()
  if (!initial) {
    await initialHandle.dispose()
    return {
      composition: 'unknown', logoPosition: 'unknown', navigation: 'unknown', navigationAlignment: 'unknown',
      ctaPosition: 'unknown', background: 'unknown', backdropBlur: null, floating: null, positioning: 'unknown',
      scrolledBackground: null, backgroundChanged: null,
    }
  }
  const view = initial.view
  for (const offset of [120, 650, 250]) {
    await page.evaluate(top => scrollTo({ top, behavior: 'instant' }), offset)
    await page.waitForTimeout(550)
    const handle = await page.evaluateHandle(snapshot)
    const same = await page.evaluate(([a, b]) => a?.root === b?.root, [initialHandle, handle])
    const state = same ? await handle.jsonValue() : null
    await handle.dispose()
    if (!state || state.y <= 0) continue
    const changed = initial.signature !== state.signature
    if (changed || view.backgroundChanged === null) view.scrolledBackground = state.view.background
    view.backgroundChanged = changed || view.backgroundChanged === true
  }
  await initialHandle.dispose()
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
  return view
}
