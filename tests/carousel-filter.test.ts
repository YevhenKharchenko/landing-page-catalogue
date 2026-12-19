import { test } from 'node:test'
import assert from 'node:assert/strict'
import { filterProjects } from '../core/browse.ts'
import { carouselVersion, type Carousel } from '../core/carousel.ts'
import type { Project } from '../core/catalogue.ts'
import { rankProjects } from '../core/match.ts'
import { parseProfile } from '../core/profile.ts'

const url = 'https://example.org/'
const view: NonNullable<Carousel['desktop']> = {
  state: 'interactive', visibleSlides: 1, partialSlides: 'both', centered: true,
  arrows: null, loop: false, autoplay: null, swipe: true, drag: true,
  pagination: { type: 'dots', position: 'below', alignment: 'center', indicatorCount: 4,
    activeStyle: ['color','scale'], clickable: true, represents: 'slide', windowed: false },
}
const gallery: Carousel = {
  id: 'a', selector: '.gallery', sectionIndex: 1, library: 'swiper', role: 'gallery',
  content: 'images', slideCount: 4, declared: { base: {}, breakpoints: {}, breakpointsBase: null },
  candidates: { arrows: [], pagination: [], indicatorCount: null, surroundsInMarkup: null },
  desktop: view, mobile: view,
}
const reviews: Carousel = { ...gallery, id: 'b', role: null, desktop: { ...view, centered: false },
  mobile: { ...view, pagination: { ...view.pagination!, type: 'bars' } } }
function project(...carousels: Carousel[]): Project {
  return { fullName: 'test/site' + carousels.length, repositoryUrl: url, deployedUrl: url,
    createdAt: null, lastIndexedRevision: 'a', indexingStatus: 'indexed',
    carouselAnalysis: { version: carouselVersion, revision: 'a', url, status: 'complete', issues: [], carousels } }
}
const pair = project(gallery, reviews)

test('carousel requirements bind both widths and reassign broad requests to distinct instances', () => {
  const filters = { carousels: [{ desktop: { centered: false }, mobile: { pagination: 'dots' as const } }] }
  assert.deepEqual(filterProjects([pair], filters), [])
  const specific = { role: 'gallery', mobile: { pagination: 'dots' as const, activeStyle: 'scale' as const } }
  assert.deepEqual(filterProjects([pair], { carousels: [specific, specific] }), [])
  assert.deepEqual(filterProjects([pair], { carouselCount: 2, carousels: [{ content: 'images' }, specific] }), [pair])
  assert.deepEqual(filterProjects([pair], { carousels: [{ mobile: { autoplay: false } }] }), [])
})

test('absence requires complete current evidence and partial records still support positive facts', () => {
  const empty = project()
  const partial = project(gallery)
  partial.carouselAnalysis!.status = 'partial'
  partial.carouselAnalysis!.issues = ['unresolved']
  const pending = { ...pair, carouselAnalysisPending: true as const }
  const stale = { ...pair, lastIndexedRevision: 'new' }
  const all = [empty, partial, pending, stale, project()]
  all[4].carouselAnalysis = undefined
  assert.deepEqual(filterProjects(all, { carouselCount: 0 }), [empty])
  assert.deepEqual(filterProjects(all, { carouselCount: 1 }), [])
  assert.deepEqual(filterProjects(all, { carousels: [{ role: 'gallery' }] }), [partial])
})

test('design scoring bounds correlated preferences and keeps unavailable facts separate', () => {
  const req = { role: 'gallery', mobile: { centered: true, swipe: true, drag: true } }
  const profile = parseProfile({ schemaVersion: 1, carouselCount: 2, carousels: [req, { mobile: { pagination: 'bars' } }] })
  const [best, second] = rankProjects([project(gallery), pair], profile)
  assert.equal(best.score, 100)
  assert.ok(second.score < best.score)
  assert.ok(best.matches.reduce((sum, item) => sum + item.weight, 0) <= 4)
  assert.deepEqual(rankProjects([pair], { schemaVersion: 1, carousels: [{ mobile: { autoplay: false } }] }), [])
  for (const invalid of [{}, { mobile: {} }, { mobile: { loop: 'false' } }, { unknown: true }])
    assert.throws(() => parseProfile({ schemaVersion: 1, carousels: [invalid] }))
})
