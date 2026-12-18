import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { browse } from '../core/browse.ts'
import { isCatalogue, type Project } from '../core/catalogue.ts'
import { legalFormat, inspectHtml, inspectTree } from '../core/evidence.ts'

test('format combines legal links and files and preserves unknowns', () => {
  const page = inspectHtml('<a href="terms.PDF#conditions">Terms</a>')
  const tree = inspectTree(['privacy.htm'], 'rev')
  assert.equal(legalFormat({ errors: [] }), 'Unknown')
  assert.equal(legalFormat({ page, errors: [] }), 'PDF')
  assert.equal(legalFormat({ tree, errors: [] }), 'HTML')
  assert.equal(legalFormat({ page, tree, errors: [] }), 'Mixed')
})

test('filter and sort before pagination, with missing dates last', () => {
  const projects: Project[] = Array.from({ length: 26 }, (_, i) => ({
    fullName: 'fixture/site' + i, repositoryUrl: 'https://github.com/fixture/site' + i,
    createdAt: i ? new Date(Date.UTC(2025, 0, i)).toISOString() : null,
    legalFormat: i ? 'HTML' : undefined, indexingStatus: 'unknown',
    deployedUrl: null, lastIndexedRevision: null,
  }))
  assert.equal(browse(projects).items.length, 24)
  assert.deepEqual(browse(projects, { page: 2 }).items, [projects[1], projects[0]])
  assert.deepEqual(browse(projects, { sort: 'oldest', page: 3 }).items, [projects[25], projects[0]])
  assert.equal(browse(projects, { query: 'SITE2', year: '2025', legal: 'HTML' }).total, 7)
  assert.equal(browse(projects, { legal: 'Unknown' }).items[0], projects[0])
  assert.equal(browse(projects, { sort: 'az' }).items[0], projects[0])
  assert.equal(browse(projects, { sort: 'za' }).items[0], projects[9])
  assert.ok(!isCatalogue({ schemaVersion: 1, projects: [{ ...projects[0], legalFormat: 'doc' }] }))
})

