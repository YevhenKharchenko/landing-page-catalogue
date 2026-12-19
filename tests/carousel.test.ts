import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { carouselSourceVersion, currentCarouselAnalysis, isCarouselAnalysis } from '../core/carousel.ts'
import { isCatalogue, type Project } from '../core/catalogue.ts'
import { extractCarouselAnalysis } from '../scripts/carousel-source.ts'
import { inspectCarouselSource } from '../scripts/carousels.ts'

const html = readFileSync('tests/fixtures/carousels.html', 'utf8')
const url = 'https://example.org/landing/'
const project: Project = {
  fullName: 'fixture/landing', repositoryUrl: 'https://github.com/fixture/landing',
  deployedUrl: url, lastIndexedRevision: 'rev', createdAt: null, indexingStatus: 'indexed',
}
const script = `
  import { S as x } from "./assets/vendor-hash.js"
  document.addEventListener("DOMContentLoaded", () => new x(".rail", {
    slidesPerView: "auto", centeredSlides: !0, loop: !1, allowTouchMove: true,
    autoplay: { delay: 2500, disableOnInteraction: !1 },
    breakpoints: { 768: { slidesPerView: 1.5 }, "1440": {
      slidesPerView: 3, slidesPerGroup: 2, centeredSlides: false, allowTouchMove: !1
    }}
  }))
`
const extract = (scripts = [script], markup = html) =>
  extractCarouselAnalysis({ url, revision: 'rev', html: markup, scripts })
const track = '<div id="cards"><div class="swiper-wrapper"><div class="swiper-slide">A</div>' +
  '<div class="swiper-slide">B</div></div></div>'

test('one selector retains separate identities across visibility changes and isolates controls', () => {
  const result = extract()
  assert.equal(result.status, 'complete')
  assert.deepEqual(result, extract())
  const [a, b] = result.carousels
  assert.notEqual(a.id, b.id)
  assert.deepEqual(extract([script], html.replace('hidden', '')).carousels, result.carousels)
  assert.deepEqual(result.carousels.map(c => [c.sectionIndex, c.role, c.slideCount, c.content]),
    [[0, 'gallery', 2, 'images'], [1, 'testimonials', 2, 'mixed']])
  assert.equal(a.candidates.arrows.length, 2)
  assert.equal(a.candidates.indicatorCount, 2)
  assert.equal(a.candidates.surroundsInMarkup, true)
  assert.deepEqual(b.candidates, { arrows: [], pagination: [], indicatorCount: null, surroundsInMarkup: null })
})

test('minified literals and sparse overrides remain declarations, never measured behavior', () => {
  const a = extract().carousels[0]
  assert.deepEqual(a.declared.base, {
    slidesPerView: 'auto', centeredSlides: true, loop: false, allowTouchMove: true,
    autoplay: { delay: 2500, disableOnInteraction: false },
  })
  assert.deepEqual(a.declared.breakpoints, {
    768: { slidesPerView: 1.5 },
    1440: { slidesPerView: 3, slidesPerGroup: 2, centeredSlides: false, allowTouchMove: false },
  })
  assert.equal(a.mobile, null)
  assert.equal(a.desktop, null)
})

