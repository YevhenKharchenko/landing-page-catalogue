import type { Page } from 'playwright'
import type { Analysis, SectionLayout } from '../core/analysis.ts'

// Keep the DOM nodes and helpers in the browser for either consumer.
export function detectSections() {
  const all = (selector: string, root: ParentNode = document) => [...root.querySelectorAll(selector)]
  const visible = (el: Element) => {
    const rect = el.getBoundingClientRect()
    return rect.height > 0 && rect.width > 0 && rect.right > 0 && rect.left < innerWidth
      && el.checkVisibility({ checkVisibilityCSS: true, checkOpacity: true })
  }
  const root = document.querySelector('main') ?? document.body
  const selector = 'section, .section, [role="region"]'
  const blocks = all(selector, root).filter(el => visible(el)
    && !el.parentElement?.closest(selector)
    && !el.closest('header,footer,dialog,[role="dialog"],[class*="cookie" i],[id*="cookie" i]'))
  function label(el: Element, i: number): Analysis['sections'][number] {
    const key = [el.id, el.className, el.getAttribute('aria-label'), el.querySelector('h1,h2')?.textContent]
      .join(' ').toLowerCase().replace(/[-_]/g, ' ')
    if (/\bhero\b/.test(key) || (i === 0 && el.querySelector('h1'))) return 'hero'
    if (/\bfaq[s]?\b|frequently asked questions/.test(key)) return 'faq'
    if (/\b(testimonials?|reviews?|feedback)\b/.test(key)) return 'testimonials'
    if (/\b(gallery|screenshots?)\b/.test(key)) return 'gallery'
    if (/\babout\b|game description/.test(key)) return 'about'
    if (/\bfeatures?\b/.test(key)) return 'features'
    if (/\bcontacts?\b|get in touch/.test(key)
      && (el.querySelector('form,a[href^="mailto:"],a[href^="tel:"]') || /contact|get in touch/i.test(el.querySelector('h2')?.textContent ?? ''))) return 'contact'
    return 'unknown'
  }
  const sections = blocks.map(label)
  const footer = all('footer,[role="contentinfo"]').find(el => visible(el) && !el.closest('section,article'))
  const sectionCount = blocks.length || null
  if (footer) {
    blocks.push(footer)
    sections.push('footer')
  }

  return { all, visible, blocks, sections, sectionCount, footer }
}

export async function measure(page: Page) {
  const detected = await page.evaluateHandle(detectSections)
  try {
    return await detected.evaluate(measureStructure)
  } finally {
    await detected.dispose()
  }
}

