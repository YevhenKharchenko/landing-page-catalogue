import { test, type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { tmpdir } from 'node:os'
import { currentAnalysis, mobileMenuVersion } from '../core/analysis.ts'

async function fixture(t: TestContext) {
  const dir = await mkdtemp(join(tmpdir(), 'catalogue-sync-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const config = join(dir, 'catalogue.config.json')
  const data = join(dir, 'public/data/catalogue.json')
  const desktop = join(dir, 'public/screenshots/fixture/sample/desktop.webp')
  const state = join(dir, 'sync-state.json')
  const settings = { schemaVersion: 1, sourceAccount: 'fixture', include: [], exclude: [] }
  await mkdir(join(dir, 'public/data'), { recursive: true })
  await writeFile(config, JSON.stringify(settings))
  await writeFile(data, JSON.stringify({ schemaVersion: 1, projects: [] }))
  const read = async () => JSON.parse(await readFile(data, 'utf8')).projects
  const times = () => Promise.all([state, data, desktop].map(async file => (await stat(file)).mtimeMs))
  function run(version: string, flags = {}, expected = 0, command = 'sync') {
    const result = spawnSync(process.execPath, [
      '--import', pathToFileURL(resolve('tests/fixtures/sync.ts')).href, resolve('scripts/' + command + '.ts'),
      ...(command === 'menus' ? ['sample'] : []),
    ], { cwd: dir, encoding: 'utf8', env: { ...process.env, GITHUB_TOKEN: 'fixture', VERSION: version, ...flags } })
    assert.equal(result.status, expected, result.stdout + result.stderr)
    return result.stdout
  }
  return { dir, config, settings, desktop, read, times, run, data }
}

test('sync skips unchanged sources, retries failures and honors exclusions during outages', async t => {
  const { dir, config, settings, desktop, read, times, run, data } = await fixture(t)

  assert.match(run('one'), /Projects requiring screenshots: 1/)
  assert.equal((await read())[0].legalFormat, 'PDF')
  assert.equal((await read())[0].analysis.sectionCount, 2)
  const first = (await read())[0].analysis
  assert.equal(first.mobileMenuVersion, mobileMenuVersion)
  assert.deepEqual(first.mobileMenu, { type: 'fullscreen', direction: null, headerVisible: null,
    backdropStatus: 'not-applicable', backdrop: null, overlay: null })
  const before = await times()
  const repeat = run('one')
  assert.match(repeat, /Projects requiring analysis: 0/)
  assert.match(repeat, /Projects requiring legal analysis: 0/)
  assert.doesNotMatch(repeat, /request \/repos|request \/sample|browser launch/)
  assert.match(repeat, /"inspected":0,"skipped":1/)
  assert.deepEqual(await times(), before)
  run('two', { FAIL_TREE: 'yes' }, 2)
  assert.deepEqual(await times(), before)
  run('two', { FAIL_CAPTURE: 'yes' }, 2)
  assert.equal((await read())[0].analysis.revision, 'one')
  assert.equal((await read())[0].legalAnalysis.revision, 'two')
  assert.deepEqual((await read())[0].analysis.mobileMenu, first.mobileMenu)
  assert.equal(currentAnalysis((await read())[0]), undefined)
  assert.equal((await read())[0].analysisPending, true)
  assert.equal((await read())[0].screenshots.desktop.status, 'failed')
  assert.equal((await stat(desktop)).mtimeMs, before[2])
  const retry = run('two')
  assert.match(retry, /Projects requiring analysis: 1/)
  assert.equal((await read())[0].analysis.revision, 'two')
  assert.equal((await read())[0].analysisPending, undefined)
  assert.match(retry, /"inspected":0/)
  assert.match(retry, /Projects requiring screenshots: 1/)
  assert.match(retry, /Projects requiring menu measurement: 1/)
  assert.equal((await read())[0].screenshots.desktop.revision, 'two')
  assert.equal((await read())[0].screenshots.desktop.status, 'success')
  run('offline', {}, 2)
  assert.equal((await read()).length, 1)
  const excluded = JSON.stringify({ ...settings, exclude: ['fixture/SAMPLE'] })
  await writeFile(config, excluded)
  const built = join(dir, 'dist/data/catalogue.json')
  await mkdir(join(dir, 'dist/data'), { recursive: true })
  await writeFile(built, await readFile(data))
  execFileSync(process.execPath, [resolve('scripts/filter-build.ts')], { cwd: dir })
  assert.deepEqual(JSON.parse(await readFile(built, 'utf8')).projects, [])
  assert.equal((await read()).length, 1)
  run('offline', {}, 2)
  assert.deepEqual(await read(), [])
  assert.equal(await readFile(config, 'utf8'), excluded)
  assert.ok((await stat(desktop)).size)
})

test('URL changes discard stale menus and a mobile capture retry unlocks classification', async t => {
  const { run, read } = await fixture(t)
  run('one')
  const failed = run('one', { NEW_URL: 'yes', FAIL_MOBILE: 'yes' }, 2)
  assert.match(failed, /Projects requiring menu measurement: 0/)
  const [changed] = await read()
  assert.equal(changed.analysis.url, 'https://fixture.github.io/sample')
  assert.equal(changed.legalAnalysis.url, changed.analysis.url)
  assert.equal(changed.analysis.mobileMenu, undefined)
  assert.equal(changed.screenshots['mobile-menu'].status, 'failed')
  assert.equal(changed.screenshots.desktop.url, changed.analysis.url)
  const retry = run('one', { NEW_URL: 'yes' })
  assert.match(retry, /Projects requiring analysis: 0/)
  assert.match(retry, /Projects requiring menu measurement: 1/)
  const [updated] = await read()
  assert.equal(updated.analysis.components['burger menu'], true)
  assert.equal(updated.analysis.mobileMenu.type, 'fullscreen')
})

test('legal sync backfills on a clean runner and retries failures without refreshing other stages', async t => {
  const { dir, run, read, data, times } = await fixture(t)
  run('one')
  const [project] = await read()
  const save = () => writeFile(data, JSON.stringify({ schemaVersion: 1, projects: [project] }))
  const original = project.legalAnalysis
  assert.equal(original.privacyNavigation, 'not-applicable')
  assert.equal(original.terms.url, 'https://fixture.github.io/sample/policies.pdf#page=3')
  await rm(join(dir, 'discovery/inspections.json'))
  delete project.legalAnalysis
  await save()
  const backfill = run('one')
  assert.match(backfill, /Projects requiring legal analysis: 1/)
  assert.doesNotMatch(backfill, /request \/repos|browser launch/)
  assert.deepEqual((await read())[0].legalAnalysis, original)

  project.legalAnalysis = { ...original, version: original.version + 1 }
  await save()
  const failure = run('one', { FAIL_LEGAL: 'yes' }, 2)
  assert.match(failure, /"legalFailures":1/)
  assert.deepEqual((await read())[0], { ...project, legalAnalysisPending: true })
  const retry = run('one')
  assert.match(retry, /Projects requiring legal analysis: 1/)
  assert.doesNotMatch(retry, /request \/repos|browser launch/)
  assert.deepEqual((await read())[0], { ...project, legalAnalysis: original })
  const before = await times()
  assert.doesNotMatch(run('one'), /request \/sample|browser launch/)
  assert.deepEqual(await times(), before)
})

test('missing analysis backfills and desktop upgrades retain same-source evidence on clean runners', async t => {
  const { dir, run, read, data } = await fixture(t)
  run('one')
  const [project] = await read()
  delete project.analysis
  await writeFile(data, JSON.stringify({ schemaVersion: 1, projects: [project] }))
  const backfill = run('one')
  assert.match(backfill, /"inspected":0/)
  assert.match(backfill, /Projects requiring analysis: 1/)
  assert.match(backfill, /Projects requiring menu measurement: 1/)
  const [cached] = await read()
  cached.analysis.version = 1
  delete cached.analysis.mobileMenuVersion
  await writeFile(data, JSON.stringify({ schemaVersion: 1, projects: [cached] }))
  await rm(join(dir, 'discovery/inspections.json'))
  const upgrade = run('one')
  assert.doesNotMatch(upgrade, /request \/repos|request \/sample/)
  assert.match(upgrade, /Projects requiring analysis: 1/)
  assert.match(upgrade, /Projects requiring menu measurement: 0/)
  const [refreshed] = await read()
  assert.deepEqual(refreshed.analysis.structure, { entries: ['src/index.html'], partials: 1 })
  assert.ok(refreshed.analysis.technologies.includes('Vite'))
  assert.deepEqual(refreshed.analysis.mobileMenu, cached.analysis.mobileMenu)
  assert.equal(refreshed.analysis.mobileMenuVersion, undefined)
  assert.doesNotMatch(run('one'), /browser launch/)
})

test('legacy and failed menu measurements retry independently, including forced CLI failures', async t => {
  const { run, read, data } = await fixture(t)
  run('one')
  const [project] = await read()
  delete project.analysis.mobileMenuVersion
  delete project.analysis.mobileMenu.backdropStatus
  await writeFile(data, JSON.stringify({ schemaVersion: 1, projects: [project] }))
  const failure = run('one', { FAIL_MOBILE: 'yes' }, 2)
  assert.match(failure, /"menuFailures":1/)
  assert.deepEqual((await read())[0].analysis, { ...project.analysis, mobileMenuPending: true })
  const retry = run('one')
  assert.match(retry, /Projects requiring screenshots: 0/)
  assert.match(retry, /Projects requiring analysis: 0/)
  assert.match(retry, /Projects requiring menu measurement: 1/)
  const { analysis } = (await read())[0]
  assert.equal(analysis.mobileMenuPending, undefined)
  assert.equal(analysis.mobileMenuVersion, mobileMenuVersion)
  assert.equal(analysis.mobileMenu.backdropStatus, 'not-applicable')
  run('one', { FAIL_MOBILE: 'yes' }, 2, 'menus')
  assert.deepEqual((await read())[0].analysis, { ...analysis, mobileMenuPending: true })
  assert.match(run('one'), /Projects requiring menu measurement: 1/)
  assert.deepEqual((await read())[0].analysis, analysis)
})
