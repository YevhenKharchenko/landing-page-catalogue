import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { Project } from '../core/catalogue.ts'
import { analysisVersion } from '../core/analysis.ts'
import { compareComponent, implementationRanking, visualRanking, type Snapshot } from '../scripts/similarity.ts'

const part = (path: string, raw: string) => ({ path, raw, normalized: raw })
const missing = { state: 'absent', files: [] }
function snapshot(fullName: string): Snapshot {
  const header = { state: 'present', files: [part('header.js', 'a'), part('header.html', 'b')] }
  return { fullName, revision: 'v', implementation: {
    header, menu: missing, footer: missing, faq: missing, privacy: missing,
    carousels: { state: 'absent', instances: [] },
  } }
}

test('one matching file cannot establish compatibility, unrequested components are ignored', () => {
  const a = snapshot('source')
  const b = snapshot('candidate')
  b.implementation!.header.files[1].normalized = 'c'
  b.implementation!.header.files[1].raw = 'd'
  b.implementation!.faq = b.implementation!.header
  const [match] = implementationRanking([a, b], a)
  assert.equal(match.fullName, 'candidate')
  assert.equal(match.score, 50)
  assert.equal(match.components.find(c => c.role === 'faq')?.score, null)
})

test('partial evidence, known absence and failure have distinct coverage', () => {
  const target = snapshot('source').implementation!.header
  const partial = { state: 'partial', files: target.files.slice(0, 1) }
  assert.deepEqual(compareComponent(target, partial).map(x => x.similarity), [1, 1, null, null])
  assert.ok(compareComponent(target, missing).every(x => x.similarity === 0))
  for (const state of ['failed', 'unknown']) {
    assert.ok(compareComponent(target, { state, files: [] }).every(x => x.similarity === null))
  }
})

test('link roles and styling distinguish matching normalized trees', () => {
  const footer = (links: string[], rules: string[]) => ({ state: 'present', files: [
    { ...part('footer.html', 'x'), links }, { path: 'footer.scss', raw: rules.join(), rules },
  ] })
  const signals = compareComponent(footer(['privacy'], ['row']), footer(['privacy', 'terms'], ['column']))
  assert.equal(signals.find(s => s.field.endsWith('link roles'))?.similarity, 0)
  assert.equal(signals.find(s => s.field.endsWith('rules'))?.similarity, 0)
})

test('one carousel cannot satisfy two source instances', () => {
  const a = snapshot('source')
  const b = snapshot('candidate')
  const rail = { ...a.implementation!.header, path: 'gallery', index: 0, declared: { speed: 500 } }
  a.implementation!.carousels = { state: 'present', instances: [rail, { ...rail, index: 1 }] }
  b.implementation!.carousels = { state: 'present', instances: [rail] }
  const [match] = implementationRanking([b], a)
  assert.equal(match.components.find(c => c.role === 'carousels')?.score, 50)
})

test('design ranking ignores omitted requirements and allows cross-menu results', () => {
  function project(name: string, type: string) {
    return { fullName: 'owner/' + name, lastIndexedRevision: 'v', deployedUrl: 'url',
      analysis: { version: analysisVersion, revision: 'v', url: 'url', sections: [],
        mobileMenu: { type }, heroLayout: 'split', components: {} } } as unknown as Project
  }
  const rows = [project('z', 'dropdown'), project('a', 'fullscreen')]
  const profile = { schemaVersion: 1, heroLayout: 'split' } as const
  assert.deepEqual(visualRanking(rows, profile).map(r => r.score), [100, 100])
  const ranked = visualRanking(rows, { ...profile, mobileMenuType: 'dropdown' })
  assert.equal(ranked[0].fullName, 'owner/z')
  assert.ok(ranked[1].score! > 0 && ranked[1].score! < 50)
  assert.deepEqual(ranked, visualRanking(rows.reverse(), { ...profile, mobileMenuType: 'dropdown' }))
})
