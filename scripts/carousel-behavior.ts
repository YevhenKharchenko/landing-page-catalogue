import { readFile } from 'node:fs/promises'
import type { Page, JSHandle } from 'playwright'
import { isCarouselAnalysis, type Carousel } from '../core/carousel.ts'
import { pilotProjects } from './carousel-geometry.ts'
import { createProbe, type Sample } from './carousel-probe.ts'
import { inspectCarouselViews } from './carousel-view.ts'
import { measureLandingViews } from './landing-views.ts'
import { save, settings } from './files.ts'

type Probe = JSHandle<ReturnType<typeof createProbe>>
type Width = 'desktop' | 'mobile'

export function movement(a: Sample, b: Sample) {
  if (a.siblings.some((n, i) => b.siblings[i] !== n)) return null
  const changed = a.real !== b.real
  return changed === (Math.abs(a.x - b.x) > 1) ? changed : null
}

export function mapping(a: Sample, b: Sample, group: number, snaps: number, count: number) {
  if (!movement(a, b) || a.active !== 0 || b.active < 0) return null
  const n = a.targets.length
  if (n !== b.targets.length) return null
  const shifted = a.targets.some((t, i) => t !== b.targets[i])
  if (shifted && a.targets[n - 1] === String(b.real) && b.targets[b.active] === String(b.real)) {
    return { represents: 'slide', windowed: true } as const
  }
  if (shifted || b.active !== n - 1) return null
  if (group > 1 && n === snaps && b.snap === b.active && b.real > 0) {
    return { represents: 'group', windowed: false } as const
  }
  if (n === count && b.real === b.active) return { represents: 'slide', windowed: false } as const
  return null
}

async function gesture(page: Page, probe: Probe, touch: boolean) {
  const point = await probe.evaluate(p => p.gesture())
  if (!point || point.distance < 40) return false
  const { x, y, distance } = point
  if (!touch) {
    await page.mouse.move(x, y)
    await page.mouse.down()
    try { await page.mouse.move(x - distance, y, { steps: 12 }) }
    finally { await page.mouse.up() }
  } else {
    const session = await page.context().newCDPSession(page)
    try {
      for (let i = 0; i <= 7; i++) {
        await session.send('Input.dispatchTouchEvent', {
          type: i ? 'touchMove' : 'touchStart', touchPoints: [{ x: x - distance * i / 7, y }],
        })
        await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => resolve())))
      }
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    } finally { await session.detach() }
  }
  return await probe.evaluate(p => p.release()) === (touch ? 'touch' : 'mouse')
}

async function click(probe: Probe, kind: 'prev' | 'next' | 'pager' | 'second') {
  const handle = await probe.evaluateHandle((p, k) => p.control(k), kind)
  const button = handle.asElement()
  try {
    if (!button || await button.evaluate(el => !!el.closest('a[href],form'))) return false
    await button.click({ timeout: 1800 })
    return true
  } finally { await handle.dispose() }
}

export async function verifyInstance(page: Page, instances: Carousel[], index: number, width: Width, fast = false) {
  const c = instances[index]
  const view = structuredClone(c[width]!)
  const probe = await page.evaluateHandle(createProbe, { instances, index, fast })
  const traces: Record<string, Sample[]> = {}
  const issues: string[] = []
  async function reset() {
    const first = await probe.evaluate(p => p.seek(0))
    if (first.real !== 0) throw Error('Cannot reach first slide')
    return first
  }
  async function test(name: string, action: () => Promise<boolean>) {
    const before = await reset()
    try {
      if (!await action()) {
        issues.push(name + ': no usable input target')
        return null
      }
      const after = await probe.evaluate(p => p.settled())
      traces[name] = [before, after]
      return movement(before, after)
    } catch (error) {
      if (fast) throw error
      issues.push(name + ': ' + String(error).split('\n')[0])
      return null
    }
  }

  try {
    const idle = await probe.evaluate(p => p.observe())
    const { runtime } = idle
    const auto = movement(idle.before, idle.after)
    view.autoplay = idle.observed ? (idle.foreground && !(idle.running && !auto) ? auto : null)
      : !idle.running && auto === false ? false : null

    const first = await reset()
    await probe.evaluate(p => p.previous())
    const prev = await probe.evaluate(p => p.settled())
    const last = prev.real === c.slideCount! - 1 ? prev : await probe.evaluate(p => p.seek(p.count - 1))
    await probe.evaluate(p => p.next())
    const next = await probe.evaluate(p => p.settled())
    traces.boundary = [first, prev, last, next]
    view.loop = prev.real === c.slideCount! - 1 && next.real === 0 && movement(first, prev) && movement(last, next)
      ? true : first.start && last.end && movement(first, prev) === false && movement(last, next) === false ? false : null

    if (view.arrows?.present) {
      const forward = await test('next', () => click(probe, 'next'))
      view.arrows.functional = forward
      if (forward) {
        const back = await click(probe, 'prev')
        const returned = await probe.evaluate(p => p.settled())
        traces.next.push(returned)
        view.arrows.functional = back ? returned.real === 0 && movement(traces.next[1], returned) : null
      }
    }
    if (view.pagination?.indicatorCount) {
      view.pagination.clickable = await test('pager', () => click(probe, 'pager'))
      const pair = traces.pager
      const targets = pair && mapping(pair[0], pair[1], runtime.group, runtime.snaps, c.slideCount!)
      view.pagination.represents = targets?.represents ?? null
      view.pagination.windowed = targets?.windowed ?? null
      if (view.pagination.clickable && !targets) {
        await test('second', () => click(probe, 'second'))
        const second = traces.second?.[1]
        if (isProgressPager(pair, second, last)) {
          // Different interior slides light the same middle marker. Click targets
          // can still be individual indices, so classify the display separately.
          view.pagination.represents = 'progress'
          view.pagination.windowed = false
        } else issues.push('Pager moved but destination mapping was inconsistent')
      }
    }
    view.swipe = await test('swipe', () => gesture(page, probe, true))
    view.drag = await test('drag', () => gesture(page, probe, false))
    return { view, idle, traces, issues }
  } finally {
    const restored = await probe.evaluate(p => p.restore())
    await probe.dispose()
    if (!restored) throw Error('Could not restore ' + c.selector)
  }
}