test('custom controls are scoped to matched markup and dynamic indicators stay unknown', () => {
  const result = extract([`import Slider from 'swiper'
    new Slider('#cards', {navigation:{prevEl:'#back', nextEl:'#gone'},
      pagination:{el:'.markers',clickable:true, type:'bullets'}})
    document.querySelectorAll('.missing-dot')`],
    '<section>' + track + '<button id="back"></button><div class="markers"></div></section>' +
    '<section><button id="gone"></button></section>')
  assert.equal(result.status, 'partial')
  const c = result.carousels[0]
  assert.equal(c.content, 'text')
  assert.equal(c.candidates.arrows.length, 1)
  assert.equal(c.candidates.pagination.length, 1)
  assert.equal(c.candidates.indicatorCount, null)
  assert.deepEqual(c.declared.base.pagination, { el: '.markers', clickable: true, type: 'bullets' })
  assert.match(result.issues.join(' '), /#gone/)
  assert.match(result.issues.join(' '), /missing-dot/)
})

test('foreign constructors, unmatched selectors, duplicate calls and unrelated markup cannot confirm Swiper', () => {
  for (const source of [
    'new Other("#cards",{slidesPerView:1})',
    'import Swiper from "other"; new Swiper("#cards",{})',
    'new Swiper(".missing",{})',
    'new Swiper("#cards",{});new Swiper("#cards",{})',
    'new Swiper(target,{})',
    '// new Swiper("#cards",{})',
    'invalid (',
  ]) {
    const a = extract([source], track)
    assert.equal(a.status, 'partial')
    assert.deepEqual(a.carousels, [])
  }
  for (const other of ['<div class="splide"></div>', '<div aria-roledescription="carousel"></div>',
    '<div class="slick-initialized"></div>']) {
    const a = extract([], other)
    assert.equal(a.status, 'partial')
    assert.equal(a.carousels.length, 0)
  }
  assert.equal(extract(['new Swiper("#cards",{})'], '<div id="cards"></div>').carousels.length, 0)
  assert.equal(extract([], '<main></main>').status, 'complete')
})

test('unknown options and failed scripts preserve independent evidence without executing JavaScript', () => {
  const a = extract(['throw Error(); new Swiper("#cards",{loop:true,...opts, slidesPerView: getWidth(), grabCursor:!0})',
    'invalid (', 'new Swiper(".gone",{})'], track)
  assert.equal(a.status, 'partial')
  assert.deepEqual(a.carousels[0].declared.base, { slidesPerView: null, grabCursor: true })
  assert.ok(isCarouselAnalysis(a))
})

test('independent schema validates identity, declarations, runtime fields, freshness and legacy projects', () => {
  const a = extract()
  const c = a.carousels[0]
  const catalogue = (fields: object) => ({ schemaVersion: 1, projects: [{ ...project, ...fields }] })
  assert.ok(isCatalogue(catalogue({})))
  assert.ok(isCatalogue(catalogue({ carouselAnalysis: a })))
  assert.equal(currentCarouselAnalysis({ ...project, carouselAnalysis: a }, carouselSourceVersion), a)
  assert.equal(currentCarouselAnalysis({ ...project, carouselAnalysis: a, lastIndexedRevision: 'next' }, carouselSourceVersion), undefined)
  assert.equal(currentCarouselAnalysis({ ...project, carouselAnalysis: a, deployedUrl: null }, carouselSourceVersion), undefined)
  const mobile = {
    state: 'interactive', visibleSlides: 1, partialSlides: 'both', centered: true,
    arrows: { present: true, position: 'below', arrangement: 'grouped-center', surroundPagination: true },
    pagination: { type: 'dots', position: 'below', alignment: 'center', indicatorCount: 2,
      activeStyle: ['scale'], clickable: true, represents: 'slide', windowed: false },
    loop: false, autoplay: null, swipe: true, drag: null,
  }
  assert.ok(isCarouselAnalysis({ ...a, carousels: [{ ...c, mobile }] }))
  for (const change of [
    { version: 0 }, { revision: '' }, { url: 'javascript:void(0)' }, { carousels: [c, c] },
    { carousels: [{ ...c, slideCount: -1 }] },
    { carousels: [{ ...c, declared: { ...c.declared, base: { slidesPerView: 0 } } }] },
    { carousels: [{ ...c, mobile: { ...mobile, pagination: { ...mobile.pagination, alignment: 'middle' } } }] },
    { carousels: [{ ...c, mobile: { ...mobile, arrows: { ...mobile.arrows, surroundPagination: 1 } } }] },
  ]) assert.ok(!isCatalogue(catalogue({ carouselAnalysis: { ...a, ...change } })))
})

test('named inspection reads local entry scripts and inline code, reports failures and never mutates the project', async () => {
  const original = structuredClone(project)
  const requests: string[] = []
  const a = await inspectCarouselSource(project, async target => {
    requests.push(target.href)
    if (target.href === url) return track + '<script>new Swiper("#cards",{})</script>' +
      '<script src="app.js"></script><script src="https://other.example/script.js"></script>'
    throw Error()
  })
  assert.deepEqual(requests, [url, url + 'app.js'])
  assert.equal(a.status, 'partial')
  assert.equal(a.carousels.length, 1)
  const failed = await inspectCarouselSource(project, async () => { throw Error() })
  assert.equal(failed.status, 'failed')
  assert.ok(isCarouselAnalysis(failed))
  assert.deepEqual(project, original)
})
