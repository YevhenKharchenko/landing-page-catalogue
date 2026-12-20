import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import type { Project } from '../core/catalogue.ts'
import { rankSections } from '../core/section-match.ts'

const projects: Project[] = JSON.parse(readFileSync('public/data/catalogue.json', 'utf8')).projects
const sample = () => structuredClone(projects.find(p => p.fullName.endsWith('/digitalplain'))!)

test('ranking keeps repeated layouts separate and gives near geometry partial credit', () => {
  const p = sample()
  const rows = rankSections([p], { layout: 'card-grid' })
  assert.deepEqual(rows.map(r => r.sectionIndex), [1, 2, 3])
  const near = rankSections([p], { purpose: 'features', desktop: { width: 1360 } })[0]
  assert.equal(near.sectionIndex, 1)
  assert.ok(near.score > 90 && near.score < 100)
  assert.equal(near.coverage, 100)
  assert.deepEqual(near.differences, [{ field: 'desktop.width', expected: 1360, actual: 1376 }])
  assert.deepEqual(rankSections([p], { layout: 'card-grid' }, 1), rows.slice(0, 1))
})

test('links use section index across viewport ordering and exclude ambiguous evidence', () => {
  const p = sample()
  const mobile = p.containerAnalysis!.mobile.sections.reverse()
  const section = mobile.find(r => r.sectionIndex === 1)!
  const request = { purpose: 'features', desktop: { leftGutter: 32, rightGutter: 32 },
    mobile: { width: 339, height: section.height, carousel: {
      visibleSlides: 1, arrows: true, pagination: 'dots', autoplay: false,
    } } } as const
  assert.equal(rankSections([p], request)[0].score, 100)
  const tracks = p.carouselAnalysis!.carousels
  tracks.push({ ...tracks.find(c => c.sectionIndex === 1)!, id: 'second' })
  const ambiguous = rankSections([p], request).find(r => r.sectionIndex === 1)!
  assert.equal(ambiguous.unknown.length, 4)
  assert.equal(ambiguous.differences.length, 0)
  tracks.pop()
  section.sectionIndex = null
  const missing = rankSections([p], request).find(r => r.sectionIndex === 1)!
  assert.equal(missing.unknown.length, 6)
  assert.equal(missing.coverage, 33.3)
})

test('stale and pending observations cannot confirm criteria', () => {
  const p = sample()
  p.containerAnalysis!.revision = 'old'
  const query = { purpose: 'features', desktop: { width: 1376 } } as const
  const [row] = rankSections([p], query)
  assert.deepEqual(row.unknown, ['desktop.width'])
  assert.equal(row.score, 50)
  assert.equal(row.id, null)
  assert.deepEqual(rankSections([p], { desktop: { width: 1376 } }), [])
  assert.deepEqual(rankSections([{ ...p, analysisPending: true }], query), [])
  assert.deepEqual(rankSections([{ ...sample(), carouselAnalysisPending: true }],
    { mobile: { carousel: { arrows: true } } }), [])
})
