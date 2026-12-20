import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import type { Project } from '../core/catalogue.ts'
import { currentSectionSources } from '../scripts/section-source-index.ts'

const projects: Project[] = JSON.parse(readFileSync('public/data/catalogue.json', 'utf8')).projects
const p = projects.find(p => p.fullName.endsWith('/digitalplain'))!
const section = {
  sectionIndex: 1, purpose: 'features', id: 'features', state: 'confirmed',
  html: [{ path: 'src/partials/features.html', line: 1, endLine: 85 }],
  styles: [{ path: 'src/scss/components/features.scss', selector: '.features-section' }],
  scripts: [{ path: 'src/js/features.js', selectors: [], carouselIds: [], accordionClick: false }],
  assets: ['a', 'b', 'c', 'd'].map(name => 'src/img/' + name + '.png'),
}
const record = { fullName: p.fullName, revision: p.lastIndexedRevision, url: p.deployedUrl,
  issues: [], sections: [section] }
const data = { schemaVersion: 1, failed: [], projects: [record] }

test('source confidence and file summaries omit selectors and ambiguous candidates', () => {
  const resolve = (s: unknown) => currentSectionSources({ ...data, projects: [{ ...record, sections: [s] }] },
    [p]).get(p.fullName)?.get(1)
  assert.deepEqual(resolve(section), { state: 'confirmed', html: section.html,
    styles: [section.styles[0].path], scripts: [section.scripts[0].path],
    assets: section.assets.slice(0, 3), assetCount: 4 })
  const empty = { ...section, html: [], styles: [], scripts: [], assets: [] }
  assert.deepEqual(resolve({ ...empty, state: 'ambiguous', candidates: section.html }), { state: 'ambiguous' })
  assert.deepEqual(resolve({ ...empty, state: 'unknown' }), { state: 'unknown' })
})

test('reject stale identity, incompatible versions, duplicates, invalid lines and unsafe file references', () => {
  for (const invalid of [null, { ...data, schemaVersion: 2 }, { ...data, projects: [record, record] },
    { ...data, failed: [p.fullName] }]) assert.equal(currentSectionSources(invalid, [p]).size, 0)
  for (const patch of [{ url: 'https://example.org/' }, { revision: 'old' }, { sections: [section, section] }]) {
    assert.equal(currentSectionSources({ ...data, projects: [{ ...record, ...patch }] }, [p]).size, 0)
  }
  for (const patch of [{ id: 'wrong' }, { purpose: 'hero' }, { sectionIndex: 900 }, { state: 'unsupported' },
    { html: [{ ...section.html[0], endLine: 0 }] }, { html: [] },
    ...['src/../secret', 'C:/local.js', '/absolute', 'src/a\\b', 'src/%2e%2e/file'].map(path => ({ assets: [path] }))]) {
    const project = { ...record, sections: [{ ...section, ...patch }] }
    assert.equal(currentSectionSources({ ...data, projects: [project] }, [p]).size, 0)
  }
})
