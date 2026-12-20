import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { linkSections, measureContainers, staticSlideBoxes } from '../scripts/containers.ts'
import { isCatalogue, type Project } from '../core/catalogue.ts'
import { containerVersion, currentContainerAnalysis, isContainerView, needsContainerAnalysis } from '../core/container.ts'
import { mobileOptions } from '../scripts/capture.ts'

test('container evidence is optional, validated and refreshed independently', () => {
  const url = 'https://fixture.github.io/sample/'
  const project: Project = {
    fullName: 'fixture/sample', deployedUrl: url, repositoryUrl: 'https://github.com/fixture/sample',
    createdAt: null, indexingStatus: 'indexed', lastIndexedRevision: 'abc',
  }
  const catalogue = { schemaVersion: 1, projects: [project] }
  assert.ok(isCatalogue(catalogue))
  assert.ok(needsContainerAnalysis(project))
  const view = { header: null, sections: [], footer: null }
  const analysis = {
    version: containerVersion, revision: 'abc', url,
    desktop: { ...view, viewport: { width: 1440, height: 900 } },
    mobile: { ...view, viewport: { width: 390, height: 844 } },
  }
  project.containerAnalysis = analysis
  assert.ok(isCatalogue(catalogue))
  assert.equal(currentContainerAnalysis(project), analysis)
  assert.equal(needsContainerAnalysis(project), false)
  assert.ok(needsContainerAnalysis({ ...project, containerAnalysisPending: true }))
  for (const patch of [{ version: containerVersion + 1 }, { url: url + 'other' }, { revision: 'old' }]) {
    const stale = { ...project, containerAnalysis: { ...analysis, ...patch } }
    assert.equal(currentContainerAnalysis(stale), undefined)
    assert.ok(needsContainerAnalysis(stale))
  }
  for (const mobile of [null, { ...view, viewport: { width: 0, height: 900 } },
    { ...analysis.mobile, sections: [{}] }, { ...analysis.mobile, staticTracks: [{ slides: [] }] }]) {
    assert.equal(isCatalogue({ schemaVersion: 1, projects: [{ ...project,
      containerAnalysis: { ...analysis, mobile } }] }), false)
  }
  assert.equal(isCatalogue({ schemaVersion: 1, projects: [{ ...project, containerAnalysisPending: false }] }), false)
})

test('static slide evidence retains row offsets and skips hidden slides and unmatched roots', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage()
  await page.setContent(`<style>
    .swiper-wrapper { display:grid; grid-template-columns:80px 80px; gap:10px }
    .swiper-slide { height:50px }
  </style>
  <div id="cards" class="cards"><div class="swiper-wrapper">
    <div class="swiper-slide"></div><div class="swiper-slide"></div>
    <div class="swiper-slide"></div><div class="swiper-slide" hidden></div>
  </div></div>`)
  const track = { id: '#cards', selector: '.cards', sectionIndex: 2 }
  const result = await page.evaluate(staticSlideBoxes, [track, { ...track, selector: '.other' }])
  assert.deepEqual(result, [{ id: '#cards', sectionIndex: 2, slides: [
    { x: 0, y: 0, width: 80, height: 50 }, { x: 90, y: 0, width: 80, height: 50 },
    { x: 0, y: 60, width: 80, height: 50 },
  ] }])
})

test('container paths separate paint, borders and nested asymmetric content in both viewports', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  async function read(mobile: boolean) {
    const page = await browser.newPage(mobile ? mobileOptions : { viewport: { width: 1440, height: 900 } })
    await page.setContent(`<meta name="viewport" content="width=device-width">
      <style>
        body { margin: 0 }
        section { background: navy; padding: 18px 0 22px }
        .container { max-width: 1000px; margin: auto }
        .inner { border: 2px solid; padding: 0 40px 0 10px; height: 60px }
        @media(max-width:600px) { #first { display:none } .inner { padding: 0 16px } }
      </style>
      <header style="padding:0 20px">Header</header>
      <main>
        <section id="first"><div class="container">
          <div class="body-content-wrapper" style="padding:0 40px">Desktop only</div>
          <picture style="display:block;height:100px"></picture>
        </div></section>
        <section id="second"><div class="container"><div class="inner">
          <h2>Title</h2><div class="text-container" style="width:80px">Copy</div>
        </div></div></section>
        <section id="faq"><div class="container">Title</div>
          <div class="container" style="max-width:300px">Body</div></section>
        <section id="scaled" style="transform:scale(.8)">Scaled</section>
      </main><footer>Footer</footer>`)
    return measureContainers(page)
  }
  const desktop = await read(false)
  const mobile = await read(true)
  const second = desktop.sections[1]
  assert.equal(desktop.sections[0].content?.width, 920)
  assert.equal(second.height, 104)
  assert.deepEqual(second.content, { width: 946, left: 232, right: 262, alignment: 'left' })
  assert.deepEqual(second.paths[0].map(l => [l.fullWidth, l.background, l.borderWidth]),
    [[true, true, 1440], [false, false, 1000], [false, false, 1000]])
  assert.deepEqual(second.paths[0][0].computedPadding, { top: 18, right: 0, bottom: 22, left: 0 })
  assert.deepEqual(mobile.sections[0].content, { width: 354, left: 18, right: 18, alignment: 'center' })
  assert.equal(mobile.header?.content?.width, 350)
  assert.equal(mobile.footer?.content?.alignment, 'full-width')
  assert.equal(desktop.sections[2].content, null)
  assert.equal(desktop.sections[2].paths.length, 2)
  assert.equal(desktop.sections[3].content, null)
  linkSections(desktop, mobile, ['hero'])
  assert.equal(second.sectionIndex, null)
  linkSections(desktop, mobile, ['unknown', 'unknown', 'faq', 'unknown', 'footer'])
  assert.deepEqual(mobile.sections.map(s => s.sectionIndex), [1, 2, 3])
  assert.equal(mobile.footer?.sectionIndex, 4)
  assert.ok(isContainerView(mobile))
  const summary = mobile.sections[0].content!
  summary.width++
  assert.equal(isContainerView(mobile), false)
})
