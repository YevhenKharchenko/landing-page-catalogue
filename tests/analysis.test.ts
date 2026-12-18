import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { chromium } from 'playwright'
import { isCatalogue, type Project } from '../core/catalogue.ts'
import { completeMenu, currentAnalysis, isAnalysis, needsMenu } from '../core/analysis.ts'
import { browse } from '../core/browse.ts'
import { resolveProject, searchMetadata } from '../core/search.ts'
import { measure } from '../scripts/measure.ts'

const project: Project = {
  fullName: 'fixture/Alpha', repositoryUrl: 'https://github.com/fixture/Alpha',
  deployedUrl: 'https://fixture.github.io/Alpha/', lastIndexedRevision: 'v1',
  createdAt: null, indexingStatus: 'indexed', legalFormat: 'PDF',
  analysis: {
    version: 2, revision: 'v1', url: 'https://fixture.github.io/Alpha/',
    heroBackground: false, heroVisualLayout: 'split', ctaCount: null,
    sectionLayouts: [
      { layout: 'split-text-image', columns: 2, imagePlacement: 'right' },
      { layout: 'carousel', columns: null, imagePlacement: null },
      { layout: 'accordion', columns: null, imagePlacement: null },
      { layout: 'unknown', columns: null, imagePlacement: null },
    ],
    sections: ['hero', 'unknown', 'faq', 'footer'], sectionCount: 3, heroLayout: 'split',
    components: { accordion: true, carousel: true, 'burger menu': null, 'sticky header': null, cta: null },
    structure: { entries: ['src/index.html'], partials: 3 }, technologies: ['HTML', 'CSS'],
  },
}
const other = { ...project, fullName: 'other/beta', repositoryUrl: 'https://github.com/other/beta', analysis: undefined }

test('menu completion distinguishes absent fields from measured unknowns and pins legacy data to v1', () => {
  const mobileMenu = { type: 'unknown', direction: null, backdropStatus: 'unknown',
    overlay: null, backdrop: null, headerVisible: null } as const
  const a = { ...project.analysis!, mobileMenu }
  assert.ok(isAnalysis(a))
  assert.ok(completeMenu(a, 1))
  assert.ok(!completeMenu(a, 2))
  assert.ok(!completeMenu({ ...a, mobileMenuVersion: 1 }, 2))
  assert.ok(completeMenu({ ...a, mobileMenuVersion: 2 }, 2))
  assert.ok(!completeMenu({ ...a, mobileMenuPending: true }, 1))
  for (const key of ['backdrop', 'backdropStatus', 'headerVisible']) {
    assert.ok(!completeMenu({ ...a, mobileMenu: { ...mobileMenu, [key]: undefined } }, 1))
  }
  for (const mobileMenuVersion of [0, -1, 1.5, null, '1']) assert.ok(!isAnalysis({ ...a, mobileMenuVersion }))
  assert.ok(!isAnalysis({ ...a, mobileMenuPending: false }))
})

test('menu jobs require matching analysis and a successful open-menu view', () => {
  const shot = { revision: 'v1', url: project.deployedUrl, status: 'success', path: 'screenshots/fixture/Alpha/mobile-menu.webp' } as const
  const ready = { ...project, screenshots: { 'mobile-menu': shot } }
  assert.ok(needsMenu(ready))
  assert.ok(!needsMenu(project))
  assert.ok(!needsMenu({ ...ready, analysis: undefined }))
  assert.ok(!needsMenu({ ...ready, analysis: { ...project.analysis!, url: 'https://example.org/' } }))
  assert.ok(!needsMenu({ ...ready, analysis: { ...project.analysis!, revision: 'old' } }))
  for (const change of [{ revision: 'old' }, { url: 'https://example.org/' },
    { status: 'not-applicable', path: null }, { status: 'failed' }] as const) {
    assert.ok(!needsMenu({ ...project, screenshots: { 'mobile-menu': { ...shot, ...change } } }))
  }
})

