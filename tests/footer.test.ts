import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium } from 'playwright'
import { isCatalogue, type Project } from '../core/catalogue.ts'
import { currentFooterAnalysis, footerVersion, needsFooterAnalysis, type FooterView } from '../core/footer.ts'
import { measureFooter } from '../scripts/footer-view.ts'
import { mobileOptions } from '../scripts/capture.ts'
import { filterProjects } from '../core/browse.ts'
import { rankProjects } from '../core/match.ts'
import { parseProfile } from '../core/profile.ts'

const url = 'https://fixture.github.io/demo/'

test('footer navigation excludes placeholder links and home branding, retaining genuine single-link uncertainty', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage()
  await page.route(url, route => route.fulfill({ contentType: 'text/html', body: `<footer>
    <a class="footer-title-link" href="./">Example Studio</a>
    <nav><a href="">Location</a><a href="  ">LinkedIn</a><a href="#">YouTube</a></nav>
    <p>© Example</p></footer>` }))
  await page.goto(url)
  const brand = await measureFooter(page)
  assert.equal(brand.logoPosition, 'left')
  assert.equal(brand.navigation, 'none')
  assert.equal(brand.hasSocialLinks, false)
  assert.equal(brand.hasCTA, false)
  await page.locator('nav').evaluate(e => { e.innerHTML += '<a href="./">Home</a>' })
  assert.equal((await measureFooter(page)).navigation, null)
  await page.locator('nav').evaluate(e => {
    e.innerHTML += '<br><a href="#about">About</a><a href="https://linkedin.com/company/example">LinkedIn</a>'
  })
  const links = await measureFooter(page)
  assert.equal(links.navigation, 'vertical')
  assert.equal(links.hasSocialLinks, true)
  await page.setContent(`<footer><div style="display:flex;justify-content:space-between;align-items:center">
    <a href="https://example.org/privacy.html">Privacy</a>
    <ul><li><a href="mailto:a@example.org">Email</a></li>
    <li><a class="contact-link" href="">Address</a></li>
    <li><a class="contact-link" href="">Hours</a></li></ul></div><p>© Example</p></footer>`)
  const contact = await measureFooter(page)
  assert.equal(contact.navigation, 'none')
  assert.equal(contact.composition, 'multi-row')
})

test('spread legal row, short gradient, right brand and social icons remain distinct', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage(mobileOptions)
  await page.setContent(`<meta name="viewport" content="width=device-width"><base href="${url}">
    <style>body{margin:0}footer{height:400px}nav{display:flex;justify-content:space-between;width:311px;margin:auto}
    section{background:linear-gradient(red,blue)}.logo{display:block;margin-left:auto}</style>
    <footer><svg width="60" height="50" class="logo"></svg>
    <a href="https://behance.net/">Work</a><a href="https://dribbble.com/">Portfolio</a>
    <a href="https://itch.io/">Games</a><a href="https://discord.com/">Chat</a>
    <section><nav><a href="privacy.html">Privacy</a><a href="terms.html">Terms</a>
    <a href="cookies.html">Cookies</a></nav></section><p>© Example</p></footer>`)
  const result = await measureFooter(page)
  assert.equal(result.logoPosition, 'right')
  assert.equal(result.background, 'gradient')
  assert.equal(result.hasSocialLinks, true)
  assert.equal(result.hasCTA, false)
  assert.equal(result.legalAlignment, 'distributed')
  assert.equal(result.composition, 'multi-row')
})

test('a centered logo above offset contact details does not create a column', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage()
  await page.setContent(`<base href="${url}"><footer style="background:rgba(0,0,0,.1)">
    <svg class="logo" style="display:block;margin:auto" width="120" height="50"></svg>
    <div style="display:flex;justify-content:space-between">
    <nav><a href="privacy.html">Privacy</a><br><a href="terms.html">Terms</a></nav>
    <a href="mailto:team@example.org">Email</a></div><p>© Example</p></footer>`)
  const result = await measureFooter(page)
  assert.equal(result.composition, 'multi-row')
  assert.equal(result.logoPosition, 'center')
  assert.equal(result.background, 'translucent')
})

const view: FooterView = {
  composition: null, logoPosition: null, navigation: 'none', legalLayout: 'none', legalAlignment: null,
  legalLinkCount: 0, copyrightPlacement: 'none', copyrightAlignment: null, hasContact: false,
  hasSocialLinks: null, hasStoreBadge: false, hasCTA: null, background: 'transparent',
}

