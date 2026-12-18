import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { Project } from '../core/catalogue.ts'
import type { SectionLayout } from '../core/analysis.ts'
import { parseProfile } from '../core/profile.ts'
import { rankProjects } from '../core/match.ts'
import { searchMetadata } from '../core/search.ts'
import { filterProjects } from '../core/browse.ts'
import { headerVersion, type HeaderView } from '../core/header.ts'

const grid: SectionLayout = { layout: 'card-grid', columns: 3, imagePlacement: 'above' }
const split: SectionLayout = { layout: 'split-text-image', columns: 2, imagePlacement: 'right' }
const unknown: SectionLayout = { layout: 'unknown', columns: null, imagePlacement: null }

function candidate(name: string, ...rows: SectionLayout[]): Project {
  return {
    fullName: 'fixture/' + name, repositoryUrl: 'https://github.com/fixture/' + name,
    deployedUrl: 'https://example.org/', createdAt: null, lastIndexedRevision: 'a',
    indexingStatus: 'indexed', legalFormat: 'HTML',
    analysis: {
      version: 2, revision: 'a', url: 'https://example.org/', sectionCount: rows.length,
      sections: [...rows.map(() => 'features' as const), 'footer'], sectionLayouts: [...rows, unknown],
      heroLayout: 'split', heroVisualLayout: 'unknown', heroBackground: null, ctaCount: null,
      components: { carousel: true, accordion: null, 'sticky header': null, 'burger menu': null, cta: null },
      technologies: [], structure: null,
    },
  }
}

test('header criteria require current facts, preserve false and share four matching points', () => {
  const project = candidate('current')
  const view: HeaderView = {
    composition: 'single-row', logoPosition: 'left', navigation: 'collapsed', navigationAlignment: null,
    ctaPosition: 'none', background: 'solid', backdropBlur: false, floating: false,
    positioning: 'fixed', backgroundChanged: null, scrolledBackground: null,
  }
  project.headerAnalysis = { version: headerVersion, url: project.deployedUrl!, revision: 'a', desktop: view, mobile: view }
  const stale = { ...project, fullName: 'fixture/stale', lastIndexedRevision: 'old' }
  const missing = candidate('missing')
  const projects = [project, stale, missing]
  const profile = parseProfile({ schemaVersion: 1, legalFormat: 'HTML',
    desktopHeader: { logoPosition: 'left', cta: false, backdropBlur: false },
    mobileHeader: { navigation: 'collapsed' } })
  const { desktopHeader, mobileHeader } = profile
  assert.deepEqual(filterProjects(projects, { desktopHeader, mobileHeader }), [project])
  assert.deepEqual(filterProjects(projects, { mobileHeader: { backgroundChanged: false } }), [])
  assert.deepEqual(filterProjects(projects, { mobileHeader: { cta: false } }), [project])
  const [first, ...others] = rankProjects(projects, profile)
  assert.equal(first.score, 100)
  assert.equal(first.matches.filter(m => m.field.includes('Header.')).reduce((n, m) => n + m.weight, 0), 4)
  for (const row of others) {
    assert.equal(row.unknown.length, 4)
    assert.equal(row.coverage, 33.3)
    assert.equal(row.score, 56.7)
  }
  assert.throws(() => parseProfile({ schemaVersion: 1, desktopHeader: { positioning: 'fixed' } }))
  assert.throws(() => parseProfile({ schemaVersion: 1, desktopHeader: { navigation: 'unknown' } }))
})

test('Privacy scoring counts equivalent formats once and preserves unknown coverage', () => {
  const site = candidate('site')
  site.legalAnalysis = { version: 1, revision: 'a', url: site.deployedUrl!,
    privacy: { format: 'HTML', url: site.deployedUrl + 'privacy.html' }, terms: null, privacyNavigation: 'full' }
  const stale = { ...site, fullName: 'fixture/stale', legalAnalysis: { ...site.legalAnalysis, version: 2 } }
  const missing = candidate('missing')
  const projects = [site, stale, missing]
  const profile = parseProfile({ schemaVersion: 1, legalFormat: 'HTML', privacyFormat: 'HTML',
    privacyNavigation: 'return-only', heroLayout: 'split' })
  const results = rankProjects(projects, profile)
  const measured = results.find(r => r.fullName === site.fullName)!
  assert.equal(measured.score, 83.3)
  assert.deepEqual(measured.matches.map(e => e.field), ['heroLayout', 'privacyFormat'])
  assert.deepEqual(measured.differences.map(e => e.field), ['privacyNavigation'])
  for (const row of results.filter(r => r !== measured)) {
    assert.equal(row.coverage, 66.7)
    assert.equal(row.score, 78.3)
    assert.deepEqual(row.unknown.map(e => e.field), ['privacyFormat', 'privacyNavigation'])
  }
  assert.deepEqual(filterProjects(projects, { privacyNavigation: 'full' }), [site])
  assert.deepEqual(filterProjects(projects, { privacyFormat: 'Unknown', privacyNavigation: 'unknown' }), [missing, stale])
  assert.equal(filterProjects(projects, { legal: 'HTML' }).length, 3)
  assert.throws(() => parseProfile({ schemaVersion: 1, privacyFormat: 'Mixed' }))
  assert.throws(() => parseProfile({ schemaVersion: 1, privacyNavigation: 'unknown' }))
})

