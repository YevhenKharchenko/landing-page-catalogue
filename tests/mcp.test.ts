import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { test, type TestContext } from 'node:test'
import { Client } from '@modelcontextprotocol/client'
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio'
import { currentPrivacyShot, isCatalogue, type Project } from '../core/catalogue.ts'
import { filterProjects, type StructuralFilters } from '../core/browse.ts'
import { searchMetadata } from '../core/search.ts'
import { rankProjects } from '../core/match.ts'
import { parseProfile } from '../core/profile.ts'
import { chromium } from 'playwright'
import { createServer as createViteServer } from 'vite'

const script = resolve('scripts/mcp.ts')

function assertObject(value: unknown): asserts value is Record<string, unknown> {
  assert.ok(value && typeof value === 'object' && !Array.isArray(value))
}

async function connect(t: TestContext, url = '', index = '', sources = '') {
  const client = new Client({ name: 'catalogue-test', version: '1.0.0' })
  t.after(() => client.close())
  await client.connect(new StdioClientTransport({
    command: process.execPath, args: [script], cwd: tmpdir(),
    env: { CATALOGUE_URL: url, CATALOGUE_FINGERPRINTS: index, CATALOGUE_SECTION_SOURCES: sources },
  }))
  return client
}

function fixture(i: number): Project {
  const fullName = 'fixture/site' + i
  const deployedUrl = 'https://example.org/site' + i
  return {
    fullName, deployedUrl, repositoryUrl: 'https://github.com/' + fullName,
    createdAt: '2025-01-01T00:00:00Z', lastIndexedRevision: 'a', indexingStatus: 'indexed',
    legalFormat: i ? 'HTML' : 'PDF',
    legalAnalysis: {
      version: 1, revision: i === 11 ? 'old' : 'a', url: deployedUrl,
      privacy: i === 1 || i === 2 ? { format: 'HTML', url: deployedUrl + '/privacy.html' }
        : i ? null : { format: 'PDF', url: deployedUrl + '/policies.pdf#page=1' },
      terms: { format: 'PDF', url: deployedUrl + '/policies.pdf#page=7' },
      privacyNavigation: i ? 'unknown' : 'not-applicable',
    },
    privacyScreenshots: { desktop: {
      status: 'success', mode: 'viewport-1440x900', revision: i === 2 ? 'old' : 'a',
      url: deployedUrl + '/privacy.html', path: 'screenshots/' + fullName + '/privacy/desktop.webp',
    } },
    screenshots: {
      desktop: { status: 'success', path: 'screenshots/' + fullName + '/desktop.webp', revision: 'a', url: deployedUrl },
      mobile: { status: 'failed', path: null, revision: 'a', url: deployedUrl },
    },
    analysis: {
      ...(i === 0 ? { mobileMenu: { type: 'drawer' as const, direction: 'left' as const, overlay: true } } : {}),
      version: 2, url: deployedUrl, revision: i === 11 ? 'stale' : 'a',
      sections: ['features'], sectionCount: 1, heroLayout: 'split', heroVisualLayout: 'unknown',
      heroBackground: null, ctaCount: null, technologies: ['HTML'], structure: null,
      sectionLayouts: [{ layout: 'card-grid', columns: 3, imagePlacement: null }],
      components: { accordion: true, carousel: null, 'burger menu': null, 'sticky header': i === 0 ? true : null, cta: null },
    },
  }
}

function cli(...args: string[]) {
  return spawnSync(process.execPath, [resolve('scripts/catalogue.ts'), 'search', ...args, '--json'],
    { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 })
}