test('footer filters and scoring distinguish absence, stale data, null and false across widths', () => {
  const project: Project = {
    fullName: 'fixture/demo', deployedUrl: url, repositoryUrl: 'https://github.com/fixture/demo',
    createdAt: null, indexingStatus: 'indexed', lastIndexedRevision: 'abc', legalFormat: 'HTML',
    footerAnalysis: { version: 2, url, revision: 'abc', desktop: view, mobile: view },
  }
  const missing = { ...project, footerAnalysis: undefined }
  const stale = { ...project, lastIndexedRevision: 'other' }
  const sample = [project, missing, stale]
  assert.deepEqual(filterProjects(sample, { desktopFooter: { hasContact: false, navigation: 'none' } }), [project])
  assert.deepEqual(filterProjects(sample, { mobileFooter: { hasCTA: false } }), [])
  assert.deepEqual(filterProjects(sample, { mobileFooter: { hasStoreBadge: false }, desktopFooter: { hasContact: true } }), [])
  for (const mobileFooter of [{ composition: 'single-row' }, { legalLinkCount: '3' }, { logoPosition: 'right' },
    { copyrightPlacement: 'none' }, { hasCTA: null }, { extra: true }]) {
    assert.throws(() => parseProfile({ schemaVersion: 1, mobileFooter }))
  }
  const base = { schemaVersion: 1, legalFormat: 'HTML' } as const
  const [unknown] = rankProjects([stale], { ...base, desktopFooter: { hasContact: false } })
  assert.equal(unknown.score, 67.5)
  assert.equal(unknown.coverage, 50)
  assert.deepEqual(rankProjects(sample, base), rankProjects(sample, { ...base, desktopFooter: {} }))
  const [match] = rankProjects([project], { schemaVersion: 1,
    desktopFooter: { hasContact: false, hasCTA: false, hasStoreBadge: false, legalLinkCount: 3, legalLayout: 'horizontal' },
    mobileFooter: { hasCTA: false, legalLinkCount: 3, hasSocialLinks: false },
  })
  const all = [...match.matches, ...match.differences, ...match.unknown]
  const sum = (pattern: RegExp) => all.filter(e => pattern.test(e.field)).reduce((s, e) => s + e.weight, 0)
  assert.ok(Math.abs(sum(/Footer/) - 4) < 1e-10)
  assert.equal(sum(/hasCTA|hasStoreBadge/), 1)
  assert.equal(sum(/legal/), 1)
  assert.equal(sum(/hasContact/), 1)
})

test('footer records are optional, independently current and validated at both widths', () => {
  const project: Project = {
    fullName: 'fixture/demo', deployedUrl: url, repositoryUrl: 'https://github.com/fixture/demo',
    createdAt: null, indexingStatus: 'indexed', lastIndexedRevision: 'abc',
  }
  const catalogue = { schemaVersion: 1, projects: [project] }
  assert.ok(isCatalogue(catalogue))
  assert.ok(needsFooterAnalysis(project))
  const analysis = { version: footerVersion, url, revision: 'abc', desktop: view, mobile: view }
  project.footerAnalysis = analysis
  const legacy = { ...analysis, version: 2 }
  assert.equal(currentFooterAnalysis({ ...project, footerAnalysis: legacy }), legacy)
  for (const width of ['desktop', 'mobile']) {
    for (const navigation of [null, 'horizontal', 'vertical', 'wrapped']) {
      assert.ok(needsFooterAnalysis({ ...project, footerAnalysis: { ...legacy, [width]: { ...view, navigation } } }))
    }
  }
  assert.ok(needsFooterAnalysis({ ...project, footerAnalysis: { ...legacy, version: 1 } }))
  assert.ok(needsFooterAnalysis({ ...project, footerAnalysis: legacy, footerAnalysisPending: true }))
  assert.ok(needsFooterAnalysis({ ...project, footerAnalysis: { ...legacy, revision: 'old' } }))
  assert.ok(isCatalogue(catalogue))
  assert.equal(currentFooterAnalysis(project), analysis)
  assert.equal(needsFooterAnalysis(project), false)
  assert.ok(needsFooterAnalysis({ ...project, footerAnalysisPending: true }))
  for (const patch of [{ version: footerVersion + 1 }, { url: url + 'old' }, { revision: 'old' }]) {
    assert.equal(currentFooterAnalysis({ ...project, footerAnalysis: { ...analysis, ...patch } }), undefined)
  }
  for (const patch of [{ version: 0 }, { desktop: null }, { mobile: { ...view, hasCTA: 'false' } },
    { desktop: { ...view, legalLinkCount: -1 } }, { desktop: { ...view, legalLayout: 'vertical' } },
    { mobile: { ...view, hasStoreBadge: true } }, { mobile: { ...view, logoPosition: 'top' } }]) {
    assert.equal(isCatalogue({ ...catalogue, projects: [{ ...project, footerAnalysis: { ...analysis, ...patch } }] }), false)
  }
})

