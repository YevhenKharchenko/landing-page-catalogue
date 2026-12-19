import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium } from 'playwright'
import { compareGeometry, isProgressPager, mapping, movement, verifyInstance } from '../scripts/carousel-behavior.ts'
import type { Sample } from '../scripts/carousel-probe.ts'
import { extractCarouselAnalysis } from '../scripts/carousel-source.ts'

const start: Sample = {
  real: 0, snap: 0, start: true, end: false, x: 0, active: 0,
  targets: [null, null, null], siblings: [null, 0],
}
const end = { ...start, real: 2, x: -400, snap: 2, active: 2, start: false, end: true }

test('movement requires a rendered change and an isolated logical change', () => {
  assert.equal(movement(start, end), true)
  assert.equal(movement(start, start), false)
  assert.equal(movement(start, { ...end, x: 0 }), null)
  assert.equal(movement(start, { ...end, siblings: [null, 1] }), null)
  assert.equal(movement(start, { ...start, x: -20 }), null)
})

test('three progress markers need distinct interior destinations and an active end marker', () => {
  const one = { ...start, active: 1, real: 1, start: false }
  const two = { ...one, real: 2 }
  assert.ok(isProgressPager([start, two], one, { ...end, real: 4 }))
  assert.ok(!isProgressPager([start, two], one, { ...end, real: 5, active: -1 }))
  assert.ok(!isProgressPager([start, two], two, end))
})

test('pagination needs a matching destination and active indicator, including a clamped final group', () => {
  assert.deepEqual(mapping(start, end, 1, 3, 3), { represents: 'slide', windowed: false })
  assert.equal(mapping(start, end, 1, 8, 8), null)
  assert.equal(mapping(start, { ...end, active: 0 }, 1, 3, 3), null)
  assert.equal(mapping(start, { ...end, active: 1, real: 1 }, 1, 3, 3), null)
  assert.deepEqual(mapping({ ...start, targets: [null, null] }, {
    ...end, targets: [null, null], active: 1, snap: 1,
  }, 3, 2, 5), { represents: 'group', windowed: false })
  assert.deepEqual(mapping({ ...start, targets: ['0', '1', '2'] }, {
    ...end, active: 1, targets: ['1', '2', '3'],
  }, 1, 8, 8), { represents: 'slide', windowed: true })
})

test('real controls, inert pagination, separate pointer types and restoration on sibling tracks', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
  const rail = '<section><div class="rail"><div class="swiper-wrapper">' +
    '<div class="swiper-slide">Item</div>'.repeat(3) + '</div></div>' +
    '<button class="arrow-btn">Prev</button><button class="arrow-btn">Next</button>' +
    '<div class="dots"><i></i><i></i><i></i></div></section>'
  const html = `<style>
    .rail{width:300px;overflow:hidden;touch-action:none}
    .swiper-wrapper{display:flex}.swiper-slide{flex:none;width:300px;height:100px}
    i{display:inline-block;width:18px;height:18px;background:gray}.active{background:red}
  </style>` + rail.repeat(2)
  const analysis = extractCarouselAnalysis({ html, scripts: ['new Swiper(".rail", {})'],
    url: 'https://example.org/', revision: 'sample' })
  await page.setContent(html)
  await page.evaluate(() => {
    document.querySelectorAll<HTMLElement>('.rail').forEach((rail, index) => {
      const track = rail.firstElementChild as HTMLElement
      const section = rail.parentElement!
      const dots = section.querySelectorAll('i')
      const slides = [...track.children]
      const swiper = {
        initialized: true, enabled: true, allowTouchMove: true, animating: false, slides,
        params: { speed: 0, slidesPerGroup: 1, loop: false, autoplay: { delay: 30 } },
        snapGrid: [0, 300, 600], realIndex: 0, activeIndex: 0, snapIndex: 0, isBeginning: true, isEnd: false,
        slideTo(n: number) {
          this.activeIndex = this.realIndex = this.snapIndex = n
          this.isBeginning = n === 0
          this.isEnd = n === 2
          track.style.transform = 'translateX(' + (-300 * n) + 'px)'
          slides.forEach((el, i) => el.classList.toggle('swiper-slide-active', i === n))
          dots.forEach((el, i) => el.classList.toggle('active', i === n))
        },
        slidePrev() { this.slideTo(Math.max(0, this.realIndex - 1)) },
        slideNext() { this.slideTo(Math.min(2, this.realIndex + 1)) },
      }
      Object.assign(rail, { swiper })
      swiper.slideTo(1)
      const [prev, next] = section.querySelectorAll('button')
      prev.onclick = () => swiper.slidePrev()
      next.onclick = () => swiper.slideNext()
      if (index === 0) dots.forEach((dot, i) => { dot.onclick = () => swiper.slideTo(i) })
      rail.onpointerup = e => { if (e.pointerType === 'touch') swiper.slideNext() }
    })
  })
  const cs = analysis.carousels
  const { equivalent: views } = await compareGeometry(page, cs)
  cs.forEach((c, i) => { c.mobile = views[i] })
  for (const i of [0, 1]) {
    const { view } = await verifyInstance(page, cs, i, 'mobile')
    assert.equal(view.arrows?.functional, true)
    assert.equal(view.pagination?.clickable, i === 0)
    assert.equal(view.pagination?.represents, i === 0 ? 'slide' : null)
    assert.equal(view.autoplay, false)
    assert.equal(view.loop, false)
    assert.equal(view.swipe, true)
    assert.equal(view.drag, false)
    assert.deepEqual(await page.locator('.active').evaluateAll(nodes =>
      nodes.map(n => [...n.parentElement!.children].indexOf(n))), [1, 1])
  }
})
