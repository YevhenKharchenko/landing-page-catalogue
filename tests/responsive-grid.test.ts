import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import type { Project } from '../core/catalogue.ts'
import { correctDesktopGrids, gridColumns } from '../core/responsive-grid.ts'
import { searchMetadata } from '../core/search.ts'
import { filterProjects } from '../core/browse.ts'
import { rankProjects } from '../core/match.ts'

const box = (x: number, y = 0) => ({ x, y, width: 100, height: 60 })

test('grid columns follow measured rows including centered final rows and shuffled slides', () => {
  const row = [box(0), box(120), box(240, .5)]
  assert.equal(gridColumns(row), 3)
  assert.equal(gridColumns([box(180, 80), ...row, box(60, 80)]), 3)
  assert.equal(gridColumns([box(0, 80), box(120), box(120, 80), box(0)]), 2)
})

test('unequal widths, overlapping, staggered, stacked and misaligned rows stay ambiguous', () => {
  for (const slides of [
    [box(0), { ...box(120), width: 150 }], [box(0), box(50)], [box(0), box(120, 20)],
    [box(0), box(0, 80)], [box(0), box(120), box(40, 80), box(160, 80)],
  ]) assert.equal(gridColumns(slides), null)
})

test('Digitalplain Features is a two-by-two desktop grid and retains its mobile carousel', () => {
  const projects: Project[] = JSON.parse(readFileSync('public/data/catalogue.json', 'utf8')).projects
  const p = projects.find(p => p.fullName.endsWith('/digitalplain'))!
  const i = p.analysis!.sections.indexOf('features')
  const layout = p.analysis!.sectionLayouts![i]
  const before = structuredClone(p.carouselAnalysis!)
  const feature = before.carousels.find(c => c.sectionIndex === i)!
  assert.equal(feature.desktop?.state, 'static')
  assert.equal(feature.mobile?.state, 'interactive')
  assert.equal(feature.slideCount, 4)
  assert.equal(layout.layout, 'card-grid')
  assert.equal(layout.columns, 2)
  const original = structuredClone(p)
  layout.layout = 'carousel'
  layout.columns = null
  const track = p.containerAnalysis!.desktop.staticTracks!.find(t => t.id === feature.id)!
  assert.equal(track.slides.length, 4)
  const mobile = p.containerAnalysis!.mobile.sections
  mobile.reverse()
  for (const invalid of [
    { containerAnalysisPending: true as const },
    { carouselAnalysis: { ...before, revision: 'other' } },
    { carouselAnalysis: { ...before, carousels: [...before.carousels, feature] } },
    { containerAnalysis: { ...p.containerAnalysis!, mobile: { ...p.containerAnalysis!.mobile, sections: [] } } },
  ]) {
    correctDesktopGrids({ ...p, ...invalid })
    assert.equal(layout.layout, 'carousel')
  }
  correctDesktopGrids(p)
  correctDesktopGrids(p)
  mobile.reverse()
  assert.deepEqual(p, original)
  assert.equal(searchMetadata([p], 'features grid 2 columns').length, 1)
  assert.equal(filterProjects([p], { sectionConstraints: [{ purposes: ['features'], gridColumns: [2] }] }).length, 1)
  const [match] = rankProjects([p], { schemaVersion: 1, sections: [{ purpose: 'features', layout: 'card-grid', columns: 2 }] })
  assert.equal(match.score, 100)
})
