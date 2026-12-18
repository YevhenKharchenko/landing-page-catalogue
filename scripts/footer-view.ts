import type { Page } from 'playwright'
import type { LegalAnalysis } from '../core/catalogue.ts'
import type { FooterView } from '../core/footer.ts'
import { footerLayout, type FooterGroups } from './footer-layout.ts'

// Runs in Chromium. Keep raw geometry and page text out of the catalogue.
function snapshot(known: string[]) {
  const rect = (e: Element) => e.getBoundingClientRect()
  function visible(e: Element) {
    const r = rect(e)
    return r.width > 0 && r.height > 0 && r.right > 0 && r.left < innerWidth
      && !e.closest('[hidden],dialog,[role=dialog],#cookie-banner,.cookie-banner')
      && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })
  }
  const roots = [...document.querySelectorAll('footer,[role=contentinfo]')]
    .filter(e => visible(e) && !e.closest('section,article,aside,header'))
  if (roots.length !== 1) throw new Error('Expected one visible page footer')
  const root = roots[0]
  const all = (selector: string) => [...root.querySelectorAll(selector)].filter(visible)
  function box(e: Element) {
    const range = document.createRange()
    range.selectNodeContents(e)
    const text = range.getBoundingClientRect()
    const { left, right, top, bottom } = text.width && e.textContent?.trim() ? text : rect(e)
    return { left, right, top, bottom }
  }
  const groups: FooterGroups = { logo: [], legal: [], navigation: [], contact: [], social: [], actions: [], copyright: [] }
  const controls = 'a[href],button,[role=button],[role=link],input[type=submit]'
  const hint = (e: Element) => ['class', 'alt', 'aria-label', 'title', 'src'].map(k => e.getAttribute(k)).join(' ')
  const branded = (e: Element) => /(?:^|[\s_-])(logo|brand|wordmark)(?:[\s_.-]|$)/i.test(hint(e))
  const seen = new Set<string>()
  let badge = false
  let ambiguousLogo = false
  let ambiguousAction = false
  let ambiguousLegal = false
  for (const e of all(controls)) {
    const href = e.getAttribute('href')
    const url = href !== null && URL.canParse(href, document.baseURI) ? new URL(href, document.baseURI) : null
    const text = e.textContent?.trim() || ''
    const mark = [...e.querySelectorAll('img,svg')].find(visible)
    const label = [hint(e), text, mark && hint(mark)].join(' ')
    const b = box(e)
    if (url && (known.includes(url.href) || /privacy|terms|cookies?|disclaimer|legal|polic(?:y|ies)/i.test(
      url.pathname.split('/').at(-1) + ' ' + text + ' ' + (e.getAttribute('aria-label') || '')))) {
      if (!seen.has(url.href)) groups.legal.push(b)
      seen.add(url.href)
      continue
    }
    if (url && /^(mailto|tel):/.test(url.protocol)) {
      groups.contact.push(b)
      continue
    }
    if (url && /(^|\.)(instagram\.com|facebook\.com|github\.com|linkedin\.com|twitter\.com|x\.com|youtube\.com|tiktok\.com|discord\.gg|discord\.com|itch\.io|behance\.net|dribbble\.com|t\.me)$/.test(url.hostname)) {
      groups.social.push(b)
      continue
    }
    const store = url && /^(play\.google\.com|apps\.apple\.com)$/.test(url.hostname)
    const storeArt = !!mark && (store || /google[\s_-]*play|app[\s_-]*store|playstore/i.test(label))
    if (store || storeArt || /(?:^|[\s_-])(btn|button|cta)(?:[\s_-]|$)/i.test(hint(e))
      || e.matches('button,[role=button],input[type=submit]') && !e.closest('nav,li')) {
      groups.actions.push(b)
      if (storeArt) badge = true
      continue
    }
    const home = url && url.origin === location.origin && !url.hash
      && url.pathname.replace(/index\.html?$/, '') === location.pathname.replace(/index\.html?$/, '')
    if ((branded(e) || mark && branded(mark)) && (home || !url || mark)) {
      groups.logo.push(mark ? box(mark) : b)
    } else if (mark && home && !text) {
      ambiguousLogo = true
    } else if (url && /\.pdf$/i.test(url.pathname)) {
      ambiguousLegal = true
    } else if (url && url.origin === location.origin || e.closest('nav,[role=navigation]')) {
      // Keep this correction scoped to v2 navigation candidates (see currentFooterAnalysis).
      // Resolving a blank href against the page produces a misleading home URL.
      if (e.matches('a') && (!href?.trim() || href.trim() === '#')) {
        // Address and hours still occupy space in an established contact list.
        const list = e.closest('ul,ol,[role=list]')
        if (text && /\bcontacts?\b/i.test(e.getAttribute('class') || '')
          && list && [...list.querySelectorAll('a[href^="mailto:"],a[href^="tel:"]')].some(visible)) {
          groups.contact.push(b)
        }
        continue
      }
      const title = /(?:^|[\s_-])title(?:[\s_-]|$)/i.test(e.getAttribute('class') || '')
      const domain = /^(?:[\w-]+\.)+[a-z]{2,}$/i.test(text)
      if (home && !url.search && text && !/^(?:home|back to home)$/i.test(text)
        && (title || domain)) groups.logo.push(b)
      else groups.navigation.push(b)
    } else {
      ambiguousAction = true
    }
  }
  for (const e of all('img,svg,[class*="logo" i],[class*="brand" i]')) {
    if (e.closest(controls) || e.querySelector(controls) || !branded(e)
      || e.parentElement?.closest('[class*="logo" i],[class*="brand" i]')) continue
    if (e.matches('img,svg') || e.textContent?.trim() || e.querySelector('img,svg')) groups.logo.push(box(e))
  }
  // Use the smallest enclosing element for split text, including a nested copyright year.
  function leaves(pattern: RegExp) {
    const matches = [root, ...all('*')].filter(e => pattern.test((e as HTMLElement).innerText || ''))
    return matches.filter(e => !matches.some(child => e !== child && e.contains(child)))
  }
  for (const e of leaves(/©|\bcopyright\b|all rights reserved/i)) groups.copyright.push(box(e))
  for (const e of leaves(/[\w.+-]+@[\w.-]+\.\w{2,}/)) {
    if (!e.closest(controls) && !e.querySelector(controls)) groups.contact.push(box(e))
  }
  if (!Object.values(groups).some(items => items.length)) throw new Error('No measurable footer groups')

  let background: FooterView['background'] = 'transparent'
  const layers = [root, ...all('div,section,nav').filter(e =>
    rect(e).width >= rect(root).width * .75 && rect(e).height >= rect(root).height * .5)]
  for (const e of layers) {
    for (const pseudo of ['', '::before', '::after']) {
      const css = getComputedStyle(e, pseudo)
      if (pseudo && (css.content === 'none' || css.display === 'none'
        || parseFloat(css.width) < rect(root).width * .75 || parseFloat(css.height) < rect(root).height * .5)) continue
      if (css.backgroundImage.includes('url(')) background = 'image'
      else if (background !== 'image' && css.backgroundImage.includes('gradient(')) background = 'gradient'
      else if (background === 'transparent' || background === 'translucent') {
        const alpha = css.backgroundColor.match(/^rgba\(.*,\s*([\d.]+)\)$/)
        if (!alpha) background = 'solid'
        else if (Number(alpha[1]) > 0) background = 'translucent'
      }
    }
  }
  // A short full-width strip may be the only paint behind the legal group.
  const legalRows = all('div,section,nav,ul').filter(e => {
    const r = rect(e)
    return groups.legal.length >= 2 && groups.legal.every(b => b.left >= r.left - 1 && b.right <= r.right + 1
      && b.top >= r.top - 2 && b.bottom <= r.bottom + 2)
  })
  if (background === 'transparent' && legalRows.some(e =>
    rect(e).width >= rect(root).width * .9 && getComputedStyle(e).backgroundImage.includes('gradient('))) {
    background = 'gradient'
  }
  const spread = legalRows.some(e => {
    const css = getComputedStyle(e)
    return css.justifyContent === 'space-between' && css.display === 'flex' && css.flexDirection === 'row'
      && [...e.children].filter(visible).length === groups.legal.length
  })
  return { groups, width: innerWidth, spread, background, badge, ambiguousLogo, ambiguousAction, ambiguousLegal }
}

export async function measureFooter(page: Page, legal?: LegalAnalysis): Promise<FooterView> {
  await page.evaluate(async () => {
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })
    await document.fonts.ready
  })
  await page.waitForTimeout(400)
  const urls = [legal?.privacy?.url, legal?.terms?.url].filter((u): u is string => !!u)
  const data = await page.evaluate(snapshot, urls)
  const { groups, width, background, badge, ambiguousLogo, ambiguousAction, ambiguousLegal } = data
  const layout = footerLayout(groups, width, data.spread)
  return {
    ...layout,
    ...(ambiguousLegal ? { legalLayout: null, legalAlignment: null, legalLinkCount: null } : {}),
    logoPosition: ambiguousLogo ? null : layout.logoPosition,
    hasContact: !!groups.contact.length, hasSocialLinks: !!groups.social.length,
    hasStoreBadge: badge, hasCTA: groups.actions.length ? true : ambiguousAction ? null : false,
    background,
  }
}
