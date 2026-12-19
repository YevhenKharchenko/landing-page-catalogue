import { parse, type DefaultTreeAdapterMap } from 'parse5'
import { carouselSourceVersion, type Carousel, type CarouselAnalysis } from '../core/carousel.ts'
import { swiperCalls, type SwiperCall } from './swiper-source.ts'

type Element = DefaultTreeAdapterMap['element']
type Parent = DefaultTreeAdapterMap['parentNode']
const attr = (el: Element, name: string) => el.attrs.find(a => a.name === name)?.value.trim() ?? ''
const classes = (el: Element) => attr(el, 'class').split(/\s+/)
const children = (el: Parent) => el.childNodes.filter((n): n is Element => 'tagName' in n)
const parent = (el: Element) => el.parentNode && 'tagName' in el.parentNode ? el.parentNode : null

function descendants(root: Parent): Element[] {
  return children(root).flatMap(child => [child, ...descendants(child)])
}

function text(el: Element): string {
  return el.childNodes.map(n => 'value' in n ? n.value :
    'tagName' in n && !['script', 'style', 'svg'].includes(n.tagName) ? text(n) : '').join(' ').trim()
}

function matches(el: Element, selector: string) {
  return selector.startsWith('#') ? attr(el, 'id') === selector.slice(1)
    : selector.startsWith('.') && classes(el).includes(selector.slice(1))
}

// Source order, including hidden siblings, is independent of viewport and Swiper clones.
function path(el: Element): string {
  const p = parent(el)
  if (!p) return el.tagName
  const siblings = children(p).filter(n => n.tagName === el.tagName)
  return path(p) + '>' + el.tagName + ':nth-of-type(' + (siblings.indexOf(el) + 1) + ')'
}

function section(el: Element): Element | null {
  for (let p = parent(el); p; p = parent(p)) {
    if (p.tagName === 'section' || classes(p).includes('section') || attr(p, 'role') === 'region') return p
  }
  return null
}

function role(el: Element, block: Element | null) {
  const labels = [el, ...(block ? [block] : [])].flatMap(n =>
    [attr(n, 'id'), attr(n, 'class'), attr(n, 'aria-label')])
  const heading = block && descendants(block).find(n => /^h[12]$/.test(n.tagName))
  if (heading) labels.push(text(heading))
  const hint = labels.join(' ').toLowerCase().replaceAll('_', '-')
  const word = hint.match(/\b(gallery|screenshots?|reviews?|testimonials?|features|gameplay|faq|about|characters|benefits|team|pricing|process|games|services|locations|stats|advantages|collaborators|samples|platform|lab|play)\b/)?.[1]
  if (!word) return null
  if (/^(review|testimonial)/.test(word)) return 'testimonials'
  if (word.startsWith('screenshot')) return 'gallery'
  return word
}

function controls(scope: Element, call: SwiperCall, issues: string[]): Carousel['candidates'] {
  const nodes = descendants(scope).filter(n => {
    for (let p = parent(n); p && p !== scope; p = parent(p)) {
      if (classes(p).includes('swiper-wrapper') || p.tagName === 'section') return false
    }
    return true
  })
  const arrows = new Set<Element>()
  const pagination = new Set<Element>()
  for (const n of nodes) {
    const keys = [...classes(n), attr(n, 'id')]
    if (keys.some(k => /^(?:[\w-]+-)?(?:arrow-btn|arrow-button|swiper-button-(?:prev|next)|prev-btn|next-btn)$/.test(k))) arrows.add(n)
    if (keys.some(k => /^(?:[\w-]+-)?(?:dots|pagination|pager)$/.test(k))) pagination.add(n)
  }
  function add(selector: string | null | undefined, set: Set<Element>) {
    if (!selector) return
    const found = nodes.filter(n => matches(n, selector))
    if (found.length === 1) set.add(found[0])
    else issues.push('Unresolved control for ' + call.selector + ': ' + selector)
  }
  for (const { navigation, pagination: pager } of [call.declared.base, ...Object.values(call.declared.breakpoints)]) {
    if (navigation && typeof navigation === 'object') {
      add(navigation.prevEl, arrows)
      add(navigation.nextEl, arrows)
    }
    if (pager && typeof pager === 'object') add(pager.el, pagination)
  }
  const ordered = nodes.filter(n => arrows.has(n))
  const pager = pagination.size === 1 ? [...pagination][0] : null
  const indicators = pager && children(pager).filter(n => classes(n).some(k => /(?:^|-)dot$|pagination-bullet$/.test(k)))
  return {
    arrows: ordered.map(path), pagination: [...pagination].map(path),
    indicatorCount: indicators?.length || null,
    surroundsInMarkup: pager && ordered.length === 2 && parent(ordered[0]) === parent(pager)
      && parent(ordered[1]) === parent(pager)
      ? nodes.indexOf(ordered[0]) < nodes.indexOf(pager) && nodes.indexOf(pager) < nodes.indexOf(ordered[1]) : null,
  }
}

