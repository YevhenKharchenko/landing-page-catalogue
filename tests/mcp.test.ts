import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { test, type TestContext } from 'node:test'
import { Client } from '@modelcontextprotocol/client'
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio'
import type { Project } from '../core/catalogue.ts'

const script = resolve('scripts/mcp.ts')

function assertObject(value: unknown): asserts value is Record<string, unknown> {
  assert.ok(value && typeof value === 'object' && !Array.isArray(value))
}

async function connect(t: TestContext, url = '') {
  const client = new Client({ name: 'catalogue-test', version: '1.0.0' })
  t.after(() => client.close())
  await client.connect(new StdioClientTransport({
    command: process.execPath, args: [script], cwd: tmpdir(), env: { CATALOGUE_URL: url },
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
      components: { accordion: true, carousel: null, 'burger menu': null, 'sticky header': null, cta: null },
    },
  }
}

test('stdio initializes outside the repository with exactly five read-only tools', async t => {
  const client = await connect(t)
  assert.equal(client.getServerVersion()?.name, 'landing-page-catalogue')
  const { tools } = await client.listTools()
  assert.deepEqual(tools.map(tool => tool.name).sort(),
    ['compare_projects', 'get_project', 'get_screenshots', 'match_design', 'search_projects'])
  assert.ok(tools.every(tool => tool.annotations?.readOnlyHint))
  const result = await client.callTool({ name: 'search_projects', arguments: {} })
  assertObject(result.structuredContent)
  assert.ok(Array.isArray(result.structuredContent.projects))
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
  assert.equal(first.total, 12)
  assert.ok(Array.isArray(first.projects) && first.projects.length === 10)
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
  const links = await call('get_screenshots', { name: 'SITE0' })
  assert.deepEqual(links.screenshots, { desktop: base + 'screenshots/fixture/site0/desktop.webp' })
  assert.equal(links.repositoryUrl, fixture(0).repositoryUrl)
  assert.equal(links.deployedUrl, fixture(0).deployedUrl)
  assert.deepEqual((await call('get_project', { name: 'fixture/site0' })).analysis, fixture(0).analysis)
  assert.equal((await call('get_project', { name: 'site11' })).analysis, null)
  const comparison = await call('compare_projects', { names: ['site2', 'site1'] })
  assert.ok(Array.isArray(comparison.projects))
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
