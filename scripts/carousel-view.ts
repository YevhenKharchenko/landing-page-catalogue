import type { Page } from 'playwright'
import type { Carousel } from '../core/carousel.ts'

type View = NonNullable<Carousel['desktop']>
type Pager = NonNullable<View['pagination']>
type Arrows = NonNullable<View['arrows']>
interface Swiper {
  initialized: boolean
  enabled: boolean
  isLocked: boolean
  allowTouchMove: boolean
  snapGrid: number[]
  activeIndex: number
  params: { loop?: boolean, direction?: string, slidesPerGroup?: number }
  slideTo(index: number, speed: number, callbacks: boolean): void
}

// Serialized by Playwright. Each root is resolved before any track is repositioned.
export function inspectCarouselViews(input: Carousel[] | { initial: Carousel[] }) {
  const instances = Array.isArray(input) ? input : input.initial
  const rect = (e: Element) => e.getBoundingClientRect()
  const cx = (r: DOMRect) => r.left + r.width / 2
  const cy = (r: DOMRect) => r.top + r.height / 2
  const painted = (e: Element) => e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })
    && rect(e).width > 0 && rect(e).height > 0

  // Measure the whole document vertically, but clip to the viewport horizontally.
  function clip(e: Element) {
    let left = 0, right = innerWidth, top = -Infinity, bottom = Infinity
    for (let p = e.parentElement; p && p !== document.documentElement; p = p.parentElement) {
      const style = getComputedStyle(p)
      const r = rect(p)
      if (style.overflowX !== 'visible') {
        left = Math.max(left, r.left + p.clientLeft)
        right = Math.min(right, r.left + p.clientLeft + p.clientWidth)
      }
      if (style.overflowY !== 'visible') {
        top = Math.max(top, r.top + p.clientTop)
        bottom = Math.min(bottom, r.top + p.clientTop + p.clientHeight)
      }
    }
    return { left, right, top, bottom }
  }

  function visible(e: Element) {
    if (!painted(e)) return false
    const r = rect(e), b = clip(e)
    return r.right > b.left && r.left < b.right && r.bottom > b.top && r.top < b.bottom
  }

  function slides(track: Element, frame: DOMRect) {
    const items = [...track.querySelectorAll(':scope > .swiper-slide')].filter(painted)
    const full = new Set<string | Element>()
    let left = false, right = false, centered: boolean | null = null
    for (const slide of items) {
      const r = rect(slide), b = clip(slide)
      if (r.bottom <= b.top || r.top >= b.bottom) continue
      const width = Math.min(b.right, r.right) - Math.max(b.left, r.left)
      if (width <= 0) continue
      if (slide.classList.contains('swiper-slide-active')) {
        centered = Math.abs(cx(r) - cx(frame)) <= Math.max(2, frame.width * 0.01)
      }
      if (width >= r.width - 1 && r.top >= b.top - 1 && r.bottom <= b.bottom + 1) {
        // Loop clones can occupy a real slot. Count a logical slide only once.
        full.add(slide.getAttribute('data-swiper-slide-index') ?? slide)
      } else if (width >= Math.max(4, r.width * 0.04)) {
        left ||= r.left < b.left - 1
        right ||= r.right > b.right + 1
      }
    }
    const partialSlides: View['partialSlides'] = left ? right ? 'both' : 'left' : right ? 'right' : 'none'
    return { visibleSlides: full.size, partialSlides, centered, items }
  }

  function appearance(items: Element[]): Pager['activeStyle'] {
    const active = items.filter(e => e.matches('.active,.is-active,.swiper-pagination-bullet-active,[aria-current="true"],[aria-selected="true"]'))
    const other = items.find(e => e !== active[0])
    if (active.length !== 1 || !other) return null
    const a = getComputedStyle(active[0]), b = getComputedStyle(other)
    const styles: NonNullable<Pager['activeStyle']> = []
    if (a.backgroundColor !== b.backgroundColor || a.color !== b.color || a.borderColor !== b.borderColor) styles.push('color')
    if (a.fill !== b.fill || a.backgroundImage !== b.backgroundImage) styles.push('fill')
    const scale = (s: CSSStyleDeclaration) => {
      const m = new DOMMatrixReadOnly(s.transform === 'none' ? undefined : s.transform)
      return [Math.hypot(m.a, m.b), Math.hypot(m.c, m.d), s.scale].join('/')
    }
    if (scale(a) !== scale(b)) styles.push('scale')
    if (a.width !== b.width || a.height !== b.height) styles.push('size')
    if (a.opacity !== b.opacity) styles.push('opacity')
    if (a.boxShadow !== b.boxShadow || a.filter !== b.filter) styles.push('custom')
    return styles.length ? styles : null
  }

  function alignment(r: DOMRect, frame: DOMRect) {
    const offset = cx(r) - cx(frame)
    return Math.abs(offset) < Math.max(4, frame.width * 0.06) ? 'center' : offset < 0 ? 'left' : 'right'
  }

  function pager(el: Element | undefined, frame: DOMRect): Pager {
    const result: Pager = { type: el ? null : 'none', position: null, alignment: null, indicatorCount: null,
      activeStyle: null, clickable: null, represents: null, windowed: null }
    if (!el) return result
    const items = [...el.children].filter(visible)
    // A full-width flex container may align its actual indicators to one side.
    const boxes = items.map(rect)
    const left = Math.min(...boxes.map(r => r.left))
    const right = Math.max(...boxes.map(r => r.right))
    const box = items.length ? new DOMRect(left, rect(el).top, right - left, rect(el).height) : rect(el)
    result.position = cy(box) < frame.top ? 'above' : cy(box) > frame.bottom ? 'below' : 'overlay'
    const spread = ['space-between', 'space-around', 'space-evenly'].includes(getComputedStyle(el).justifyContent)
    result.alignment = spread && items.length > 1 ? 'distributed' : alignment(box, frame)
    if (/^\s*\d+\s*[/|]\s*\d+\s*$/.test(el.textContent ?? '')) result.type = 'numeric'
    else if (items.length) {
      result.indicatorCount = items.length
      result.activeStyle = appearance(items)
      if (items.every(e => e.matches('img') || e.querySelector('img'))) result.type = 'thumbnails'
      else if (items.every(e => e.matches('svg') || e.querySelector('svg'))) result.type = 'custom'
      else if (items.every(e => rect(e).width >= 1.8 * rect(e).height)) result.type = 'bars'
      else if (items.every(e => rect(e).width <= 1.5 * rect(e).height)) result.type = 'dots'
      else result.type = 'custom'
    }
    return result
  }

  function arrows(nodes: Element[], pagination: Element | undefined, frame: DOMRect): Arrows {
    const result: Arrows = { present: nodes.length > 0, position: null, arrangement: null, surroundPagination: null }
    if (!nodes.length) return result
    const boxes = nodes.map(rect).sort((a, b) => a.left - b.left)
    const positions = new Set(boxes.map(r => cy(r) < frame.top ? 'above' : cy(r) > frame.bottom ? 'below' : 'middle'))
    if (positions.size === 1) result.position = [...positions][0] as Arrows['position']
    if (pagination && boxes.every(r => r.bottom < rect(pagination).top || r.top > rect(pagination).bottom)) {
      result.surroundPagination = false
    }
    if (boxes.length !== 2) return result
    const [a, b] = boxes
    if (a.bottom < b.top || b.bottom < a.top) return result
    const group = new DOMRect(a.left, a.top, b.right - a.left, a.height)
    result.arrangement = cx(a) < cx(frame) && cx(b) > cx(frame)
      && (cx(b) - cx(a) > frame.width * 0.75 || (result.position === 'middle' && cx(b) - cx(a) > frame.width * 0.3))
      ? 'opposite-sides' : `grouped-${alignment(group, frame)}`
    if (pagination) {
      const p = rect(pagination)
      result.surroundPagination = a.right <= p.left + 1 && b.left >= p.right - 1
        && cy(p) >= Math.max(a.top, b.top) && cy(p) <= Math.min(a.bottom, b.bottom)
    }
    return result
  }

  const roots = instances.map(c => document.querySelector<HTMLElement & { swiper?: Swiper }>(c.id))
  return instances.map((c, i): View | null => {
    const root = roots[i]
    const track = root?.querySelector(':scope > .swiper-wrapper')
    if (!root || !root.matches(c.selector) || !track) return null
    const view: View = { state: null, visibleSlides: null, partialSlides: null, centered: null,
      arrows: null, pagination: null, autoplay: null, loop: null, swipe: null, drag: null }
    if (!visible(root) || !painted(track)) return { ...view, state: 'hidden' }
    const frame = rect(root)
    const scope = root.closest('section,.section,[role="region"]') ?? root
    function candidates(paths: string[]) {
      const nodes = paths.map(path => document.querySelector(path))
      if (nodes.some(n => !n || !scope.contains(n) || roots.some(r => r && r !== root && r.contains(n)))) return null
      return (nodes as Element[]).filter(visible)
    }
    const buttons = candidates(c.candidates.arrows), pages = candidates(c.candidates.pagination)
    const page = pages?.length === 1 ? pages[0] : undefined
    if (pages && pages.length <= 1) view.pagination = pager(page, frame)
    if (buttons) view.arrows = arrows(buttons, page, frame)
    const s = root.swiper
    let layout = slides(track, frame)
    if (!layout.items.length || s?.params.direction === 'vertical') return view
    const style = getComputedStyle(track)
    const wrapped = style.display === 'grid' || style.flexWrap !== 'nowrap'
    const allFit = layout.visibleSlides === layout.items.length
    // Some responsive sites destroy Swiper and leave a fully visible list.
    if (!s && allFit && layout.items.length === c.slideCount && !buttons?.length && !page) {
      view.state = 'static'
    }
    if (s?.initialized && s.snapGrid.length) {
      const fixed = !s.enabled || s.isLocked || s.snapGrid.length === 1 ||
        (allFit && (wrapped || (!s.allowTouchMove && !buttons?.length && !page)))
      view.state = fixed ? 'static' : 'interactive'
      // Inspect an interior snap without clicking controls or testing behavior. Never
      // reorder a loop track. Controls above describe the settled initial position.
      if (Array.isArray(input) && !fixed && !s.params.loop && s.snapGrid.length > 2 && !wrapped && typeof s.slideTo === 'function') {
        const initial = s.activeIndex
        const middle = Math.floor(s.snapGrid.length / 2) * (s.params.slidesPerGroup ?? 1)
        try {
          s.slideTo(middle, 0, false)
          layout = slides(track, frame)
        } finally {
          s.slideTo(initial, 0, false)
        }
      }
    }
    view.visibleSlides = layout.visibleSlides
    view.partialSlides = layout.partialSlides
    if (view.state === 'interactive') view.centered = layout.centered
    return view
  })
}

export async function measureCarouselViews(page: Page, instances: Carousel[]) {
  await page.evaluate(async () => {
    for (const image of document.images) image.loading = 'eager'
    await Promise.all([...document.images].map(image => image.decode().catch(() => undefined)))
  })
  await page.addStyleTag({ content: '* { transition-duration: 0s !important }' })
  return page.evaluate(inspectCarouselViews, instances)
}
