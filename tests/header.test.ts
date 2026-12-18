import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium } from 'playwright'
import { isCatalogue, type Project } from '../core/catalogue.ts'
import { currentHeaderAnalysis, headerVersion, type HeaderView } from '../core/header.ts'
import { measureHeader } from '../scripts/header-view.ts'

test('header evidence is optional and has its own version, URL and revision', () => {
  const url = 'https://fixture.github.io/demo/'
  const project: Project = {
    fullName: 'fixture/demo', deployedUrl: url, repositoryUrl: 'https://github.com/fixture/demo',
    createdAt: null, indexingStatus: 'indexed', lastIndexedRevision: 'abc',
  }
  const catalogue = { schemaVersion: 1, projects: [project] }
  assert.ok(isCatalogue(catalogue))
  const view: HeaderView = {
    composition: 'single-row', logoPosition: 'left', navigation: 'collapsed', navigationAlignment: null,
    ctaPosition: 'none', background: 'solid', backdropBlur: false, floating: false, positioning: 'sticky',
    backgroundChanged: null, scrolledBackground: null,
  }
  const analysis = { version: headerVersion, url, revision: 'abc', desktop: view, mobile: view }
  project.headerAnalysis = analysis
  assert.ok(isCatalogue(catalogue))
  assert.equal(currentHeaderAnalysis(project), analysis)
  for (const patch of [{ version: headerVersion + 1 }, { url: url + 'other' }, { revision: 'old' }]) {
    assert.equal(currentHeaderAnalysis({ ...project, headerAnalysis: { ...analysis, ...patch } }), undefined)
  }
  view.navigationAlignment = 'left'
  assert.equal(isCatalogue(catalogue), false)
})

test('desktop and mobile separate composition, active links, CTA and same-category scroll paint', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.setContent(`<style>
    body {height:2500px;margin:0}
    header {position:fixed;inset:10px 20px auto;background:#fff;text-align:center}
    .active,button {background:orange}
    .action {position:absolute;right:12px;bottom:0}
    .toggle {display:none}
    @media(max-width:500px){
      header {display:flex;justify-content:space-between;background:#ffffff99;backdrop-filter:blur(3px)}
      nav,.action {display:none}
      .toggle {display:block}
    }
  </style>
  <header><span class="brand">Demo</span>
    <nav><a href="#a">About</a> <a href="#b" class="active">Contact</a></nav>
    <button class="action">Start free trial</button><button class="toggle" aria-label="Menu">+</button>
  </header>
  <script>onscroll=()=>document.querySelector('header').style.background=scrollY?'#aaa':''</script>`)
  assert.deepEqual(await measureHeader(page), {
    composition: 'stacked', logoPosition: 'center', navigation: 'horizontal', navigationAlignment: 'center',
    ctaPosition: 'right', background: 'solid', backdropBlur: false, floating: true, positioning: 'fixed',
    scrolledBackground: 'solid', backgroundChanged: true,
  })
  assert.equal(await page.evaluate(() => scrollY), 0)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForFunction(() => getComputedStyle(document.querySelector('header')!).backgroundColor.includes('rgba'))
  assert.deepEqual(await measureHeader(page), {
    composition: 'single-row', logoPosition: 'left', navigation: 'collapsed', navigationAlignment: null,
    ctaPosition: 'none', background: 'translucent', backdropBlur: true, floating: true, positioning: 'fixed',
    scrolledBackground: 'solid', backgroundChanged: true,
  })
})

test('separately painted rows and tiny decorations in navigation links', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage()
  await page.setContent(`<header style="position:fixed;inset:0 0 auto">
    <nav style="background:navy;height:76px"><button aria-label="Menu">+</button></nav>
    <div style="background:silver;height:44px"><ul style="margin:0;display:flex">
      <li><a href="#home"><svg width="10" height="10"></svg>Home</a></li>
      <li><a href="#info">Info</a></li></ul></div>
    </header><main style="height:2000px"></main>
    <script>onscroll=()=>document.querySelector('nav').style.background=scrollY?'blue':'navy'</script>`)
  const view = await measureHeader(page)
  assert.equal(view.composition, 'stacked')
  assert.equal(view.logoPosition, 'none')
  assert.equal(view.background, 'solid')
  assert.equal(view.scrolledBackground, 'solid')
  assert.equal(view.backgroundChanged, true)
})

test('a wide brand uses the visible mark, and store badges are actions even with local destinations', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  await page.setContent(`<header style="display:flex;justify-content:space-between">
    <a href="./" style="width:320px"><img width="20" height="20" alt="Logo">Long brand name</a>
    <button>Menu</button></header>`)
  const mobile = await measureHeader(page)
  assert.equal(mobile.logoPosition, 'left')
  assert.equal(mobile.navigation, 'collapsed')
  await page.setContent(`<header style="display:flex;justify-content:space-between">
    <nav><a href="#a">About</a> <a href="#b">Help</a></nav>
    <a href="#faq" aria-label="Download on Google Play"><svg width="90" height="30"></svg></a>
    </header>`)
  const badge = await measureHeader(page)
  assert.equal(badge.logoPosition, 'none')
  assert.equal(badge.ctaPosition, 'right')
  assert.equal(badge.navigationAlignment, 'left')
})

test('inner navigation blur preserves banner paint and ignores individual blurred controls', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage()
  await page.setContent(`<header style="position:fixed;inset:0 0 auto;display:flex">
    <span class="brand">Site</span>
    <nav style="backdrop-filter:blur(24px);background:#fff8">
      <a href="#a" style="backdrop-filter:blur(5px)">About</a><a href="#b">Help</a>
    </nav></header><main style="height:2000px"></main>
    <script>onscroll=()=>document.querySelector('header').style.background=scrollY?'purple':''</script>`)
  const view = await measureHeader(page)
  assert.equal(view.backdropBlur, true)
  assert.equal(view.background, 'transparent')
  assert.equal(view.scrolledBackground, 'solid')
  assert.equal(view.backgroundChanged, true)
  await page.locator('nav').evaluate(el => el.style.backdropFilter = 'blur(0px)')
  assert.equal((await measureHeader(page)).backdropBlur, false)
})

test('missing evidence, absence, wrapping and unavailable scroll observations', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage()
  assert.equal((await measureHeader(page)).logoPosition, 'unknown')
  await page.setContent('<header><span class="logo">Example</span></header>')
  const solo = await measureHeader(page)
  assert.equal(solo.navigation, 'none')
  assert.equal(solo.backgroundChanged, null)
  await page.setContent(`<header style="display:flex"><nav style="display:grid;grid-template-columns:80px 80px">
    <a href="#a">About</a><a href="#b">Team</a><a href="#c">Help</a></nav></header>`)
  const wrapped = await measureHeader(page)
  assert.equal(wrapped.logoPosition, 'none')
  assert.equal(wrapped.navigation, 'multi-row')
  assert.equal(wrapped.composition, 'stacked')
  await page.locator('nav').evaluate(e => e.style.gridTemplateColumns = '80px')
  assert.equal((await measureHeader(page)).navigation, 'vertical')
})