test('search binds grid, columns, placement and section label to one row', () => {
  const good = candidate('good', grid, split)
  const bad = candidate('bad', { ...grid, columns: 2 }, { ...split, columns: 3 })
  for (const query of ['card grid 3 columns', 'three-column card grids', 'features card-grid above 3 columns']) {
    assert.deepEqual(searchMetadata([bad, good], query), [good])
  }
  assert.deepEqual(searchMetadata([good], 'card grid right'), [])
  assert.deepEqual(searchMetadata([good], 'footer card grid'), [])
})

test('ordered alignment skips extra sections, cannot reuse rows or fill gaps with a footer', () => {
  const profile = parseProfile({ schemaVersion: 1, sections: [grid, split, grid], sourceProject: 'FIXTURE/source' })
  const results = rankProjects([
    candidate('source', grid, split, grid), candidate('short', grid, split),
    candidate('reordered', split, grid, grid), candidate('best', grid, unknown, split, grid),
  ], profile)
  assert.equal(results.length, 3)
  assert.equal(results[0].fullName, 'fixture/best')
  assert.equal(results[0].score, 100)
  assert.ok(results.slice(1).every(r => r.score < 100))
  assert.ok(results.find(r => r.fullName.endsWith('/short'))!.differences.some(e => e.actual === 'unaligned'))
  assert.deepEqual([...new Set(results[0].matches.map(e => e.candidateSection))], [0, 2, 3])
})

test('unknowns are separate from conflicts and stale analysis cannot confirm a match', () => {
  const stale = { ...candidate('stale', grid), lastIndexedRevision: 'b' }
  const profile = parseProfile({ schemaVersion: 1, sections: [grid], components: ['carousel', 'accordion'],
    heroLayout: 'split', legalFormat: 'PDF' })
  const results = rankProjects([candidate('wrong', split), candidate('partial', unknown), stale,
    candidate('best', grid)], profile)
  assert.deepEqual(results.map(r => r.fullName), ['fixture/best', 'fixture/partial', 'fixture/wrong', 'fixture/stale'])
  assert.deepEqual(results[1].differences.map(e => e.field), ['legalFormat'])
  assert.equal(results[1].unknown.length, 4)
  assert.equal(results[3].matches.length, 0)
  assert.equal(results[0].matches.length, 5)
})

test('top ten ties are stable and profiles require valid, actionable evidence', () => {
  const projects = Array.from({ length: 12 }, (_, i) => candidate(String(i + 10), grid))
  const profile = parseProfile({ schemaVersion: 1, sections: [{ layout: 'unknown', columns: 3 }] })
  assert.deepEqual(rankProjects(projects.reverse(), profile).map(r => r.fullName),
    projects.slice().reverse().slice(0, 10).map(p => p.fullName))
  for (const invalid of [{ schemaVersion: 2 }, { sections: [null] }, { sections: [{ columns: 0 }] },
    { components: ['slider'] }, { sections: [{ layout: 'cards' }] }, { legalFormat: 'pdf' }, { typo: true }]) {
    assert.throws(() => parseProfile({ schemaVersion: 1, heroLayout: 'split', ...invalid }))
  }
  assert.throws(() => parseProfile({ schemaVersion: 1, sections: [unknown] }))
})

test('menu profiles distinguish matches, conflicts and absent metadata', () => {
  const good = candidate('good')
  const other = candidate('other')
  good.analysis!.mobileMenu = { type: 'drawer', direction: 'left', overlay: true }
  other.analysis!.mobileMenu = { type: 'dropdown', direction: null, overlay: false }
  const profile = parseProfile({ schemaVersion: 1, mobileMenuType: 'drawer', heroLayout: 'split' })
  const results = rankProjects([other, candidate('legacy'), good], profile)
  assert.equal(results[0].score, 100)
  assert.equal(results[1].unknown[0].field, 'mobileMenuType')
  assert.equal(results[2].differences[0].actual, 'dropdown')
  assert.throws(() => parseProfile({ schemaVersion: 1, mobileMenuType: 'sideways' }))
})

test('negative menu facts are explicit and distinct from missing measurements', () => {
  const p = candidate('measured')
  p.analysis!.mobileMenu = { type: 'partial-drawer', direction: 'right', overlay: false, backdrop: false, headerVisible: false }
  const profile = parseProfile({ schemaVersion: 1, mobileMenuHeaderVisible: false, mobileMenuBackdrop: false })
  const results = rankProjects([candidate('legacy'), p], profile)
  assert.equal(results.length, 1)
  assert.equal(results[0].score, 100)
  assert.equal(results[0].matches.length, 2)
  assert.throws(() => parseProfile({ schemaVersion: 1, mobileMenuBackdrop: 'false' }))
  assert.throws(() => parseProfile({ schemaVersion: 1, mobileMenuDirection: 'diagonal' }))
})

test('not applicable conflicts with absence and unknown remains unscored', () => {
  const full = candidate('full')
  full.analysis!.mobileMenu = { type: 'fullscreen', direction: null, overlay: null, backdropStatus: 'not-applicable' }
  const absent = candidate('absent')
  absent.analysis!.mobileMenu = { type: 'drawer', direction: 'left', overlay: false }
  for (const mobileMenuBackdrop of ['absent', false, 'not-applicable']) {
    const results = rankProjects([full, absent, candidate('missing')], parseProfile({ schemaVersion: 1, mobileMenuBackdrop }))
    assert.equal(results.length, 2)
    assert.equal(results[0].fullName, mobileMenuBackdrop === 'not-applicable' ? full.fullName : absent.fullName)
    assert.equal(results[1].score, 0)
  }
})