async function measureStructure({ all, visible, blocks, sections, sectionCount }: ReturnType<typeof detectSections>) {
  // Count aligned, similarly sized siblings, not the number of items in a list.
  function grid(block: Element) {
    for (const group of [block, ...all('ul,ol,div,[role=list]', block)]) {
      if (group.children.length < 2 || group.closest('nav,.swiper-wrapper')) continue
      const children = [...group.children].filter(visible)
      const first = children[0]
      if (!first || !children.every(el => el.tagName === first.tagName)) continue
      if (!children.every(el => el.matches('article,li,[role=listitem],[class*="card"]')
        || (el.querySelector('h3,h4') && el.querySelector('img,p')))) continue
      const rects = children.map(el => el.getBoundingClientRect())
      const base = rects[0]
      if (base.height < 75 || base.width < 100) continue
      const row = rects.filter(r => Math.abs(r.top - base.top) < 6).sort((a, b) => a.left - b.left)
      if (row.length >= 2 && row.every((r, i) => Math.abs(r.width - base.width) < 8
        && (!i || r.left >= row[i-1].right - 2))) {
        return { columns: rects.every(r => Math.abs(r.width - base.width) < 8) ? row.length : null }
      }
    }
    return null
  }

  function textRect(el: Element) {
    const range = document.createRange()
    range.selectNodeContents(el)
    return range.getBoundingClientRect()
  }
  const hasBackground = (el: Element) => getComputedStyle(el).backgroundImage.includes('url(')
  const swiper = (block: Element) => all('.swiper-initialized > .swiper-wrapper', block)
    .some(el => el.children.length > 1 && visible(el))
  const carousel = (block: Element) => swiper(block)
    || all('.slick-initialized, .splide.is-initialized, [aria-roledescription="carousel" i]', block).some(visible)
  const accordion = (block: Element) => all('details > summary,.accordion-button,[data-accordion]', block).some(visible)
    || all('button,[role=button]', block).filter(el => visible(el)
      && (/question|faq|accordion/i.test(el.className)
        || (el.hasAttribute('aria-expanded') && document.getElementById(el.getAttribute('aria-controls') ?? '')))).length >= 2

  // A wide CSS box can paint a narrower image. Only resolve simple, single-image sizes.
  async function backgroundWidth(el: Element) {
    const css = getComputedStyle(el)
    const width = el.getBoundingClientRect().width
    if (css.backgroundSize === 'cover') return width
    const size = css.backgroundSize.match(/^([\d.]+)(%|px)(?: [^,]+)?$/)
    if (size) return Number(size[1]) * (size[2] === '%' ? width / 100 : 1)
    const url = css.backgroundImage.match(/^url\("([^"]+)"\)$/)?.[1]
    if (!url || css.backgroundSize !== 'auto') return null
    const image = new Image()
    image.src = url
    await Promise.race([image.decode().catch(() => {}), new Promise(resolve => setTimeout(resolve, 2500))])
    return image.naturalWidth || null
  }

  async function structure(block: Element) {
    const box = block.getBoundingClientRect()
    const backgrounds = [block, ...all('*', block)].filter(el =>
      visible(el) && hasBackground(el) && el.getBoundingClientRect().height >= box.height * .35)
    const backdrops = backgrounds.filter(el => el.getBoundingClientRect().width >= innerWidth * .9)
    const backdrop = backdrops.length > 0
    const background = backdrops.length === 1 ? backdrops[0] : null
    const width = background && await backgroundWidth(background)
    const media = [...all('img,canvas,video', block), ...backgrounds.filter(el => el !== block
      && el.getBoundingClientRect().width < box.width * .8 && !el.textContent?.trim())]
      .filter(visible).map(el => el.getBoundingClientRect())
      .filter(r => r.width >= box.width * .18 && r.height >= 100)
    const text = all('h1,h2,h3,p,li', block).filter(el => visible(el) && el.textContent?.trim()
      && !el.querySelector('img,video,canvas,li,p,h3')).map(textRect).filter(r => r.width > 0)
    const centered = (r: DOMRect) => Math.abs(r.x + r.width / 2 - (box.x + box.width / 2)) < box.width * .09
    const heading = all('h1,h2', block).find(el => visible(el) && el.textContent?.trim())
    const centerTitle = heading && centered(textRect(heading))
    const full = media.some(r => r.width >= innerWidth * .9)
    const fullBackground = width !== null && width >= innerWidth * .9
    const cards = grid(block)
    let sideBackground: 'left' | 'right' | null = null
    if (background && width && width >= box.width * .3 && width < box.width * .85 && text.length
      && getComputedStyle(background).backgroundRepeat === 'no-repeat') {
      const position = getComputedStyle(background).backgroundPositionX
      if (position === '100%' && text.every(r => r.right <= box.right - width + 4)) sideBackground = 'right'
      if (position === '0%' && text.every(r => r.left >= box.left + width - 4)) sideBackground = 'left'
    }
    const sides = new Set<'left' | 'right'>()
    for (const image of media) {
      for (const r of text) {
        if (r.bottom <= image.top || r.top >= image.bottom) continue
        if (image.right <= r.left + 4) sides.add('left')
        if (image.left >= r.right - 4) sides.add('right')
      }
    }
    const flanked = sides.size === 2 && media.length === 2
      && Math.min(media[0].bottom, media[1].bottom) > Math.max(media[0].top, media[1].top)
    const result: SectionLayout = { layout: 'unknown', columns: null, imagePlacement: null }
    if (carousel(block)) result.layout = 'carousel'
    else if (accordion(block)) result.layout = 'accordion'
    else if (cards) {
      result.layout = 'card-grid'
      result.columns = cards.columns
    } else if (flanked) {
      result.imagePlacement = 'both-sides'
      result.columns = 3
    } else if (sideBackground || sides.size === 1 || (sides.size === 2 && media.length > 1)) {
      result.layout = 'split-text-image'
      result.imagePlacement = sideBackground || (sides.size === 1 ? [...sides][0] : 'alternating')
      result.columns = 2
    } else if (text.length && text.every(centered) && !media.length) {
      result.layout = 'centered-text'
      result.columns = 1
    } else if (full || fullBackground) result.layout = 'full-width-image'

    if (full) result.imagePlacement = 'full-width'
    else if (!result.imagePlacement && media.length === 1 && text.length) {
      if (text.every(r => r.bottom <= media[0].top + 2)) result.imagePlacement = 'below'
      if (text.every(r => r.top >= media[0].bottom - 2)) result.imagePlacement = 'above'
    }
    if (!result.imagePlacement && backdrop) result.imagePlacement = 'background'
    return { result, backdrop, centerTitle, full, fullBackground, sideBackground }
  }

  const measured = await Promise.all(blocks.map(structure))
  const sectionLayouts = measured.map(m => m.result)
  const hero = measured[sections.indexOf('hero')]
  const heroLayout: Analysis['heroLayout'] = !hero ? 'unknown'
    : hero.sideBackground ? 'other'
    : hero.result.layout === 'split-text-image' ? 'split'
    : hero.centerTitle ? 'centered'
    : hero.full || hero.fullBackground ? 'full-width' : 'unknown'
  // CSS geometry describes the container, not the composition inside its artwork.
  const heroBackground = hero?.backdrop ?? null
  const heroVisualLayout = hero?.sideBackground ? 'split'
    : heroBackground || hero?.full ? 'unknown' : heroLayout
  const sticky = all('header,[role=banner],nav').some(el => {
    const style = getComputedStyle(el)
    return visible(el) && ['fixed','sticky'].includes(style.position) && style.top !== 'auto'
  })

  function action(el: Element) {
    if (!visible(el) || el.matches(':disabled,[aria-disabled=true],[aria-expanded]')
      || el.closest('dialog,[role=dialog],[class*="cookie" i],[class*="faq" i],[class*="accordion" i],details,[class*="pagination" i]')) return false
    const label = (el.getAttribute('aria-label') || el.textContent?.trim() || el.querySelector('img')?.alt
      || el.getAttribute('value') || '').trim()
    if (!/^(play|download|install|get|buy|book|start|try|join|subscribe|sign up|contact|learn more|shop|register|explore|schedule|choose|browse|view|request|order|donate|apply|send)\b/i.test(label)
      || /\b(slides?|slideshow|previous|next|menu|cookies?)\b|\?$/i.test(label)) return false
    const css = getComputedStyle(el)
    const button = el.matches('button,input,[role=button],[class*="btn" i],[class*="button" i],[class*="cta" i]')
      || (parseFloat(css.paddingLeft) > 0 && (css.backgroundColor !== 'rgba(0, 0, 0, 0)'
        || css.backgroundImage !== 'none' || parseFloat(css.borderTopWidth) > 0))
    return button || el.matches('a[href*="play.google.com/store/apps/"],a[href*="apps.apple.com/"]')
  }
  const ctaCount = all('a[href],button,[role=button],input[type=submit],input[type=button]').filter(action).length || null
  const technologies: Analysis['technologies'] = ['HTML']
  if (document.styleSheets.length) technologies.push('CSS')
  if (document.querySelector('script[src],script[type=module]')) technologies.push('JavaScript')
  if (document.querySelector('script[type=module]')) technologies.push('ES modules')
  if (blocks.some(swiper)) technologies.push('Swiper')
  return { sections, sectionCount, heroLayout, heroVisualLayout, heroBackground, sectionLayouts, ctaCount, technologies,
    components: { carousel: blocks.some(carousel) || null, accordion: blocks.some(accordion) || null,
      'sticky header': sticky || null, cta: ctaCount ? true : null } } as const
}