test('ordered blocks, split layout, component evidence and uncertain values', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.setContent(`<header style="position:sticky;top:0">Site</header>
    <main><section class="hero" style="display:flex;align-items:center;justify-content:space-between">
    <h1>Title</h1><canvas width="600" height="300"></canvas></section>
    <div class="section" id="features"><section>Nested</section></div>
    <section id="faq"><details><summary>Why?</summary>Because</details></section>
    <section class="cookie-banner">Cookies</section><section hidden>Hidden</section>
    <section>Unclassified</section></main><footer>End</footer>`)
  const result = await page.evaluate(measure)
  assert.equal(result.sectionCount, 4)
  assert.deepEqual(result.sections, ['hero', 'features', 'faq', 'unknown', 'footer'])
  assert.equal(result.heroLayout, 'split')
  assert.equal(result.heroVisualLayout, 'split')
  assert.deepEqual(result.sectionLayouts[0], { layout: 'split-text-image', columns: 2, imagePlacement: 'right' })
  assert.equal(result.sectionLayouts[2].layout, 'accordion')
  assert.deepEqual(result.components, { carousel: null, accordion: true, 'sticky header': true, cta: null })
  await page.setContent('<main><section><h2>About us</h2></section></main>')
  assert.equal((await page.evaluate(measure)).heroLayout, 'unknown')
})

test('structural layouts follow DOM order without needing semantic names', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.setContent(`<style>
    body { margin:0 }
    .hero { height:400px; background:url("data:image/svg+xml,%3Csvg%3E%3C/svg%3E") right center / cover }
    article { height:160px }
    </style><main>
    <section class="hero"><h1>Big adventure</h1></section>
    <section style="display:grid;grid-template-columns:repeat(3,1fr)">
      <article>A</article><article>B</article><article>C</article><article>D</article>
    </section>
    <section style="text-align:center"><p>Centered</p></section>
    <section><div aria-roledescription="carousel">Slides</div></section>
    <section><details><summary>Reveal</summary>More</details></section>
    <section style="display:flex"><canvas width="420" height="200"></canvas><p>Description</p></section>
    <section><p>Plain paragraph</p></section>
    </main>`)
  const result = await page.evaluate(measure)
  assert.equal(result.heroBackground, true)
  assert.equal(result.heroLayout, 'full-width')
  assert.equal(result.heroVisualLayout, 'unknown')
  assert.deepEqual(result.sections, ['hero', ...Array(6).fill('unknown')])
  assert.deepEqual(result.sectionLayouts.map(s => s.layout), [
    'full-width-image', 'card-grid', 'centered-text', 'carousel', 'accordion', 'split-text-image', 'unknown',
  ])
  assert.deepEqual(result.sectionLayouts.map(s => s.columns), [null, 3, 1, null, null, 2, null])
  assert.equal(result.sectionLayouts[5].imagePlacement, 'left')
})

test('CTA census includes styled actions and excludes navigation and controls', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage()
  await page.setContent(`<header><nav><a href="#contact">Contact</a></nav></header>
    <button aria-expanded="false">View menu</button><button disabled>Buy now</button>
    <button hidden>Download</button><button>Play slideshow?</button>
    <button aria-label="Next slide">View</button><div class="cookie"><button>Choose settings</button></div>`)
  assert.equal((await page.evaluate(measure)).ctaCount, null)
  await page.setContent(`<header><a href="https://play.google.com/store/apps/details">Play Now</a></header>
    <main><a class="pricing-btn" href="#contact">Choose Your Plan</a>
    <button>View All Case Studies</button><button aria-label="Browse Full Library"></button>
    <input type="submit" value="Subscribe"></main>`)
  assert.equal((await page.evaluate(measure)).ctaCount, 5)
})