export function isProgressPager(pair: Sample[], second: Sample | undefined, last: Sample) {
  return pair[0].targets.length === 3 && pair[0].active === 0 && pair[1].active === 1
    && second?.active === 1 && second.real !== pair[1].real && last.active === 2 && last.end
}

export async function ready(page: Page) {
  await page.addStyleTag({ content: 'html, body {scroll-behavior:auto!important} #cookie-banner,.cookie-banner,#cookie-consent {display:none!important}' })
  await page.evaluate(async () => {
    for (const i of document.images) i.loading = 'eager'
    await Promise.all([...document.images].map(i => i.decode().catch(() => undefined)))
  })
}

export async function compareGeometry(page: Page, instances: Carousel[]) {
  // Already-running CSS transitions can keep interpolating slide margins even
  // after changing transition-duration. Wait only for finite track animations.
  await page.evaluate(async () => {
    const animations = document.getAnimations().filter(animation => {
      const effect = animation.effect
      return animation.playState === 'running' && effect instanceof KeyframeEffect
        && effect.target?.closest('.swiper-wrapper') && Number(effect.getComputedTiming().endTime) < 3000
    })
    await Promise.allSettled(animations.map(animation => animation.finished))
  })
  // Match the geometry pass, then re-enable site transitions for actual input.
  const style = await page.addStyleTag({ content: '* { transition-duration: 0s !important }' })
  const initial = await page.evaluate(inspectCarouselViews, { initial: instances })
  const equivalent = await page.evaluate(inspectCarouselViews, instances)
  await style.evaluate(el => { el.parentNode?.removeChild(el) })
  return { initial, equivalent }
}

export async function measure(page: Page, instances: Carousel[], fresh = false) {
  const width = page.viewportSize()!.width === 390 ? 'mobile' : 'desktop'
  const { initial, equivalent } = await compareGeometry(page, instances)
  const result = []
  for (const [i, c] of instances.entries()) {
    const now = equivalent[i]
    const saved = fresh ? now : c[width]
    if (!saved) throw Error('Unresolved carousel: ' + c.selector)
    if (!now || now.state !== saved.state) throw Error('Geometry state changed: ' + c.selector)
    const geometry = { initial: initial[i]?.partialSlides, equivalent: now.partialSlides, full: now.visibleSlides }
    if (fresh) c[width] = saved
    const behavior = saved.state === 'interactive' ? await verifyInstance(page, instances, i, width, fresh)
      : { view: saved, issues: saved.state === null ? ['Unknown layout state'] : [] }
    result.push({ ...behavior, geometry })
  }
  return result
}

async function main() {
  const [file, ...extra] = process.argv.slice(2)
  if (!file || extra.length) throw new Error('Specify one geometry report')
  const { catalogue } = await settings()
  const jobs = pilotProjects(JSON.parse(await readFile(file, 'utf8')), catalogue.projects)
  for (const { carouselAnalysis } of jobs) {
    if (carouselAnalysis.carousels.some(c => !c.mobile || !c.desktop)) throw Error('Both geometry views required')
  }
  const reports = new Map<string, unknown>()
  const failures = await measureLandingViews(jobs, (page, p) => measure(page, p.carouselAnalysis!.carousels),
    (p, pair) => {
      const analysis = p.carouselAnalysis!
      const evidence = analysis.carousels.map((c, i) => {
        const { view: desktop, ...d } = pair.desktop[i]
        const { view: mobile, ...m } = pair.mobile[i]
        Object.assign(c, { desktop, mobile })
        return { id: c.id, desktop: d, mobile: m }
      })
      if (!isCarouselAnalysis(analysis)) throw Error('Invalid behavior report')
      reports.set(p.fullName, { fullName: p.fullName, carouselAnalysis: analysis, evidence })
    }, () => {}, ready)
  if (failures) throw Error('Incomplete pilot. Previous report preserved.')
  await save('discovery/stage22-behavior-pilot.json', jobs.map(p => reports.get(p.fullName)))
}

if (import.meta.main) main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
