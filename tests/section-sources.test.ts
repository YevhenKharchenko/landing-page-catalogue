import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import type { Project } from '../core/catalogue.ts'
import type { Region } from '../core/container.ts'
import { mapSections } from '../scripts/section-sources.ts'

function project(ids: (string | null)[]): Project {
  const revision = 'abc', url = 'https://fixture.github.io/site/'
  const sections: Region[] = ids.map((id, sectionIndex) => ({
    id, sectionIndex, kind: 'unknown', height: 100, content: null,
    paths: [[{ element: 'section.' + (id ?? 'fallback'), fullWidth: true, background: false,
      borderWidth: 500, content: null, computedPadding: null }]],
  }))
  const view = { header: null, footer: null, viewport: { width: 500, height: 500 }, sections }
  return {
    fullName: 'fixture/site', repositoryUrl: 'https://github.com/fixture/site', deployedUrl: url,
    createdAt: null, indexingStatus: 'indexed', lastIndexedRevision: revision,
    analysis: { version: 2, revision, url, sections: ids.map(() => 'unknown'), sectionCount: ids.length,
      heroLayout: 'unknown', components: { carousel: null, accordion: null, cta: null,
        'burger menu': null, 'sticky header': null }, structure: null, technologies: [] },
    containerAnalysis: { version: 1, revision, url, desktop: view, mobile: view },
  }
}

function files(entries: Record<string, string>) {
  return new Map(Object.entries(entries).map(([path, data]) => ['src/' + path, Buffer.from(data)]))
}

test('Swiper initializer needs a unique current instance, matching section and selector', () => {
  const data: Project[] = JSON.parse(readFileSync('public/data/catalogue.json', 'utf8')).projects
  const p = data.find(p => p.fullName.endsWith('/digitalplain'))!
  const i = p.analysis!.sections.indexOf('features')
  const c = p.carouselAnalysis!.carousels.find(c => c.sectionIndex === i)!
  const input = files({
    'index.html': '<section id="features" class="features-section"><div class="features-swiper-container"></div></section>'
      + '<script src="./unrelated-name.js"></script>',
    'unrelated-name.js': "new Swiper('.features-swiper-container', { slidesPerView: 1 })",
  })
  const section = () => mapSections(p, input).sections[i]
  assert.deepEqual(section().scripts[0].carouselIds, [c.id])
  p.carouselAnalysis!.carousels.push({ ...c, id: 'duplicate' })
  assert.deepEqual(section().scripts, [])
  p.carouselAnalysis!.carousels.pop()
  p.carouselAnalysisPending = true
  assert.deepEqual(section().scripts, [])
})

test('one imported partial can own repeated purposes with independent lines, scripts and assets', () => {
  const input = files({
    'index.html': '<link rel="stylesheet" href="./site.scss"><load ="parts/group.html" /><script src="./main.js"></script>',
    'parts/group.html': '<section id="a" class="a shared"><img src="./icons/a.png"></section>\n'
      + '<section id="b" class="b shared"><button class="open active">Read</button></section>',
    'unused.html': '<section id="a"></section>',
    'site.scss': '@import "./theme"; .navigation { &.active { color:red } }',
    '_theme.scss': '.shared {display:flex} .b { background:url(./icons/b.png) }',
    'main.js': "import './click.js'",
    'click.js': "document.querySelector('.open').addEventListener('click', () => {})",
    'unused.js': "document.querySelector('.open')",
    'icons/a.png': '', 'icons/b.png': '',
  })
  const p = project(['b', 'a'])
  const [b, a] = mapSections(p, input).sections
  assert.equal(b.state, 'confirmed')
  assert.deepEqual(b.html, [{ path: 'src/parts/group.html', line: 2, endLine: 2 }])
  assert.equal(a.html[0].line, 1)
  assert.deepEqual(a.assets, ['src/icons/a.png'])
  assert.deepEqual(b.assets, ['src/icons/b.png'])
  assert.deepEqual(b.styles, [{ path: 'src/_theme.scss', selector: '.shared' }])
  assert.deepEqual(a.styles, b.styles)
  assert.deepEqual(b.scripts.map(s => s.path), ['src/click.js'])
  assert.deepEqual(a.scripts, [])
})

test('inline, missing and duplicate identities never resolve by filename or purpose alone', () => {
  const input = files({
    'index.html': '<section class="fallback"><img src="missing.png"></section>\n'
      + '<section id="same"></section><section id="same"></section>',
    'partials/absent.html': '<section id="absent"></section>',
  })
  const p = project([null, 'same', 'absent'])
  const [partial, ambiguous, unknown] = mapSections(p, input).sections
  assert.equal(partial.state, 'partial')
  assert.equal(partial.html[0].path, 'src/index.html')
  assert.deepEqual(partial.assets, [])
  assert.equal(ambiguous.state, 'ambiguous')
  assert.equal(ambiguous.candidates?.length, 2)
  assert.deepEqual(ambiguous.html, [])
  assert.equal(unknown.state, 'unknown')
  p.lastIndexedRevision = 'changed'
  assert.throws(() => mapSections(p, input), /current structural/)
})