test('partial CSS background, flanking images and alternating rows use different placement evidence', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const image = '<canvas width="500" height="160"></canvas>'
  await page.setContent(`<style>
    body { margin:0 }
    section,div { display:flex; justify-content:space-between; align-items:center }
    .hero { height:400px; background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='800' height='400'%3E%3C/svg%3E") right center no-repeat }
    </style><main><section class="hero"><h1>Start here</h1></section>
    <section>${image}<p>Text</p>${image}</section>
    <section style="display:block"><div>${image}<p>First</p></div><div><p>Second</p>${image}</div></section></main>`)
  const result = await page.evaluate(measure)
  assert.equal(result.heroBackground, true)
  assert.equal(result.heroLayout, 'other')
  assert.equal(result.heroVisualLayout, 'split')
  assert.deepEqual(result.sectionLayouts.map(s => s.imagePlacement), ['right', 'both-sides', 'alternating'])
  assert.deepEqual(result.sectionLayouts.map(s => s.columns), [2, 3, 2])
})

test('schema rejects invalid metadata and stale evidence cannot satisfy searches', () => {
  assert.ok(isCatalogue({ schemaVersion: 1, projects: [project, other] }))
  for (const invalid of [{ components: {} }, { heroLayout: 'maybe' }, { sections: ['bad'] }, { sectionCount: 4 }]) {
    assert.ok(!isAnalysis({ ...project.analysis, ...invalid }))
  }
  const stale = { ...project, lastIndexedRevision: 'v2' }
  assert.ok(!isAnalysis({ ...project.analysis, sectionLayouts: [] }))
  assert.ok(!isAnalysis({ ...project.analysis, ctaCount: 2 }))
  assert.ok(!isAnalysis({ ...project.analysis, sectionLayouts: Array(4).fill({ layout: 'unknown', columns: 0, imagePlacement: null }) }))
  const legacy = { ...project, analysis: { ...project.analysis!, version: 1 } }
  assert.ok(isAnalysis(legacy.analysis))
  assert.equal(currentAnalysis(legacy), undefined)
  assert.equal(currentAnalysis(stale), undefined)
  assert.equal(currentAnalysis({ ...project, deployedUrl: null }), undefined)
  assert.deepEqual(searchMetadata([project, stale, other], 'SPLIT hero carousel faq'), [project])
  const visual = { ...project, analysis: { ...project.analysis!, heroLayout: 'other' as const, heroBackground: true } }
  assert.deepEqual(searchMetadata([visual], 'split hero'), [])
  assert.deepEqual(searchMetadata([visual], 'split text image right'), [visual])
  assert.deepEqual(searchMetadata([project], 'burger menu'), [])
  assert.deepEqual(browse([project, other, stale], { layout: 'split', component: 'carousel' }).items, [project])
  assert.equal(browse([project, other], { layout: 'unanalysed' }).total, 1)
  assert.throws(() => resolveProject([project, { ...other, fullName: 'other/alpha' }], 'alpha'))
})

test('component filters require every selected flag on current analysis', () => {
  const missing = { ...project, analysis: undefined }
  const stale = { ...project, lastIndexedRevision: 'old' }
  const partial = { ...project, analysis: { ...project.analysis!, components: { ...project.analysis!.components, accordion: null } } }
  const projects = [project, partial, missing, stale]
  assert.equal(browse(projects, { component: [] }).total, 4)
  assert.equal(browse(projects, { component: 'carousel' }).total, 2)
  assert.deepEqual(browse(projects, { component: ['carousel', 'accordion'] }).items, [project])
  assert.equal(browse(projects, { component: ['carousel', 'accordion', 'cta'] }).total, 0)
})

