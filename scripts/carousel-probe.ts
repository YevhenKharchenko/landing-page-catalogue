import type { Carousel } from '../core/carousel.ts'

interface Runtime {
  initialized: boolean
  activeIndex: number
  realIndex: number
  snapIndex: number
  snapGrid: number[]
  slides: HTMLElement[]
  animating: boolean
  isBeginning: boolean
  isEnd: boolean
  allowTouchMove: boolean
  params: {
    loop: boolean, speed: number, slidesPerGroup: number, simulateTouch: boolean,
    autoplay?: { enabled?: boolean, delay?: number }
  }
  autoplay?: { running: boolean, stop(): void, start(): void }
  slideTo(index: number, duration: number): void
  slideToLoop(index: number, duration: number): void
  slidePrev(duration: number): void
  slideNext(duration: number): void
}

// A Playwright handle owns this closure for one instance. No globals or site code patches.
export function createProbe({ instances, index, fast }: { instances: Carousel[], index: number, fast: boolean }) {
  const roots = instances.map(c => document.querySelector<HTMLElement & { swiper?: Runtime }>(c.id))
  const root = roots[index]!
  const c = instances[index]
  if (!root?.matches(c.selector) || !root.swiper?.initialized) throw Error('Missing runtime instance')
  const s = root.swiper
  const original = s.realIndex
  const speed = s.params.speed
  const paused: Runtime[] = []
  const originalSiblings = roots.map(r => r !== root ? r?.swiper?.realIndex : undefined)
  const count = c.slideCount!
  const scope = root.closest('section,.section,[role="region"]') ?? root
  const frame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
  const visible = (e: Element) => e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })
    && e.getBoundingClientRect().width > 0
  function controls(paths: string[]) {
    return paths.map(path => document.querySelector<HTMLElement>(path))
      .filter((e): e is HTMLElement => !!e && scope.contains(e) && visible(e)
        && !roots.some(other => other && other !== root && other.contains(e)))
  }
  function indicators() {
    const pages = controls(c.candidates.pagination)
    return pages.length === 1 ? [...pages[0].children].filter(visible) : []
  }

  // Compare the same logical slide's rendered position across samples, even if
  // loop maintenance moves nodes around without changing the track transform.
  function sample() {
    const dots = indicators()
    const first = s.slides.find(n => n.dataset.swiperSlideIndex === '0') ?? s.slides[0]
    return {
      real: s.realIndex, snap: s.snapIndex, start: s.isBeginning, end: s.isEnd,
      x: Math.round(first.getBoundingClientRect().left - root.getBoundingClientRect().left),
      active: dots.findIndex(e => e.matches('.active,.is-active,.swiper-pagination-bullet-active,[aria-current=true]')),
      targets: dots.map(e => e.getAttribute('data-slide-index')),
      siblings: roots.map(r => r === root ? null : r?.swiper?.realIndex ?? null),
    }
  }

  async function settled() {
    const deadline = performance.now() + Math.max(2000, 2 * s.params.speed)
    let last = sample()
    do {
      await frame()
      await frame()
      const now = sample()
      // A slide's own delayed scale transition may outlive Swiper's track animation.
      const scaling = root.getAnimations({ subtree: true }).some(a => a instanceof CSSTransition
        && a.transitionProperty === 'transform' && a.playState === 'running'
        && a.effect instanceof KeyframeEffect && a.effect.target?.classList.contains('swiper-slide'))
      if (!scaling && !s.animating && now.real === last.real && now.x === last.x) return now
      last = now
    } while (performance.now() < deadline)
    throw Error('Transition did not settle')
  }

  async function seek(to: number) {
    if (s.params.loop) s.slideToLoop(to, 0)
    else s.slideTo(to, 0)
    return settled()
  }

  function clipping() {
    const slide = s.slides[s.activeIndex]
    const box = slide.getBoundingClientRect()
    for (let p = slide.parentElement; p; p = p.parentElement) {
      if (getComputedStyle(p).overflowY === 'visible') continue
      const bottom = p.getBoundingClientRect().top + p.clientTop + p.clientHeight
      if (box.bottom <= bottom + 1) continue
      const range = document.createRange()
      const walker = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT)
      const lines: number[] = []
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (!n.textContent?.trim()) continue
        range.selectNodeContents(n)
        lines.push(...[...range.getClientRects()].map(r => r.bottom))
      }
      return { ancestor: p.className, bottom, slideBottom: box.bottom, scrollTop: p.scrollTop,
        textBottom: lines.length ? Math.max(...lines) : null,
        imageBottom: slide.querySelector('img')?.getBoundingClientRect().bottom ?? null,
        transform: getComputedStyle(slide).transform }
    }
    return null
  }

  const config = s.params.autoplay
  const runtime = {
    loop: !!s.params.loop, group: s.params.slidesPerGroup, snaps: s.snapGrid.length,
    allowTouch: s.allowTouchMove, simulateMouse: s.params.simulateTouch,
    module: !!s.autoplay, delay: config?.delay ?? null, enabled: config?.enabled ?? null,
  }
  let running = false
  async function observe() {
    // scrollIntoView can also scroll overflow:hidden ancestors and alter clipping.
    const box = root.getBoundingClientRect()
    window.scrollBy({ top: box.top + box.height / 2 - innerHeight / 2, behavior: 'instant' })
    await frame()
    await frame()
    for (const r of roots) {
      const other = r?.swiper
      if (other && other !== s && other.autoplay?.running) {
        other.autoplay.stop()
        paused.push(other)
      }
    }
    const before = await settled()
    const expected = config && config.enabled !== false
    // Only configured/running instances need an idle observation window.
    const delay = (expected && (!fast || s.autoplay)) || s.autoplay?.running ? config?.delay ?? 3000 : null
    if (delay !== null) {
      const deadline = performance.now() + delay + s.params.speed + 250
      while (performance.now() < deadline && s.realIndex === before.real) await frame()
    }
    const after = await settled()
    running = !!s.autoplay?.running
    if (running) s.autoplay!.stop()
    // Only shorten manual transitions, after observing the natural timer.
    if (fast) s.params.speed = 0
    return { runtime, before, after, running, clipping: clipping(), observed: delay !== null,
      foreground: document.visibilityState === 'visible' }
  }

  function control(kind: 'next' | 'prev' | 'pager' | 'second') {
    if (kind === 'second') return indicators()[1]
    if (kind === 'pager') return indicators().at(-1)
    const buttons = controls(c.candidates.arrows).filter(e => !e.matches(':disabled,[aria-disabled=true]'))
    buttons.sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left)
    return kind === 'prev' ? buttons[0] : buttons.at(-1)
  }

  let pointer: string | null = null
  const record = (e: PointerEvent) => { pointer = e.pointerType }
  const suppressClick = (e: MouseEvent) => { e.preventDefault(); e.stopImmediatePropagation() }
  function release() {
    root.removeEventListener('pointerdown', record, true)
    root.removeEventListener('click', suppressClick, true)
    return pointer
  }
  function gesture() {
    const box = root.getBoundingClientRect()
    for (const fy of [0.55, 0.35, 0.7, 0.05, 0.95]) {
      for (const fx of [0.86, 0.8, 0.73]) {
        const x = Math.round(box.left + box.width * fx), y = Math.round(box.top + box.height * fy)
        const hit = document.elementFromPoint(x, y)
        if (!hit || !root.contains(hit) || hit.closest('a, input, textarea, select, form')) continue
        pointer = null
        root.addEventListener('pointerdown', record, { capture: true, once: true })
        root.addEventListener('click', suppressClick, { capture: true, once: true })
        return { x, y, distance: Math.round(Math.min(x - 8, box.width * 0.8)) }
      }
    }
    return null
  }

  async function restore() {
    release()
    const end = await seek(original)
    originalSiblings.forEach((n, i) => {
      const other = roots[i]?.swiper
      if (n === undefined || !other || other.realIndex === n) return
      if (other.params.loop) other.slideToLoop(n, 0)
      else other.slideTo(n, 0)
    })
    await frame()
    await frame()
    s.params.speed = speed
    for (const other of paused) other.autoplay!.start()
    if (running) s.autoplay?.start()
    return end.real === original && originalSiblings.every((n, i) => n === undefined || roots[i]?.swiper?.realIndex === n)
  }

  return { observe, seek, settled, control, gesture, release, restore,
    previous: () => s.slidePrev(0), next: () => s.slideNext(0), count }
}

export type Sample = Awaited<ReturnType<ReturnType<typeof createProbe>['settled']>>
