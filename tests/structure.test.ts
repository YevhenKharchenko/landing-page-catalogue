import assert from 'node:assert/strict'
import { test } from 'node:test'
import { analysisVersion, type Analysis, type SectionLayout } from '../core/analysis.ts'
import { browse, filterProjects, type SectionConstraint } from '../core/browse.ts'
import type { Project } from '../core/catalogue.ts'
import { searchMetadata } from '../core/search.ts'

type Block = [Analysis['sections'][number], SectionLayout]
const grid: SectionLayout = { layout: 'card-grid', columns: 3, imagePlacement: 'above' }
const split: SectionLayout = { layout: 'split-text-image', columns: 2, imagePlacement: 'right' }
const unknown: SectionLayout = { layout: 'unknown', columns: null, imagePlacement: null }

function site(...blocks: Block[]): Project {
  const url = 'https://example.org/'
  return {
    fullName: 'fixture/site', repositoryUrl: 'https://github.com/fixture/site',
    deployedUrl: url, lastIndexedRevision: 'r1', indexingStatus: 'indexed', createdAt: null,
    analysis: {
      version: analysisVersion, url, revision: 'r1', sections: blocks.map(([purpose]) => purpose),
      sectionLayouts: blocks.map(([, row]) => row),
      sectionCount: blocks.filter(([purpose]) => purpose !== 'footer').length || null,
      heroLayout: 'unknown', heroVisualLayout: 'unknown', heroBackground: null, ctaCount: null,
      components: { carousel: null, accordion: null, 'sticky header': true, 'burger menu': null, cta: null },
      structure: null, technologies: [],
    },
  }
}

function matches(project: Project, ...sectionConstraints: SectionConstraint[]) {
  return filterProjects([project], { sectionConstraints }).length === 1
}

test('all selected attributes must match one section, including heroes but excluding footers', () => {
  const project = site(['hero', grid], ['features', split], ['footer', { ...grid, columns: 4 }])
  assert.ok(matches(project, { purposes: ['hero'], gridColumns: [3], imagePlacements: ['above'] }))
  assert.ok(!matches(project, { purposes: ['features'], gridColumns: [3] }))
  assert.ok(!matches(project, { layouts: ['card-grid'], imagePlacements: ['right'] }))
  assert.ok(!matches(project, { gridColumns: [4] }))
  assert.ok(!matches(project, { layouts: ['card-grid'] }, { layouts: ['card-grid'] }))
})

test('attribute selections are alternatives and grid columns never match non-grid geometry', () => {
  const project = site(['gallery', grid], ['about', split])
  assert.ok(matches(project, {
    layouts: ['carousel', 'card-grid'], purposes: ['hero', 'gallery'],
    gridColumns: [4, 3], imagePlacements: ['below', 'above'],
  }))
  assert.ok(!matches(project, { gridColumns: [2] }))
  assert.ok(!matches(project, { layouts: ['split-text-image'], gridColumns: [2] }))
  assert.deepEqual(searchMetadata([project], '2 columns'), [project])
  assert.ok(!matches(site(['about', { ...unknown, columns: 3, imagePlacement: 'both-sides' }]),
    { gridColumns: [3] }))
})

test('independent constraints use distinct sections in any order, even for identical requests', () => {
  const request = { gridColumns: [3] }
  const about: SectionConstraint = { purposes: ['about'] }
  const project = site(['about', grid], ['features', split])
  assert.ok(!matches(project, about, request))
  assert.ok(!matches(project, request, request))
  const two = site(['about', grid], ['features', grid])
  assert.ok(matches(two, request, request))
  assert.ok(matches(two, request, about))
  assert.ok(matches(two, about, request))
})

test('overlapping constraints can reassign a chain of earlier matches', () => {
  const constraints: SectionConstraint[] = [
    { purposes: ['features', 'about'] }, { purposes: ['about', 'gallery'] }, { purposes: ['features'] },
  ]
  const rows: Block[] = [['features', grid], ['about', split], ['gallery', grid]]
  assert.ok(matches(site(...rows), ...constraints))
  assert.ok(matches(site(...rows.reverse()), ...constraints))
  assert.ok(!matches(site(['features', grid], ['about', split], ['contact', grid]), ...constraints))
})

test('missing, null and unknown evidence cannot establish a known attribute', () => {
  const project = site(['unknown', { ...grid, columns: null }], ['about', unknown])
  assert.ok(matches(project, { layouts: ['card-grid'] }))
  assert.ok(!matches(project, { gridColumns: [3] }))
  assert.ok(!matches(project, { purposes: ['features'] }))
  assert.ok(!matches(project, { purposes: ['about'], layouts: ['card-grid'] }))
  assert.ok(!matches(project, { purposes: ['about'], imagePlacements: ['above'] }))
  assert.ok(!matches({ ...project, analysis: { ...project.analysis!, sectionLayouts: undefined } },
    { layouts: ['card-grid'] }))
})

test('stale or absent analysis fails explicit filters but empty selections are inert', () => {
  const project = site(['features', grid])
  for (const unavailable of [
    { ...project, analysis: undefined }, { ...project, lastIndexedRevision: 'r2' },
    { ...project, deployedUrl: 'https://example.org/new/' },
    { ...project, analysis: { ...project.analysis!, version: 1 } },
  ]) {
    assert.ok(matches(unavailable, {}, { layouts: [], gridColumns: [] }))
    assert.ok(!matches(unavailable, { gridColumns: [3] }))
    assert.equal(browse([unavailable], { maxSectionCount: 10 }).total, 0)
  }
})

test('inclusive project count bounds compose with section, name and component filters', () => {
  const project = site(['hero', split], ['features', grid], ['footer', unknown])
  assert.equal(browse([project], {
    query: 'site', component: ['sticky header'], minSectionCount: 2, maxSectionCount: 2,
    sectionConstraints: [{ gridColumns: [3] }],
  }).total, 1)
  assert.equal(browse([project], { minSectionCount: 3 }).total, 0)
  assert.equal(browse([project], { maxSectionCount: 1 }).total, 0)
  assert.equal(browse([project], { minSectionCount: 3, maxSectionCount: 2 }).total, 0)
  assert.equal(browse([site(['footer', unknown])], { minSectionCount: 0 }).total, 0)
  assert.equal(browse([project], { component: 'carousel', sectionConstraints: [{ gridColumns: [3] }] }).total, 0)
})