test('read-only CLI works with just public JSON and preserves comparison order', async t => {
  const cwd = await mkdtemp(join(tmpdir(), 'catalogue-query-'))
  t.after(() => rm(cwd, { recursive: true, force: true }))
  await mkdir(join(cwd, 'public/data'), { recursive: true })
  await writeFile(join(cwd, 'public/data/catalogue.json'), JSON.stringify({ schemaVersion: 1, projects: [project, other] }))
  const run = (...args: string[]) => JSON.parse(execFileSync(process.execPath,
    [resolve('scripts/catalogue.ts'), ...args, '--json'], { cwd, encoding: 'utf8', stdio: 'pipe' }))
  assert.deepEqual(run('search', 'split hero carousel faq'), [project])
  assert.deepEqual(run('inspect', 'FIXTURE/ALPHA'), project)
  assert.deepEqual(run('compare', 'beta', 'Alpha'), [{ ...other, analysis: null }, project])
  await writeFile(join(cwd, 'design-profile.json'), JSON.stringify({ schemaVersion: 1, heroLayout: 'split' }))
  const results = run('match', 'design-profile.json')
  assert.deepEqual(results.map((r: Project) => r.fullName), [project.fullName])
  assert.equal(results[0].score, 100)
  assert.throws(() => run('match', 'public/data/catalogue.json'))
  assert.throws(() => run('inspect', 'missing'))
  const mobileMenu = { type: 'drawer', direction: 'right', overlay: false } as const
  const drawer = { ...project, analysis: { ...project.analysis!, mobileMenu } }
  for (const invalid of [{ type: 'bad' }, { direction: 'bad' }, { overlay: 1 }, { backdrop: true },
    { backdropStatus: 'present' }, { backdropStatus: 'maybe' }, { headerVisible: 'yes' }]) {
    assert.ok(!isAnalysis({ ...drawer.analysis, mobileMenu: { ...mobileMenu, ...invalid } }))
  }
  assert.equal(browse([project, { ...drawer, lastIndexedRevision: 'old' }], { mobileMenuType: 'drawer' }).total, 0)
  await writeFile(join(cwd, 'public/data/catalogue.json'), JSON.stringify({ schemaVersion: 1, projects: [drawer, other] }))
  assert.deepEqual(run('search', '--mobile-menu-type', 'drawer'), [drawer])
  assert.deepEqual(run('search', '--mobile-menu-direction', 'right', '--mobile-menu-backdrop', 'false'), [drawer])
  assert.deepEqual(run('search', '--mobile-menu-header-visible', 'false'), [])
  assert.deepEqual(run('search', '--mobile-menu-backdrop', 'absent'), [drawer])
  assert.deepEqual(run('search', '--mobile-menu-backdrop', 'unknown'), [{ ...other, analysis: null }])
  assert.deepEqual(run('search', '--mobile-menu-backdrop', 'not-applicable'), [])
  assert.throws(() => run('search', '--mobile-menu-backdrop', 'maybe'))
  assert.deepEqual(run('search', 'split hero', '--mobile-menu-type', 'dropdown'), [])
  assert.deepEqual(run('search', '--mobile-menu-type', 'unknown'), [{ ...other, analysis: null }])
  assert.throws(() => run('search', '--mobile-menu-type', 'bad'))
    const legalAnalysis = { version: 1, url: project.deployedUrl, revision: 'v1',
      privacy: { format: 'PDF', url: project.deployedUrl + 'policies.pdf#page=1' },
      terms: { format: 'PDF', url: project.deployedUrl + 'policies.pdf#page=7' }, privacyNavigation: 'not-applicable' }
    const projects = [{ ...project, legalAnalysis }, { ...other, legalAnalysis, lastIndexedRevision: 'new' }]
    await writeFile(join(cwd, 'public/data/catalogue.json'), JSON.stringify({ schemaVersion: 1, projects }))
    assert.equal(run('search', '--privacy-format', 'PDF')[0].termsUrl, legalAnalysis.terms.url)
    assert.equal(run('inspect', 'Alpha').privacyUrl, legalAnalysis.privacy.url)
    const pair = run('compare', 'beta', 'Alpha')
    assert.equal(pair[0].legalAnalysis, null)
    assert.equal(pair[0].termsUrl, null)
    assert.deepEqual(pair[1].legalAnalysis, legalAnalysis)
    assert.throws(() => run('search', '--privacy-format', 'Mixed'))
    assert.throws(() => run('search', '--privacy-navigation', 'back'))
})
