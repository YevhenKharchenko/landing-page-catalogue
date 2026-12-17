import assert from 'node:assert/strict'
import { test } from 'node:test'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { chromium } from 'playwright'
import { isCatalogue, type Project, type Shot } from '../core/catalogue.ts'
import { openMenu } from '../scripts/browser.ts'
import { pending } from '../scripts/capture.ts'

const project: Project = {
  fullName: 'fixture/site', repositoryUrl: 'https://github.com/fixture/site',
  deployedUrl: 'https://fixture.github.io/site/', createdAt: null,
  lastIndexedRevision: 'rev', indexingStatus: 'indexed',
}
const shot: Shot = {
  url: project.deployedUrl, revision: 'rev', status: 'success',
  path: 'screenshots/fixture/site/mobile.webp',
}

test('screenshot paths are scoped to the project and view, with optional failed fallback', () => {
  const valid = (mobile: Shot) => isCatalogue({ schemaVersion: 1, projects: [{ ...project, screenshots: { mobile } }] })
  assert.ok(valid(shot))
  assert.ok(valid({ ...shot, status: 'failed' }))
  assert.ok(!valid({ ...shot, path: '../site/mobile.webp' }))
  assert.ok(!valid({ ...shot, path: null }))
  assert.ok(!valid({ ...shot, status: 'not-applicable', path: null }))
})

test('missing files, failures and changed revisions retry, absent menus stay skipped', () => {
  const entry: Project = { ...project, screenshots: {
    mobile: shot, desktop: { ...shot, status: 'failed', path: null },
    'mobile-menu': { ...shot, status: 'not-applicable', path: null },
  } }
  assert.deepEqual(pending(entry, false), ['desktop', 'mobile', 'thumbnail'])
  assert.equal(pending(entry, true).length, 4)
  assert.equal(pending({ ...entry, lastIndexedRevision: 'next' }, false).length, 4)
  assert.equal(pending({ ...entry, deployedUrl: null }, false).length, 4)
})

test('failed refresh keeps the last available file and records the failure', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'catalogue-refresh-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await mkdir(join(dir, 'public/data'), { recursive: true })
  await mkdir(join(dir, 'public/screenshots/fixture/site'), { recursive: true })
  const path = join(dir, 'public', shot.path!)
  const catalogue = join(dir, 'public/data/catalogue.json')
  const entry = { ...project, deployedUrl: null, screenshots: { mobile: shot } }
  await writeFile(path, 'previous content')
  await writeFile(catalogue, JSON.stringify({ schemaVersion: 1, projects: [entry] }))
  assert.throws(() => execFileSync(process.execPath,
    [resolve('scripts/screenshots.ts'), '--force', 'site'], { cwd: dir, stdio: 'pipe' }), /Missing deployment URL/)
  const result = JSON.parse(await readFile(catalogue, 'utf8')).projects[0].screenshots
  assert.equal(result.mobile.status, 'failed')
  assert.equal(result.mobile.path, shot.path)
  assert.equal(result.desktop.path, null)
  assert.equal(await readFile(path, 'utf8'), 'previous content')
})

test('mobile controls need newly visible links, not only a changed ARIA state', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  await page.setContent('<header><button hidden class="burger">Menu</button></header>')
  assert.equal(await openMenu(page), false)
  await page.setContent(`<button aria-label="Menu" onclick="this.ariaExpanded='true'">Open</button>
    <nav style="transform:translateX(-150%)"><a href="#a">One</a><a href="#b">Two</a></nav>`)
  await assert.rejects(openMenu(page), /no visible navigation/)
  await page.setContent(`<header><button aria-controls="nav" aria-expanded="false"
    onclick="document.querySelector('nav').hidden=false">☰</button></header>
    <nav id="nav" hidden><a href="#one">One</a><a href="#two">Two</a></nav>`)
  assert.equal(await openMenu(page), true)
  await page.setContent(`<div class="burger" onclick="document.querySelector('nav').hidden=false">☰</div>
    <nav hidden><a href="#one">One</a><a href="#two">Two</a></nav>`)
  assert.equal(await openMenu(page), true)
})
