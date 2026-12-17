import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { Octokit } from '@octokit/rest'
import { classify, setOverride } from '../core/classification.ts'
import { inspectHtml, inspectTree, legalDocument } from '../core/evidence.ts'
import { inspect } from '../scripts/inspect.ts'
import type { Repository } from '../scripts/discovery.ts'

const config = { schemaVersion: 1 as const, sourceAccount: 'fixture', include: [], exclude: [] }
const repo: Repository = {
  fullName: 'fixture/sample', repositoryUrl: 'https://github.com/fixture/sample',
  createdAt: '2020-01-01T00:00:00Z', deployedUrl: 'https://fixture.github.io/sample/',
  hasPages: true, defaultBranch: 'main', pushedAt: '2024-01-01T00:00:00Z', updatedAt: null,
  language: null, archived: false, fork: false, description: null, homepage: null, urlSource: null,
}
const layout = '<section></section><section></section><footer></footer>'
const page = inspectHtml(layout + '<a href="docs/policies.PDF#page=7">Terms</a>')

test('legal links include mixed files and exclude placeholders and commented markup', () => {
  const html = inspectHtml(`
    <a href="">Privacy</a><a href="#">Terms</a>
    <!-- <a href="cookies.html">Cookies</a> -->
    <a href="./legal/Terms_of-Use.HTML?v=1">Read</a>
    <a href="assets/all.pdf#page=2">Privacy Policy</a>`)
  assert.deepEqual(html.links, ['./legal/Terms_of-Use.HTML?v=1', 'assets/all.pdf#page=2'])
  assert.ok(legalDocument('src/privacy/index.htm'))
  assert.ok(!legalDocument('src/partials/privacy.js'))
})

test('one legal document suffices regardless of age, and missing evidence stays uncertain', () => {
  assert.equal(classify(repo, { page, errors: [] }, config).decision, 'accepted')
  const tree = inspectTree(['src/index.html', 'public/cookies.PDF'], 'sha')
  assert.equal(classify(repo, { tree, page: inspectHtml(layout), errors: [] }, config).decision, 'accepted')
  assert.equal(classify(repo, { page: inspectHtml(layout), errors: [] }, config).decision, 'needs review')
  assert.equal(classify(repo, { errors: ['timeout'] }, config).decision, 'needs review')
  assert.equal(classify({ ...repo, hasPages: false }, { page, errors: [] }, config).decision, 'rejected')
})

test('a Vite starter requires corroborating evidence, not just a modular layout', () => {
  const template = inspectHtml('<title>New App Template</title><section></section>')
  const files = ['src/index.html', ...['header', 'hero', 'about', 'vite-promo'].map(n => 'src/partials/' + n + '.html')]
  const tree = inspectTree(files, 'sha')
  const evidence = { page: template, tree, errors: [] }
  assert.equal(classify(repo, evidence, config).decision, 'rejected')
  assert.equal(classify(repo, { ...evidence, tree: { ...tree, vitePromo: false } }, config).decision, 'needs review')
  assert.equal(classify(repo, { ...evidence, page }, config).decision, 'accepted')
})

test('manual decisions replace opposing overrides and survive reclassification', () => {
  const exclude = setOverride(config, 'FIXTURE/sample', 'remove')
  assert.equal(classify(repo, { page, errors: [] }, exclude).decision, 'rejected')
  const include = setOverride(exclude, repo.fullName, 'add')
  assert.deepEqual(include.exclude, [])
  assert.equal(classify(repo, { errors: [] }, include).decision, 'accepted')
})

test('recursive Octokit tree inspection caches successes and refreshes on push', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'catalogue-tree-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const path = join(dir, 'cache.json')
  let calls = 0
  const client = new Octokit({ request: { fetch: async (url: string) => {
    calls++
    assert.match(url, /repos\/fixture\/sample\/git\/trees\/main\?recursive=1/)
    return Response.json({ sha: 'revision', truncated: false,
      tree: [{ type: 'blob', path: 'src/terms.html' }] })
  } } })
  const source = { ...repo, deployedUrl: null }
  const result = await inspect([source], client, path)
  assert.deepEqual(result.get(repo.fullName)?.tree?.legalFiles, ['src/terms.html'])
  await inspect([source], client, path)
  assert.equal(calls, 1)
  await inspect([{ ...source, pushedAt: '2025-01-01T00:00:00Z' }], client, path)
  assert.equal(calls, 2)
})

test('CLI updates local files idempotently and rejects unknown repositories', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'catalogue-cli-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await mkdir(join(dir, 'discovery'))
  await mkdir(join(dir, 'public/data'), { recursive: true })
  const data = join(dir, 'public/data/catalogue.json')
  const settings = join(dir, 'catalogue.config.json')
  await writeFile(settings, JSON.stringify(config))
  await writeFile(data, JSON.stringify({ schemaVersion: 1, projects: [] }))
  await writeFile(join(dir, 'discovery/repositories.json'), JSON.stringify({
    schemaVersion: 1, listingComplete: true, sourceAccount: 'fixture',
    summary: { totalRepositories: 1 }, failures: [], repositories: [repo],
  }))
  const run = (action: string, name = 'sample') => execFileSync(process.execPath,
    [resolve('scripts/catalogue.ts'), action, name], { cwd: dir, stdio: 'pipe' })
  run('add')
  run('add', 'FIXTURE/Sample')
  assert.equal(JSON.parse(await readFile(data, 'utf8')).projects.length, 1)
  assert.deepEqual(JSON.parse(await readFile(settings, 'utf8')).include, [repo.fullName])
  run('remove')
  run('remove')
  assert.deepEqual(JSON.parse(await readFile(data, 'utf8')).projects, [])
  assert.deepEqual(JSON.parse(await readFile(settings, 'utf8')).exclude, [repo.fullName])
  assert.throws(() => run('add', 'unknown'))
})