test('Chromium browses under a subpath and requests only selected views', async t => {
  const data = JSON.parse(readFileSync('public/data/catalogue.json', 'utf8'))
  assert.ok(isCatalogue(data))
  if (data.projects.length < 26 || !data.projects.every(p => p.screenshots?.['mobile-menu']?.path)) {
    return t.skip('Requires a multi-page catalogue with menu captures')
  }
  const server = await createServer({ base: '/index-test/', server: { host: '127.0.0.1', port: 0 } })
  t.after(() => server.close())
  await server.listen()
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 1366, height: 820 } })
  page.setDefaultTimeout(6000)
  const requests: string[] = []
  page.on('request', request => {
    if (request.url().endsWith('.webp')) requests.push(request.url())
  })
  await page.goto(server.resolvedUrls!.local[0])
  await page.waitForSelector('li img')
  assert.equal(await page.locator('li').count(), 24)
  assert.ok(requests.every(url => url.endsWith('/thumbnail.webp')))
  await page.selectOption('#mobile-menu-type', 'drawer')
  assert.equal(await page.innerText('#count'), String(browse(data.projects, { mobileMenuType: 'drawer' }).total))
  await page.selectOption('#mobile-menu-type', '')
  await page.selectOption('#menu-direction', 'right')
  await page.selectOption('#menu-header', 'true')
  await page.selectOption('#menu-backdrop', 'absent')
  assert.equal(await page.innerText('#count'), String(browse(data.projects, {
    mobileMenuDirection: 'right', mobileMenuHeaderVisible: true, mobileMenuBackdrop: false,
  }).total))
  await page.click('[type=reset]')
  await page.waitForSelector('nav select')
  await page.selectOption('#layout', 'split')
  const trigger = page.locator('#component')
  const options = page.locator('#component-options')
  await trigger.focus()
  await page.keyboard.press('Enter')
  assert.equal(await trigger.getAttribute('aria-expanded'), 'true')
  assert.deepEqual(await options.locator('label').allTextContents(), ['Carousel', 'FAQ', 'CTA buttons'])
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Space')
  assert.ok(await options.getByLabel('FAQ').isChecked())
  assert.equal(await trigger.innerText(), 'Components (1)')
  await page.keyboard.press('Escape')
  assert.ok(await trigger.evaluate(el => el === document.activeElement))
  assert.ok(await options.isHidden())
  assert.equal(await page.innerText('#count'), String(browse(data.projects, { layout: 'split', component: 'accordion' }).total))
  await page.click('[type=reset]')
  await page.waitForSelector('nav select')
  assert.equal(await trigger.innerText(), 'All components')
  assert.equal(await options.locator('input:checked').count(), 0)
  await page.selectOption('nav select', '2')
  await trigger.click()
  for (const name of ['Carousel', 'FAQ', 'CTA buttons']) await options.getByLabel(name).check()
  const allThree = data.projects.filter(p => {
    const flags = p.analysis?.components
    return flags?.carousel && flags.accordion && flags.cta
  })
  assert.equal(await page.innerText('#count'), String(allThree.length))
  assert.equal(await trigger.innerText(), 'Components (3)')
  if (allThree.length > 24) assert.equal(await page.inputValue('nav select'), '1')
  await page.click('h1')
  assert.ok(await options.isHidden())
  await page.click('[type=reset]')
  await page.waitForSelector('nav select')
  const boxes = page.locator('li').getByRole('checkbox')
  await boxes.first().check()
  await page.fill('input[type=search]', 'a')
  await page.selectOption('#legal', 'HTML')
  await page.selectOption('#sort', 'az')
  await page.selectOption('nav select', '2')
  const first = await page.locator('li h2').first().innerText()
  await page.locator('.preview').first().click()
  const images = page.locator('dialog img')
  await images.first().evaluate((img: HTMLImageElement) => img.decode())
  assert.ok(requests.every(url => /\/(thumbnail|desktop)\.webp$/.test(url)))
  await page.click('[value=mobile]')
  assert.match(await page.locator('dialog a').last().getAttribute('href') ?? '', /mobile.webp$/)
  await page.keyboard.press('Escape')
  assert.equal(await page.inputValue('input[type=search]'), 'a')
  assert.equal(await page.inputValue('#legal'), 'HTML')
  assert.equal(await page.inputValue('nav select'), '2')
  assert.equal(await page.locator('li h2').first().innerText(), first)
  await page.locator('li input:not(:checked)').first().check()
  await page.locator('li input:not(:checked)').first().check()
  assert.ok(await boxes.nth(4).isDisabled())
  await page.click('#compare')
  await page.click('[value=mobile-menu]')
  assert.equal(await images.count(), 3)
  await images.evaluateAll(async nodes => Promise.all(nodes.map(node => (node as HTMLImageElement).decode())))
  assert.ok((await images.evaluateAll(nodes => nodes.map(n => n.getAttribute('src')))).every(src => src?.endsWith('/mobile-menu.webp')))
  await page.setViewportSize({ width: 375, height: 750 })
  assert.ok(await page.locator('#columns').evaluate(el => el.scrollWidth > el.clientWidth))
  await page.click('#close')
  await page.click('#clear')
  assert.equal(await page.evaluate(() => document.body.scrollWidth), 375)
  await page.evaluate(() => window.scrollTo(0, 0))
  await trigger.click()
  await options.getByLabel('Carousel').check()
  await page.click('[type=reset]')
  assert.ok(await options.isHidden())
  await page.fill('input[type=search]', 'no match / /')
  assert.equal(await page.innerText('#count'), '0')
  await page.click('[type=reset]')
  await page.waitForSelector('li')
  assert.equal(await page.innerText('#count'), String(data.projects.length))
})