test('carousel, header, footer and legal filters agree by full name across all web, CLI and MCP pages', async t => {
  const data = JSON.parse(readFileSync('public/data/catalogue.json', 'utf8'))
  assert.ok(isCatalogue(data))
  const client = await connect(t)
  const profile = parseProfile({ schemaVersion: 1, desktopHeader: { composition: 'stacked', cta: false },
    mobileHeader: { floating: false, navigation: 'collapsed' } })
  const ranked = await client.callTool({ name: 'match_design', arguments: { profile } })
  assertObject(ranked.structuredContent)
  const rows = ranked.structuredContent.projects
  assert.ok(Array.isArray(rows))
  assert.deepEqual(rows.map(p => [p.fullName, p.score, p.coverage]),
    rankProjects(data.projects, profile).map(p => [p.fullName, p.score, p.coverage]))
  const server = await createViteServer({ base: '/legal-test/', server: { host: '127.0.0.1', port: 0 } })
  t.after(() => server.close())
  await server.listen()
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.goto(server.resolvedUrls!.local[0])
  const carouselQuery = { carousels: [{ desktop: { state: 'hidden' as const }, mobile: { pagination: 'dots' as const } },
    { role: 'pricing' }] }
  const names = filterProjects(data.projects, carouselQuery).map(p => p.fullName)
  assert.ok(names.length && names.length <= 10)
  const found = cli('--carousel', 'desktop.state=hidden mobile.pagination=dots', '--carousel', 'role=pricing')
  assert.equal(found.status, 0, found.stderr)
  assert.deepEqual(JSON.parse(found.stdout).map((p: Project) => p.fullName), names)
  const response = await client.callTool({ name: 'search_projects', arguments: carouselQuery })
  assertObject(response.structuredContent)
  assert.ok(Array.isArray(response.structuredContent.projects))
  assert.deepEqual(response.structuredContent.projects.map(p => p.fullName), names)
  // The toggle is in the initial HTML. Its handlers are installed after
  // fetching and validating the catalogue, before the first cards render.
  await page.waitForSelector('li input')
  await page.focus('#carousel-toggle')
  await page.keyboard.press('Enter')
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('name')), 'carouselCount')
  await page.keyboard.press('Escape')
  await page.click('#carousel-toggle')
  await page.selectOption('[name="desktop.state"]', 'hidden')
  const advanced = page.locator('#carousel-list fieldset summary')
  assert.ok(await page.isHidden('[name="mobile.pagination"]'))
  await advanced.nth(1).click()
  await page.selectOption('[name="mobile.pagination"]', 'dots')
  await advanced.nth(1).click()
  assert.match(await advanced.nth(1).innerText(), /Mobile advanced.*Pagination dots/)
  assert.equal(await page.innerText('#count'), String(filterProjects(data.projects, {
    carousels: carouselQuery.carousels.slice(0, 1),
  }).length))
  await page.click('#carousel-panel > button')
  const first = page.locator('#carousel-list > details > summary').first()
  assert.match(await first.innerText(), /desktop State hidden.*mobile Pagination dots/)
  await page.locator('[name="role"]').last().selectOption('pricing')
  assert.deepEqual(await page.locator('li input').evaluateAll(nodes => nodes.map(n => (n as HTMLInputElement).value)), names)
  await page.setViewportSize({ width: 320, height: 640 })
  await page.click('#filters')
  await page.click('#carousel-toggle')
  await first.click()
  await advanced.nth(1).click()
  assert.equal(await page.inputValue('[name="mobile.pagination"]'), 'dots')
  assert.equal(await page.locator('[name="role"]').last().inputValue(), 'pricing')
  assert.ok(await page.locator('#filter-body').evaluate(el => el.scrollWidth <= el.clientWidth))
  await page.click('#show-results')
  await page.click('#clear-filters')
  await page.waitForSelector('#chips button', { state: 'detached' })
  assert.equal(await page.locator('#carousel-list > details').count(), 1)
  assert.equal(await page.locator('#carousel-list fieldset details[open]').count(), 0)
  await page.setViewportSize({ width: 1440, height: 900 })
  for (const filters of [
    { desktopFooter: { composition: 'multi-column' } },
    { mobileFooter: { legalLayout: 'wrapped' } },
    { desktopFooter: { legalLinkCount: 4, hasCTA: false }, mobileFooter: { logoPosition: 'center' } },
    { desktopFooter: { hasStoreBadge: true, hasSocialLinks: false }, mobileFooter: { copyrightPlacement: 'bottom' },
      mobileHeader: { navigation: 'collapsed' }, privacyFormat: 'HTML' },
    { desktopFooter: { hasSocialLinks: true } },
    { mobileFooter: { hasContact: true, legalAlignment: 'center', copyrightAlignment: 'center' } },
    { desktopHeader: { composition: 'stacked' } },
    { mobileHeader: { floating: true } },
    { mobileHeader: { backdropBlur: true }, mobileMenuType: 'fullscreen' },
    { desktopHeader: { navigation: 'horizontal', navigationAlignment: 'center', cta: true },
      mobileHeader: { logoPosition: 'left', navigation: 'collapsed' } },
    { desktopHeader: { background: 'transparent', backgroundChanged: true, backdropBlur: false },
      mobileHeader: { cta: false }, privacyFormat: 'HTML' },
    { privacyNavigation: 'full' }, { privacyNavigation: 'return-only' }, { privacyNavigation: 'not-applicable' },
    { privacyFormat: 'PDF', legalFormat: 'Mixed' }, { privacyFormat: 'PDF', legalFormat: 'PDF' },
    { privacyFormat: 'HTML', privacyNavigation: 'return-only', mobileMenuType: 'fullscreen' },
    { privacyFormat: 'PDF', privacyNavigation: 'full' },
  ] as const) {
    const { legalFormat, privacyFormat, privacyNavigation, mobileMenuType } = {
      legalFormat: '', privacyFormat: '', privacyNavigation: '', mobileMenuType: '', ...filters,
    }
    const expected: string[] = filterProjects(data.projects, { ...filters, legal: legalFormat }).map(p => p.fullName)
    const args = Object.entries(filters).flatMap(([k, v]) => ['--' + k.replace(/[A-Z]/g, c => '-' + c.toLowerCase()),
      typeof v === 'object' ? Object.entries(v).map(([key, value]) => key + '=' + value).join(' ') : String(v)])
    const output = cli(...args)
    assert.equal(output.status, 0, output.stderr)
    assert.deepEqual(JSON.parse(output.stdout).map((p: Project) => p.fullName), expected)
    const found: string[] = []
    do {
      const response = await client.callTool({ name: 'search_projects', arguments: { ...filters, offset: found.length } })
      const result = response.structuredContent
      assertObject(result)
      assert.equal(result.total, expected.length)
      assert.ok(Array.isArray(result.projects))
      assert.equal(result.projects.length, Math.min(10, expected.length - found.length))
      found.push(...result.projects.map(p => p.fullName))
    } while (found.length < expected.length)
    assert.deepEqual(found, expected)
    await page.locator('#header-options select, #footer-options select').evaluateAll(nodes => {
      for (const el of nodes as HTMLSelectElement[]) el.value = ''
    })
    for (const [name, row] of Object.entries(filters)) {
      if (typeof row !== 'object') continue
      const area = name.endsWith('Footer') ? 'footer' : 'header'
      if (await page.locator('#' + area + '-options').isHidden()) await page.click('#' + area + '-toggle')
      for (const [key, value] of Object.entries(row)) {
        await page.selectOption('#' + name.replace(/Header|Footer/, '-' + area + '-') + key, String(value))
      }
    }
    await page.click('#menu-toggle')
    await page.selectOption('#mobile-menu-type', mobileMenuType)
    await page.click('#more-toggle')
    await page.selectOption('#legal', legalFormat)
    await page.selectOption('#privacy-format', privacyFormat)
    await page.selectOption('#privacy-navigation', privacyNavigation)
    await page.click('h1')
    assert.equal(await page.innerText('#count'), String(expected.length))
    const web: string[] = []
    do {
      web.push(...await page.locator('li input').evaluateAll(nodes => nodes.map(n => (n as HTMLInputElement).value)))
      const next = page.getByRole('button', { name: 'Next', exact: true })
      if (!await next.count() || await next.isDisabled()) break
      await next.click()
    } while (true)
    assert.deepEqual(web, expected)
  }
  await page.setViewportSize({ width: 320, height: 640 })
  await page.click('#filters')
  await page.click('#more-toggle')
  assert.ok(await page.getByRole('group', { name: 'Legal pages' }).isVisible())
  await page.selectOption('#privacy-navigation', 'not-applicable')
  const pdf = filterProjects(data.projects, { privacyFormat: 'PDF' })
  assert.equal(await page.innerText('#show-results'), 'Show ' + pdf.length + (pdf.length === 1 ? ' project' : ' projects'))
  await page.click('#show-results')
  await page.getByRole('button', { name: /Remove Privacy navigation/ }).click()
  assert.equal(await page.inputValue('#privacy-navigation'), '')
  assert.equal(await page.inputValue('#privacy-format'), 'PDF')
  assert.equal(await page.innerText('#filters'), 'Filters (1)')
  await page.click('#clear-filters')
  await page.waitForSelector('#chips button', { state: 'detached' })
  assert.equal(await page.inputValue('#privacy-format'), '')
  await page.click('#filters')
  await page.click('#header-toggle')
  await page.selectOption('#desktop-header-composition', 'stacked')
  await page.selectOption('#mobile-header-backgroundChanged', 'false')
  await page.click('#show-results')
  await page.getByRole('button', { name: /Remove Mobile background changes/ }).click()
  assert.equal(await page.innerText('#filters'), 'Filters (1)')
  await page.click('#filters')
  await page.click('#footer-toggle')
  assert.equal(await page.locator('#footer-options select').count(), 26)
  assert.equal(await page.locator('#mobile-footer-composition option[value="single-row"], #desktop-footer-legalLayout option[value="wrapped"], #mobile-footer-logoPosition option[value="right"]').count(), 0)
  await page.selectOption('#desktop-footer-legalLinkCount', '3')
  await page.selectOption('#mobile-footer-hasCTA', 'false')
  await page.click('#show-results')
  await page.getByRole('button', { name: /Remove Mobile footer cta/ }).click()
  assert.equal(await page.inputValue('#mobile-footer-hasCTA'), '')
  for (const width of [320, 700, 701, 1024, 1440]) {
    await page.setViewportSize({ width, height: 680 })
    assert.equal(await page.inputValue('#desktop-header-composition'), 'stacked')
    assert.equal(await page.inputValue('#desktop-footer-legalLinkCount'), '3')
    if (width > 700) {
      await page.click('#header-toggle')
      const panel = await page.locator('#header-options').boundingBox()
      assert.ok(panel && panel.x >= 0 && panel.x + panel.width <= width)
      await page.click('#footer-toggle')
      const footer = await page.locator('#footer-options').boundingBox()
      assert.ok(footer && footer.x >= 0 && footer.x + footer.width <= width)
      await page.click('h1')
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  await page.click('#clear-filters')
  await page.waitForSelector('#chips button', { state: 'detached' })
  assert.equal(await page.inputValue('#desktop-header-composition'), '')
  assert.equal(await page.inputValue('#desktop-footer-legalLinkCount'), '')
  await page.locator('li input').nth(0).check()
  await page.locator('li input').nth(1).check()
  await page.click('#compare')
  assert.equal(await page.locator('#columns summary').count(), 4)
  await page.locator('#columns summary').filter({ hasText: 'Footer details' }).first().click()
  assert.match(await page.innerText('#columns'), /Legal link count/)
})

