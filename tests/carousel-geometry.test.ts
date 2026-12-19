import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { extractCarouselAnalysis } from '../scripts/carousel-source.ts'
import { measureCarouselViews } from '../scripts/carousel-view.ts'
import { pilotProjects } from '../scripts/carousel-geometry.ts'
import type { Project } from '../core/catalogue.ts'

const url = 'https://example.org/demo/'
const project: Project = {
  fullName: 'fixture/demo', repositoryUrl: 'https://github.com/fixture/demo',
  deployedUrl: url, lastIndexedRevision: 'rev', indexingStatus: 'indexed', createdAt: null,
}

const rail = '<div class="rail"><div class="swiper-wrapper">' +
  '<div class="swiper-slide">Item</div>'.repeat(3) + '</div></div>'
const arrows = '<button class="arrow-btn"></button>'
const pager = '<div class="dots"><i class="active"></i><i></i><i></i></div>'
const markup = `<style>
  body{margin:0}
  section{width:300px;margin:auto;overflow:hidden}
  .rail{width:200px;margin:auto}
  .swiper-wrapper{display:flex;width:600px}
  .swiper-slide{flex:none;width:200px;height:70px}
  .controls,.dots{display:flex;justify-content:center;align-items:center;gap:6px}
  button{width:24px;height:24px}
  i{width:8px;height:8px;background:black}
  i.active{background:red;transform:scale(1.5)}
  .bars i{width:32px}
  .bars i.active{transform:none;width:52px}
  .bars .dots{justify-content:start}
  .grid .swiper-wrapper{flex-wrap:wrap;width:200px}
  .grid .swiper-slide{width:100px}
  @media(min-width:700px){.small{display:none}}
  @media(max-width:699px){.large{display:none}}
  </style>
  <section class="small">${rail}<div class="controls">${arrows + pager + arrows}</div></section>
  <section class="large grid">${rail}</section>
  <section class="bars">${pager + rail}</section>
  <section class="loop">${rail}</section>`

const source = extractCarouselAnalysis({ html: markup, url, revision: 'rev',
  scripts: ['new Swiper(".rail", {slidesPerView:1})'] })

test('geometry pilot rejects stale or repeated inputs and keeps source records independent', () => {
  const entry = { fullName: project.fullName, carouselAnalysis: source }
  assert.throws(() => pilotProjects([], [project]))
  assert.throws(() => pilotProjects([entry, entry], [project]))
  assert.throws(() => pilotProjects([entry], [{ ...project, deployedUrl: url + 'next' }]))
  assert.throws(() => pilotProjects([entry], [{ ...project, lastIndexedRevision: 'next' }]))
  assert.notEqual(pilotProjects([entry], [project])[0].carouselAnalysis, source)
})

test('responsive identities, clipped interior neighbors, loop clones and visible custom controls', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  await page.setContent(markup)
  await page.evaluate(() => {
    for (const root of document.querySelectorAll('.rail')) {
      const track = root.firstElementChild as HTMLElement
      const loop = !!root.closest('.loop')
      const slides = [...track.children]
      slides[0].classList.add('swiper-slide-active')
      if (loop) {
        slides.forEach((s, i) => {
          s.setAttribute('data-swiper-slide-index', String(i))
          s.setAttribute('style', 'width:60px')
        })
        const clone = slides[0].cloneNode(true) as HTMLElement
        clone.className = 'swiper-slide swiper-slide-duplicate'
        track.append(clone)
      }
      Object.assign(root, { swiper: {
        initialized: true, enabled: true, params: { loop }, allowTouchMove: true,
        snapGrid: [0, 200, 400], activeIndex: 0,
        slideTo(i: number) {
          if (loop) throw Error('Loop track must not be moved')
          track.style.transform = 'translateX(' + (-200 * i) + 'px)'
          slides.forEach((s, j) => s.classList.toggle('swiper-slide-active', i === j))
        },
      } })
    }
  })
  const measure = () => measureCarouselViews(page, source.carousels)
  const [small, large, bars, loop] = await measure()
  assert.equal(small?.state, 'interactive')
  assert.equal(small?.visibleSlides, 1)
  assert.equal(small?.partialSlides, 'both')
  assert.equal(small?.centered, true)
  assert.equal(await page.locator('.small .swiper-slide').first().evaluate(e => e.classList.contains('swiper-slide-active')), true)
  assert.deepEqual(small?.arrows, { present: true, position: 'below', arrangement: 'grouped-center', surroundPagination: true })
  assert.deepEqual(small?.pagination, { type: 'dots', position: 'below', alignment: 'center',
    indicatorCount: 3, activeStyle: ['color', 'scale'], clickable: null, represents: null, windowed: null })
  assert.equal(large?.state, 'hidden')
  assert.equal(large?.visibleSlides, null)
  assert.equal(bars?.pagination?.type, 'bars')
  assert.equal(bars?.pagination?.position, 'above')
  assert.equal(bars?.pagination?.alignment, 'left')
  assert.deepEqual(bars?.pagination?.activeStyle, ['color', 'size'])
  assert.equal(bars?.arrows?.present, false)
  assert.equal(loop?.visibleSlides, 3)
  assert.equal(loop?.loop, null)
  assert.equal(loop?.swipe, null)
  assert.equal(loop?.drag, null)
  assert.equal(loop?.autoplay, null)

  await page.setViewportSize({ width: 1440, height: 900 })
  const [hidden, grid] = await measure()
  assert.equal(hidden?.state, 'hidden')
  assert.equal(grid?.state, 'static')
  assert.equal(grid?.visibleSlides, 3)
  assert.equal(grid?.centered, null)
  assert.equal(grid?.pagination?.type, 'none')
  await page.addStyleTag({ content: '.bars .rail{overflow:hidden}.bars .dots{width:128px}' })
  await page.locator('.large .rail').evaluate(el => el.classList.remove('rail'))
  const changed = await measure()
  assert.equal(changed[1], null)
  assert.equal(changed[2]?.partialSlides, 'none')
  assert.equal(changed[2]?.pagination?.alignment, 'left')
  await page.locator('.large .grid, .large .swiper-wrapper').first().evaluate(track => {
    const rail = track.parentElement!
    rail.classList.add('rail')
    Reflect.deleteProperty(rail, 'swiper')
  })
  assert.equal((await measure())[1]?.state, 'static')
  await page.addStyleTag({ content: '.bars .dots {justify-content:space-between;width:100%}.small{display:block}.small button:first-child{opacity:0}' })
  const final = await measure()
  assert.equal(final[0]?.arrows?.present, true)
  assert.equal(final[0]?.arrows?.arrangement, null)
  assert.equal(final[0]?.arrows?.surroundPagination, null)
  assert.equal(final[2]?.pagination?.alignment, 'distributed')
})