export function scriptSources(html: string) {
  return descendants(parse(html)).filter(n => n.tagName === 'script'
    && ['', 'module', 'text/javascript', 'application/javascript'].includes(attr(n, 'type')))
    .map(n => ({ src: attr(n, 'src'), code: text(n) }))
}

export function extractCarouselAnalysis(input: {
  html: string, scripts: string[], revision: string, url: string, issues?: string[]
}): CarouselAnalysis {
  const issues = [...(input.issues ?? [])]
  const nodes = descendants(parse(input.html))
  const blocks = nodes.filter(el => el.tagName === 'section' || classes(el).includes('section') || attr(el, 'role') === 'region')
  const wrappers = nodes.filter(n => classes(n).includes('swiper-wrapper'))
  const byRoot = new Map<Element, SwiperCall[]>()
  const controlSelectors = new Set<string>()
  if (nodes.some(n => classes(n).some(k => ['slick-slider', 'slick-initialized', 'splide', 'carousel'].includes(k))
    || attr(n, 'aria-roledescription').toLowerCase() === 'carousel')) {
    issues.push('Possible unsupported carousel markup')
  }
  for (const [i, script] of input.scripts.entries()) {
    let calls: SwiperCall[]
    try { calls = swiperCalls(script, issues, controlSelectors) }
    catch { issues.push('Cannot parse script ' + (i + 1)); continue }
    for (const call of calls) {
      const targets = /^[.#][a-zA-Z_][\w-]*$/.test(call.selector) ? nodes.filter(n => matches(n, call.selector)) : []
      if (!targets.length || (call.selector.startsWith('#') && targets.length > 1)) {
        issues.push('Unresolved selector: ' + call.selector)
        continue
      }
      for (const target of targets) {
        const list = byRoot.get(target) ?? []
        list.push(call)
        byRoot.set(target, list)
      }
    }
  }

  for (const selector of controlSelectors) {
    if (!nodes.some(n => matches(n, selector))) issues.push('Unmatched control selector: ' + selector)
  }
  const carousels: Carousel[] = []
  for (const [root, calls] of byRoot) {
    if (calls.length !== 1) {
      issues.push('Ambiguous initialization: ' + path(root))
      continue
    }
    const call = calls[0]
    const tracks = wrappers.filter(w => parent(w) === root)
    if (tracks.length !== 1) {
      issues.push('Missing or ambiguous wrapper: ' + call.selector)
      continue
    }
    const slides = children(tracks[0]).filter(n => classes(n).includes('swiper-slide')
      && !classes(n).includes('swiper-slide-duplicate'))
    if (!slides.length) {
      issues.push('No static slides: ' + call.selector)
      continue
    }
    const block = section(root)
    const scope = block ?? root
    const shared = descendants(scope).filter(n => classes(n).includes('swiper-wrapper')).length > 1
    const image = slides.some(s => s.tagName === 'img' || descendants(s).some(n => n.tagName === 'img'))
    const copy = slides.some(s => text(s))
    carousels.push({
      id: path(root), selector: call.selector, sectionIndex: block ? blocks.indexOf(block) : null,
      library: 'swiper', role: role(root, block), slideCount: slides.length,
      content: image ? (copy ? 'mixed' : 'images') : copy ? 'text' : null,
      declared: call.declared, candidates: controls(shared ? root : scope, call, issues),
      mobile: null, desktop: null,
    })
  }
  for (const w of wrappers) {
    const root = parent(w)
    if (!root || !byRoot.has(root)) issues.push('Unmatched wrapper: ' + path(w))
  }
  return {
    version: carouselSourceVersion, revision: input.revision, url: input.url,
    status: issues.length ? 'partial' : 'complete', carousels, issues: [...new Set(issues)],
  }
}
