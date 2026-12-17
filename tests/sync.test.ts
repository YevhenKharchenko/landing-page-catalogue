import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { tmpdir } from 'node:os'

test('sync skips unchanged sources, retries failures and honors exclusions during outages', async t => {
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
  function run(version: string, flags = {}, expected = 0) {
    const result = spawnSync(process.execPath, [
      '--import', pathToFileURL(resolve('tests/fixtures/sync.ts')).href, resolve('scripts/sync.ts'),
    ], { cwd: dir, encoding: 'utf8', env: { ...process.env, GITHUB_TOKEN: 'fixture', VERSION: version, ...flags } })
    assert.equal(result.status, expected, result.stdout + result.stderr)
    return result.stdout
  }

  assert.match(run('one'), /Projects requiring screenshots: 1/)
  assert.equal((await read())[0].legalFormat, 'PDF')
  assert.equal((await read())[0].analysis.sectionCount, 2)
  const before = await times()
  const repeat = run('one')
  assert.match(repeat, /Projects requiring analysis: 0/)
  assert.doesNotMatch(repeat, /request \/repos|request \/sample/)
  assert.match(repeat, /"inspected":0,"skipped":1/)
  assert.deepEqual(await times(), before)
  run('two', { FAIL_TREE: 'yes' }, 2)
  assert.deepEqual(await times(), before)
  run('two', { FAIL_CAPTURE: 'yes' }, 2)
  assert.equal((await read())[0].analysis.revision, 'one')
  assert.equal((await read())[0].analysisPending, true)
  assert.equal((await read())[0].screenshots.desktop.status, 'failed')
  assert.equal((await stat(desktop)).mtimeMs, before[2])
  const retry = run('two')
  assert.match(retry, /Projects requiring analysis: 1/)
  assert.equal((await read())[0].analysis.revision, 'two')
  assert.equal((await read())[0].analysisPending, undefined)
  assert.match(retry, /"inspected":0/)
  assert.match(retry, /Projects requiring screenshots: 1/)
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