test('parallel columns outrank a copyright band, then collapse on mobile', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  for (const mobile of [false, true]) {
    const page = await browser.newPage(mobile ? mobileOptions : { viewport: { width: 1440, height: 900 } })
    await page.setContent(`<meta name="viewport" content="width=device-width"><base href="${url}"><style>
      body{margin:0} footer{background:linear-gradient(red,blue)}
      main{display:flex;justify-content:space-between} a{display:block} p{text-align:right}
      @media(max-width:500px){main{display:block}}
    </style>
    <section><footer><a href="mailto:ignore@fixture.org">Email</a></footer>
    <button>Get the app</button></section>
    <footer><main><nav><a href="#home">Home</a><a href="#faq">FAQ</a></nav>
    <div><a href="x.pdf#page=1">A</a><a href="x.pdf#page=2">B</a>
    <a hidden style="display:none" href="terms.html">Terms</a></div></main>
    <p>© 2026 Fixture</p></footer>`)
    const result = await measureFooter(page, {
      url, version: 1, revision: 'abc', privacyNavigation: 'not-applicable',
      privacy: { url: url + 'x.pdf#page=1', format: 'PDF' }, terms: { url: url + 'x.pdf#page=2', format: 'PDF' },
    })
    assert.deepEqual(result, {
      composition: mobile ? 'stacked' : 'multi-column', navigation: 'vertical', logoPosition: 'none',
      legalLinkCount: 2, legalLayout: 'vertical', legalAlignment: mobile ? 'left' : 'right',
      copyrightPlacement: 'bottom', copyrightAlignment: 'right', background: 'gradient',
      hasContact: false, hasSocialLinks: false, hasCTA: false, hasStoreBadge: false,
    })
  }
})

test('logo wrappers, decorative images, social links and text store CTAs stay distinct', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage()
  await page.setContent(`<base href="${url}"><footer style="display:flex;justify-content:space-between">
    <div class="logo-wrapper"><a class="footer-logo-link" href="./"><svg width="40" height="40"></svg></a></div>
    <img width="80" height="50" alt="Game screenshot">
    <a href="https://play.google.com/store/apps/details">Play now</a>
    <a href="https://instagram.com/fixture">Account</a><span>© Fixture</span></footer>`)
  const result = await measureFooter(page)
  assert.equal(result.logoPosition, 'left')
  assert.equal(result.hasSocialLinks, true)
  assert.equal(result.hasCTA, true)
  assert.equal(result.hasStoreBadge, false)
  assert.equal(result.composition, 'single-row')
  assert.equal(result.copyrightPlacement, 'inline')
  await page.setContent(`<footer><img width="80" height="50" alt="Game screenshot">
    <a href="https://play.google.com/store/apps/details"><svg width="120" height="40"></svg></a>
    <a href="mailto:test@example.org">Email</a></footer>`)
  const badge = await measureFooter(page)
  assert.equal(badge.logoPosition, 'none')
  assert.equal(badge.hasStoreBadge, true)
  assert.equal(badge.hasCTA, true)
  assert.equal(badge.hasContact, true)
})

test('unknown evidence stays distinct from absence and ambiguous roots fail', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage()
  await page.setContent(`<base href="${url}"><footer><a href="x.pdf">Read</a>
    <a href="https://example.org/">Explore</a><span>© Fixture</span></footer>`)
  const result = await measureFooter(page)
  assert.equal(result.legalLinkCount, null)
  assert.equal(result.legalLayout, null)
  assert.equal(result.hasCTA, null)
  assert.equal(result.copyrightPlacement, null)
  await page.setContent('<footer>One</footer><footer>Two</footer>')
  await assert.rejects(measureFooter(page), /one visible page footer/)
})

test('vertical legal links stay one group and an extra copyright band changes only composition and placement', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage()
  await page.setContent(`<base href="${url}"><style>
    footer{display:grid;grid-template-columns:1fr auto 1fr;align-items:center}
    .legal a{display:block}p{justify-self:end}.bottom{grid-column:1/-1;justify-self:center}
    </style><footer>
    <div class="logo-wrapper"><a class="footer-logo-link" href="./"><svg width="60" height="60"></svg></a></div>
    <div class="legal"><a href="privacy.html">Privacy</a><a href="terms.html">Terms</a></div>
    <p>© Company</p></footer>`)
  const first = await measureFooter(page)
  assert.equal(first.logoPosition, 'left')
  assert.equal(first.composition, 'single-row')
  assert.equal(first.legalLayout, 'vertical')
  assert.equal(first.copyrightPlacement, 'inline')
  await page.locator('p').evaluate(e => e.classList.add('bottom'))
  assert.deepEqual(await measureFooter(page), {
    ...first, composition: 'multi-row', copyrightPlacement: 'bottom', copyrightAlignment: 'center',
  })
})
