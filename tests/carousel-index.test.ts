import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isCatalogue, type Project } from '../core/catalogue.ts'
import { carouselPresence, carouselVersion, currentCarouselAnalysis, isCarouselAnalysis } from '../core/carousel.ts'
import { carouselQueue } from '../scripts/carousel-index.ts'
import { extractCarouselAnalysis } from '../scripts/carousel-source.ts'

const url = 'https://example.org/demo/'
const empty = { version: carouselVersion, url, revision: 'rev', status: 'complete' as const, carousels: [], issues: [] }
const project: Project = {
  fullName: 'fixture/demo', repositoryUrl: 'https://github.com/fixture/demo', deployedUrl: url,
  lastIndexedRevision: 'rev', createdAt: null, indexingStatus: 'indexed', carouselAnalysis: empty,
}

test('only current complete evidence confirms absence, persistent uncertainty is not a retry', () => {
  const unknown: Project = { ...project, carouselAnalysis: {
    ...empty, status: 'partial', issues: ['Possible unsupported carousel markup'],
  } }
  assert.equal(carouselPresence(project), false)
  assert.equal(carouselPresence(unknown), null)
  assert.deepEqual(carouselQueue([project, unknown]), [])
  assert.deepEqual(carouselQueue([project, unknown], true), [project, unknown])
  assert.equal(isCatalogue({ schemaVersion: 1, projects: [{ ...project, carouselAnalysisPending: false }] }), false)
})

test('incremental carousel queue checks URL, revision, version, failure and pending independently', () => {
  const stale: Project[] = [
    { ...project, deployedUrl: url + 'changed' },
    { ...project, lastIndexedRevision: 'new' },
    { ...project, carouselAnalysis: { ...empty, version: 1 } },
    { ...project, carouselAnalysis: { ...empty, status: 'failed', issues: ['offline'] } },
    { ...project, carouselAnalysis: undefined },
  ]
  const pending = { ...project, carouselAnalysisPending: true as const }
  assert.equal(currentCarouselAnalysis(pending), empty)
  assert.equal(carouselPresence(pending), null)
  for (const p of stale) assert.equal(currentCarouselAnalysis(p), undefined)
  assert.deepEqual(carouselQueue([...stale, pending, project, { ...project, indexingStatus: 'failed' }]), [...stale, pending])
})

test('v2 requires both viewport records even when only one layout is visible', () => {
  const a = extractCarouselAnalysis({ url, revision: 'rev', scripts: ['new Swiper(".rail",{})'],
    html: '<div class="rail"><div class="swiper-wrapper"><div class="swiper-slide">A</div></div></div>' })
  assert.ok(isCarouselAnalysis(a))
  assert.ok(!isCarouselAnalysis({ ...a, version: carouselVersion }))
})