test('carousel and footer profiles give identical scores and ranking across core, CLI and MCP', async t => {
  const data = JSON.parse(readFileSync('public/data/catalogue.json', 'utf8'))
  assert.ok(isCatalogue(data))
  const client = await connect(t)
  const dir = await mkdtemp(resolve(tmpdir(), 'footer-profile-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const file = resolve(dir, 'profile.json')
  for (const profile of [
    { schemaVersion: 1, sections: [{ purpose: 'features', layout: 'card-grid', columns: 2 }],
      carousels: [{ role: 'features', desktop: { state: 'static' }, mobile: { state: 'interactive' } }] },
    { schemaVersion: 1, carousels: [{ role: 'gallery', mobile: { centered: true, swipe: true } }], carouselCount: 2 },
    { schemaVersion: 1, desktopFooter: { hasContact: true, navigation: 'vertical' },
      mobileFooter: { legalLayout: 'vertical', legalLinkCount: 3, hasStoreBadge: false } },
    { schemaVersion: 1, desktopHeader: { cta: false }, heroLayout: 'split', desktopFooter: { hasCTA: true, hasStoreBadge: true },
      mobileFooter: { hasCTA: true, copyrightPlacement: 'bottom', copyrightAlignment: 'center' } },
  ]) {
    const expected = rankProjects(data.projects, parseProfile(profile))
    await writeFile(file, JSON.stringify(profile))
    const cli = spawnSync(process.execPath, ['scripts/catalogue.ts', 'match', file, '--json'], { encoding: 'utf8' })
    assert.equal(cli.status, 0, cli.stderr)
    assert.deepEqual(JSON.parse(cli.stdout), expected)
    const response = await client.callTool({ name: 'match_design', arguments: { profile } })
    assertObject(response.structuredContent)
    const rows = response.structuredContent.projects
    assert.ok(Array.isArray(rows))
    assert.deepEqual(rows.map(p => [p.fullName, p.score, p.coverage]),
      expected.map(p => [p.fullName, p.score, p.coverage]))
  }
})

test('shared filters, CLI and all MCP pages return the same projects', async t => {
  const client = await connect(t)
  const data = JSON.parse(readFileSync('public/data/catalogue.json', 'utf8'))
  assert.ok(isCatalogue(data))
  const { projects } = data
  const names = (items: { fullName: string }[]) => items.map(p => p.fullName).sort()
  async function compare(filters: StructuralFilters, args: string[], combined = false) {
    const query = combined ? 'carousel' : undefined
    const mobileMenuType = combined ? 'fullscreen' : undefined
    const expected = names(filterProjects(query ? searchMetadata(projects, query) : projects,
      { ...filters, mobileMenuType }))
    const output = cli(...args, ...(combined ? ['carousel', '--mobile-menu-type', 'fullscreen'] : []))
    assert.equal(output.status, 0, output.stderr)
    assert.deepEqual(names(JSON.parse(output.stdout)), expected)
    const found: string[] = []
    do {
      const response = await client.callTool({ name: 'search_projects', arguments: {
        ...filters, query, mobileMenuType, offset: found.length, limit: 10,
      } })
      assert.ok(!response.isError, JSON.stringify(response.content))
      const page = response.structuredContent
      assertObject(page)
      assert.equal(page.total, expected.length)
      assert.equal(page.offset, found.length)
      assert.ok(Array.isArray(page.projects))
      assert.equal(page.projects.length, Math.min(10, expected.length - found.length))
      found.push(...names(page.projects))
    } while (found.length < expected.length)
    assert.deepEqual(found.sort(), expected)
  }
  for (const purpose of [undefined, 'features', 'about', 'testimonials', 'gallery', 'hero'] as const) {
    await compare({ sectionConstraints: [{ gridColumns: [3], purposes: purpose ? [purpose] : undefined }] },
      ['--section', 'gridColumns=3' + (purpose ? ' purposes=' + purpose : '')])
  }
  await compare({ sectionConstraints: [{ gridColumns: [2], purposes: ['features'] }] },
    ['--section', 'gridColumns=2 purposes=features'])
  await compare({ sectionConstraints: [{ layouts: ['card-grid'] }, { gridColumns: [3] }] },
    ['--section', 'layouts=card-grid', '--section', 'gridColumns=3'])
  await compare({ sectionConstraints: [
    { purposes: ['features', 'about'], gridColumns: [3, 4] },
    { layouts: ['split-text-image'], imagePlacements: ['left', 'right'] },
  ], minSectionCount: 6, maxSectionCount: 9 }, [
    '--section', 'purposes=features,about gridColumns=3,4', '--section', 'layouts=split-text-image imagePlacements=left,right',
    '--min-sections', '6', '--max-sections', '9',
  ])
  await compare({ sectionConstraints: [{ gridColumns: [3] }], minSectionCount: 7, maxSectionCount: 7 },
    ['--section', 'gridColumns=3', '--min-sections', '7', '--max-sections', '7'], true)
  await compare({ sectionConstraints: [{ layouts: ['card-grid'] }, { layouts: ['accordion'] }] },
    ['--section', 'layouts=card-grid', '--section', 'layouts=accordion'], true)
})

test('search rejects malformed sections, invalid numbers, and ambiguous options', async t => {
  const client = await connect(t)
  for (const args of [
    { sectionConstraints: '[]' }, { sectionConstraints: [] }, { sectionConstraints: [{}] },
    { sectionConstraints: [{ layout: 'card-grid' }] }, { sectionConstraints: [{ gridColumns: ['3'] }] },
    { sectionConstraints: [{ imagePlacements: [] }] }, { sectionConstraints: [{ purposes: ['footer'] }] },
    { sectionConstraints: [{ layouts: ['carousel'], gridColumns: [3] }] },
    { minSectionCount: -1 }, { maxSectionCount: 1.5 }, { minSectionCount: 8, maxSectionCount: 7 },
    { components: [] }, { components: ['carousel', 'carousel'] }, { components: ['invalid'] },
  ]) {
    const response = await client.callTool({ name: 'search_projects', arguments: args })
    assert.equal(response.isError, true, JSON.stringify(args))
    assert.match(JSON.stringify(response.content), /sectionConstraints|SectionCount|components/)
  }
  for (const args of [
    ['--section', 'layouts'], ['--section', 'layout=grid'], ['--section', 'purposes=footer'],
    ['--section', 'gridColumns=0'], ['--section', 'gridColumns=3.5'], ['--section', 'layouts=carousel gridColumns=2'],
    ['--section', 'layouts=carousel layouts=accordion'], ['--section', 'imagePlacements=left,'],
    ['--min-sections', '8', '--max-sections', '7'], ['--min-sections', '1e2'],
    ['--max-sections', '3', '--max-sections', '4'], ['--section'], ['--sections', 'features'],
  ]) {
    const result = cli(...args)
    assert.equal(result.status, 1, args.join(' '))
    assert.match(result.stderr, /section|SectionCount|gridColumns/i)
    assert.equal(result.stdout, '')
  }
})

test('section matching over stdio ranks individual sections with public data alone', async t => {
  const client = await connect(t, '', '', resolve(tmpdir(), 'missing-section-index-' + process.pid))
  const call = (args: Record<string, unknown>) => client.callTool({ name: 'match_sections', arguments: args })
  for (const args of [{}, { criteria: {} }, { criteria: { desktop: {} } },
    { criteria: { columns: 0 } }, { criteria: { mobile: { leftGutter: -1 } } },
    { criteria: { layout: 'grid' } }, { criteria: { purpose: 'features' }, limit: 11 }]) {
    assert.ok((await call(args)).isError)
  }
  for (const criteria of [
    { purpose: 'features', layout: 'card-grid', columns: 3 },
    { layout: 'card-grid', columns: 2, desktop: { carousel: { state: 'static' } },
      mobile: { carousel: { state: 'interactive' } } },
    { layout: 'split-text-image', imagePlacement: 'right', desktop: { width: 1120 } },
  ]) {
    const reply = await call({ criteria })
    assertObject(reply.structuredContent)
    const rows = reply.structuredContent.sections
    assert.ok(Array.isArray(rows) && rows.length === 5)
    assert.equal(rows[0].score, 100)
    assert.equal(rows[0].coverage, 100)
    assert.equal(rows[0].source, undefined)
    assert.ok(rows[0].repositoryUrl && rows[0].deployedUrl && rows[0].screenshots.desktop)
    assert.deepEqual(reply.content, [{ type: 'text', text: JSON.stringify(reply.structuredContent) }])
    if (criteria.columns === 2) assert.ok(rows.some(r => r.fullName.endsWith('/digitalplain')
      && r.sectionIndex === 1 && r.matches.includes('mobile.carousel.state')))
  }
})

test('private section references enrich SDK results without affecting ranking or fallback', async t => {
  const dir = await mkdtemp(resolve(tmpdir(), 'section-index-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const file = resolve(dir, 'private.json')
  const client = await connect(t, '', '', file)
  const query = async () => {
    const reply = await client.callTool({ name: 'match_sections', arguments: {
      criteria: { purpose: 'features', layout: 'card-grid', columns: 2 },
    } })
    assertObject(reply.structuredContent)
    const rows = reply.structuredContent.sections
    assert.ok(Array.isArray(rows))
    assert.deepEqual(reply.content, [{ type: 'text', text: JSON.stringify(reply.structuredContent) }])
    return rows
  }
  const baseline = await query()
  const first = baseline[0]
  assert.equal(first.source, undefined)
  const projects: Project[] = JSON.parse(readFileSync('public/data/catalogue.json', 'utf8')).projects
  const p = projects.find(p => p.fullName === first.fullName)!
  const html = [{ path: 'src/partials/cards.html', line: 5, endLine: 17 }]
  const section = { sectionIndex: first.sectionIndex, purpose: first.purpose, id: first.id,
    state: 'partial', html, styles: [], scripts: [], assets: [], issues: ['stylesheet'] }
  const record = { fullName: p.fullName, revision: p.lastIndexedRevision, url: p.deployedUrl,
    sections: [section], issues: [] }
  const snapshot = (project: unknown) => JSON.stringify({ schemaVersion: 1, projects: [project], failed: [] })
  await writeFile(file, snapshot(record))
  const enriched = await query()
  assert.deepEqual(enriched[0].source, { state: 'partial', html, styles: [], scripts: [], assets: [], assetCount: 0 })
  delete enriched[0].source
  assert.deepEqual(enriched, baseline)
  for (const invalid of ['{', snapshot({ ...record, revision: 'old' }), snapshot({ ...record,
    sections: [{ ...section, assets: ['../private.json'] }] })]) {
    await writeFile(file, invalid)
    assert.deepEqual(await query(), baseline)
  }
})

test('stdio initializes outside the repository with eight read-only tools', async t => {
  const client = await connect(t)
  assert.equal(client.getServerVersion()?.name, 'landing-page-catalogue')
  const { tools } = await client.listTools()
  assert.deepEqual(tools.map(tool => tool.name).sort(),
    ['compare_projects', 'get_project', 'get_screenshots', 'match_design', 'match_implementation', 'match_sections', 'match_visual_family', 'search_projects'])
  assert.ok(tools.every(tool => tool.annotations?.readOnlyHint))
  const result = await client.callTool({ name: 'search_projects', arguments: {} })
  assertObject(result.structuredContent)
  assert.ok(Array.isArray(result.structuredContent.projects))
  const data = JSON.parse(readFileSync('public/data/catalogue.json', 'utf8'))
  assert.ok(isCatalogue(data))
  const p = data.projects.find(currentPrivacyShot)
  if (p) {
    const shots = await client.callTool({ name: 'get_screenshots', arguments: { name: p.fullName } })
    assertObject(shots.structuredContent)
    assertObject(shots.structuredContent.screenshots)
    assert.equal(shots.structuredContent.screenshots.privacy, pathToFileURL(resolve('public', currentPrivacyShot(p)!.path!)).href)
  }
})

test('similarity tools validate requests and isolate private index errors', async t => {
  const dir = await mkdtemp(resolve(tmpdir(), 'catalogue-index-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const index = resolve(dir, 'snapshot.json')
  const client = await connect(t, '', index)
  const data = JSON.parse(readFileSync('public/data/catalogue.json', 'utf8'))
  assert.ok(isCatalogue(data))
  const raw = 'a'.repeat(64)
  const missing = { state: 'absent', files: [] }
  const records = data.projects.slice(0, 8).map((p, i) => ({
    fullName: p.fullName, revision: i === 7 ? 'stale' : p.lastIndexedRevision, state: 'present',
    implementation: {
      header: { state: 'present', files: [{ path: 'header.js', state: 'present', raw }] },
      footer: missing, menu: missing, faq: missing, privacy: missing,
      carousels: { state: 'absent', instances: [] },
    },
  }))
  const name = records[0].fullName
  const call = (args: Record<string, unknown>) => client.callTool({ name: 'match_implementation', arguments: args })
  for (const bad of [null, '{', '{"schemaVersion":2,"projects":[]}', '{"schemaVersion":1,"projects":[{}]}']) {
    if (bad) await writeFile(index, bad)
    assert.ok((await call({ name })).isError)
  }
  const profile = { schemaVersion: 1, mobileMenuType: 'fullscreen', desktopHeader: { logoPosition: 'left' },
    mobileFooter: { composition: 'stacked' }, sections: [{ purpose: 'hero' }] }
  const visual = (args: Record<string, unknown>) => client.callTool({ name: 'match_visual_family', arguments: args })
  for (const args of [{ profile: { schemaVersion: 1 } }, { profile, limit: 11 }, { profile, extra: true }]) {
    assert.ok((await visual(args)).isError)
  }
  const response = await visual({ profile })
  assertObject(response.structuredContent)
  assert.ok(Array.isArray(response.structuredContent.projects) && response.structuredContent.projects.length === 5)
  await writeFile(index, JSON.stringify({ schemaVersion: 1, projects: records }))
  for (const args of [{ name: records[7].fullName }, { name, limit: 0 }, { name, path: index }]) {
    assert.ok((await call(args)).isError)
  }
  const result = await call({ name })
  assertObject(result.structuredContent)
  assert.equal(result.structuredContent.excluded, 1)
  const rows = result.structuredContent.projects
  assert.ok(Array.isArray(rows) && rows.length === 5)
  assert.ok(rows.every(r => r.fullName !== name && r.fullName !== records[7].fullName))
  assert.ok(!JSON.stringify(result.content).includes(raw))
})

test('similarity MCP rankings agree with experimental CLI calibration examples', async t => {
  const client = await connect(t)
  const dir = await mkdtemp(resolve(tmpdir(), 'catalogue-profile-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const file = resolve(dir, 'design.json')
  const profile = { schemaVersion: 1, components: ['cta'], sections: [
    { purpose: 'hero' }, { layout: 'card-grid', columns: 2 }, { layout: 'card-grid', columns: 3 },
    { purpose: 'testimonials', layout: 'card-grid', columns: 3 }, { purpose: 'faq' },
  ] }
  await writeFile(file, JSON.stringify(profile))
  const check = async (mode: string, value: string) => {
    const cli = spawnSync(process.execPath, ['scripts/similarity-cli.ts', mode, value],
      { encoding: 'utf8', env: { ...process.env, CATALOGUE_FINGERPRINTS: '' } })
    assert.equal(cli.status, 0, cli.stderr)
    const visual = mode === 'design'
    const r = await client.callTool({ name: visual ? 'match_visual_family' : 'match_implementation',
      arguments: visual ? { profile, limit: 3 } : { name: value, limit: 3 } })
    assertObject(r.structuredContent)
    assert.deepEqual(r.content, [{ type: 'text', text: JSON.stringify(r.structuredContent) }])
    const rows = r.structuredContent.projects
    assert.ok(Array.isArray(rows) && rows.length === 3)
    const scores = (x: { fullName: string, score: number, coverage: number }) => [x.fullName, x.score, x.coverage]
    assert.deepEqual(rows.map(scores), JSON.parse(cli.stdout).slice(0, 3).map(scores))
    assert.doesNotMatch(JSON.stringify(rows), /[a-f0-9]{64}/)
  }
  await check('design', file)
  if (process.env.CATALOGUE_CALIBRATION === '1') {
    for (const name of ['digitalplain', 'brightcanvas', 'wideharborcrest']) await check('source', name)
  }
})

test('remote stdio tools reuse one validated snapshot, preserve subpaths and reject bad inputs', async t => {
  const requests: string[] = []
  const server = createServer((req, res) => {
    requests.push(req.url!)
    res.end(JSON.stringify({ schemaVersion: 1, projects: Array.from({ length: 12 }, (_, i) => fixture(i)) }))
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => { server.close() })
  const address = server.address()
  assert.ok(address && typeof address === 'object')
  const base = 'http://127.0.0.1:' + address.port + '/nested/catalogue/'
  const client = await connect(t, base + 'data/catalogue.json')
  async function call(name: string, args: Record<string, unknown>) {
    const r = await client.callTool({ name, arguments: args })
    assert.ok(!r.isError && r.structuredContent, JSON.stringify(r.content))
    assert.deepEqual(r.content, [{ type: 'text', text: JSON.stringify(r.structuredContent) }])
    assertObject(r.structuredContent)
    return r.structuredContent
  }
  const first = await call('search_projects', {})
  const blocks = await call('match_sections', { criteria: { purpose: 'features' }, limit: 10 })
  assert.ok(Array.isArray(blocks.sections) && blocks.sections.length === 10)
  assert.equal(blocks.sections[0].screenshots.desktop, base + 'screenshots/fixture/site0/desktop.webp')
  assert.equal(blocks.sections[0].screenshots.mobile, undefined)
  assert.equal(first.total, 12)
  assert.ok(Array.isArray(first.projects) && first.projects.length === 10)
  const pdf = await call('search_projects', { privacyFormat: 'PDF', privacyNavigation: 'not-applicable' })
  assert.ok(Array.isArray(pdf.projects) && pdf.projects.length === 1)
  assert.equal(pdf.projects[0].termsUrl, 'https://example.org/site0/policies.pdf#page=7')
  assert.equal((await call('get_project', { name: 'site11' })).legalAnalysis, null)
  const pair = await call('compare_projects', { names: ['site0', 'site11'] })
  assert.ok(Array.isArray(pair.projects))
  assert.equal(pair.projects[0].privacyUrl, 'https://example.org/site0/policies.pdf#page=1')
  assert.equal(pair.projects[1].termsUrl, null)
  const legalRank = await call('match_design', { profile: {
    schemaVersion: 1, legalFormat: 'PDF', privacyFormat: 'PDF', privacyNavigation: 'not-applicable',
  } })
  assert.ok(Array.isArray(legalRank.projects))
  assert.deepEqual(legalRank.projects.map(p => p.matches), [['privacyFormat'], [], []])
  const privacyUrl = base + 'screenshots/fixture/site1/privacy/desktop.webp'
  for (const tool of ['get_screenshots', 'get_project']) {
    const current = await call(tool, { name: 'site1' })
    assertObject(current.screenshots)
    assert.equal(current.screenshots.privacy, privacyUrl)
    const stale = await call(tool, { name: 'site2' })
    assertObject(stale.screenshots)
    assert.equal(stale.screenshots.privacy, undefined)
    assert.equal(stale.privacyScreenshots, undefined)
  }
  const html = await call('search_projects', { privacyFormat: 'HTML' })
  assert.ok(Array.isArray(html.projects))
  assert.equal(html.projects[0].screenshots.privacy, privacyUrl)
  assert.equal(legalRank.projects.find(p => p.fullName === 'fixture/site1').screenshots.privacy, privacyUrl)
  const drawers = await call('search_projects', { mobileMenuType: 'drawer' })
  assert.equal(drawers.total, 1)
  assert.ok(Array.isArray(drawers.projects) && drawers.projects[0].mobileMenuType === 'drawer')
  assert.equal((await call('search_projects', { mobileMenuBackdrop: true, mobileMenuDirection: 'left' })).total, 1)
  for (const [status, count] of Object.entries({ present: 1, absent: 0, unknown: 11, 'not-applicable': 0 })) {
    assert.equal((await call('search_projects', { mobileMenuBackdrop: status })).total, count)
  }
  assert.equal((await call('search_projects', { mobileMenuHeaderVisible: false })).total, 0)
  const menuRank = await call('match_design', { profile: { schemaVersion: 1, mobileMenuType: 'drawer', mobileMenuBackdrop: true, mobileMenuDirection: 'left' } })
  assert.ok(Array.isArray(menuRank.projects) && menuRank.projects.length === 1 && menuRank.projects[0].score === 100)
  const more = await call('search_projects', { offset: 10 })
  assert.ok(Array.isArray(more.projects) && more.projects.length === 2)
  const filtered = await call('search_projects', { query: 'three-column card grids', legalFormat: 'PDF',
    component: 'accordion', year: '2025', heroLayout: 'split', limit: 1 })
  assert.equal(filtered.total, 1)
  assert.equal((await call('search_projects', { components: ['accordion'] })).total, 11)
  assert.equal((await call('search_projects', { component: 'accordion' })).total, 11)
  const combined = await call('search_projects', { components: ['accordion', 'sticky header'],
    sectionConstraints: [{ purposes: ['features'], gridColumns: [3] }], minSectionCount: 1, maxSectionCount: 1 })
  assert.equal(combined.total, 1)
  assert.ok(Array.isArray(combined.projects) && combined.projects[0].fullName === 'fixture/site0')
  assert.equal((await call('search_projects', { components: ['accordion', 'carousel'] })).total, 0)
  assert.equal((await call('search_projects', { component: 'carousel', components: ['accordion'] })).total, 0)
  assert.equal((await call('search_projects', { component: 'accordion', components: ['carousel'] })).total, 0)
  const links = await call('get_screenshots', { name: 'SITE0' })
  assert.deepEqual(links.screenshots, { desktop: base + 'screenshots/fixture/site0/desktop.webp' })
  assert.equal(links.repositoryUrl, fixture(0).repositoryUrl)
  assert.equal(links.deployedUrl, fixture(0).deployedUrl)
  assert.deepEqual((await call('get_project', { name: 'fixture/site0' })).analysis, fixture(0).analysis)
  assert.equal((await call('get_project', { name: 'site11' })).analysis, null)
  const comparison = await call('compare_projects', { names: ['site2', 'site1'] })
  assert.ok(Array.isArray(comparison.projects))
  assert.equal(comparison.projects[0].screenshots.privacy, undefined)
  assert.equal(comparison.projects[1].screenshots.privacy, privacyUrl)
  assert.deepEqual(comparison.projects.map(p => p.fullName), ['fixture/site2', 'fixture/site1'])
  const ranked = await call('match_design', { profile: { schemaVersion: 1, sourceProject: 'fixture/site0',
    sections: [{ layout: 'card-grid', columns: 3 }] } })
  assert.ok(Array.isArray(ranked.projects) && ranked.projects.length === 10)
  assert.ok(ranked.projects.every(p => p.score === 100 && p.fullName !== 'fixture/site0' && p.screenshots.desktop))
  for (const [name, args] of Object.entries({
    search_projects: { limit: 11 }, get_project: { name: 'missing' }, get_screenshots: { name: '../file' },
    compare_projects: { names: ['site0', 'fixture/site0'] }, match_design: { profile: { schemaVersion: 1 } },
  })) {
    const r = await client.callTool({ name, arguments: args })
    assert.equal(r.isError, true, name)
  }
  assert.deepEqual(requests, ['/nested/catalogue/data/catalogue.json'])
})

test('startup errors only go to stderr', () => {
  const result = spawnSync(process.execPath, [script], {
    env: { ...process.env, CATALOGUE_URL: 'file:///invalid' }, encoding: 'utf8',
  })
  assert.equal(result.status, 1)
  assert.equal(result.stdout, '')
  assert.match(result.stderr, /CATALOGUE_URL/)
})
