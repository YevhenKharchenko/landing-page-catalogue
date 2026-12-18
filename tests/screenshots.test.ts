import assert from 'node:assert/strict'
import { test } from 'node:test'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { currentPrivacyShot, isCatalogue, type Project, type Shot } from '../core/catalogue.ts'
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

const policy: Project = {
  ...project, screenshots: { mobile: shot },
  legalAnalysis: { version: 1, url: project.deployedUrl!, revision: 'rev', privacyNavigation: 'full',
    privacy: { url: project.deployedUrl + 'privacy.html', format: 'HTML' }, terms: null },
}

test('Privacy output hides failed, outdated, unmarked and pending captures', () => {
  const desktop = { ...shot, mode: 'viewport-1440x900' as const, url: policy.legalAnalysis!.privacy!.url,
    path: 'screenshots/fixture/site/privacy/desktop.webp' }
  const current = { ...policy, privacyScreenshots: { desktop } }
  assert.equal(currentPrivacyShot(current), desktop)
  assert.equal(currentPrivacyShot(policy), undefined)
  assert.equal(currentPrivacyShot({ ...current, legalAnalysisPending: true }), undefined)
  assert.equal(currentPrivacyShot({ ...current, deployedUrl: null }), undefined)
  for (const change of [{ status: 'failed' as const }, { mode: undefined }, { revision: 'old' }, { url: policy.deployedUrl }]) {
    assert.equal(currentPrivacyShot({ ...current, privacyScreenshots: { desktop: { ...desktop, ...change } } }), undefined)
  }
})

test('Privacy capture only selects current HTML and isolates paths from landing shots', () => {
  const jobs = (p: Project) => pending(p, true, 'privacyScreenshots')
  assert.deepEqual(jobs(policy), ['desktop'])
  assert.deepEqual(jobs(project), [])
  assert.deepEqual(jobs({ ...policy, lastIndexedRevision: 'new' }), [])
  assert.deepEqual(jobs({ ...policy, deployedUrl: 'https://fixture.github.io/other/' }), [])
  assert.deepEqual(jobs({ ...policy, legalAnalysis: { ...policy.legalAnalysis!,
    privacy: { url: project.deployedUrl + 'policies.pdf#page=1', format: 'PDF' }, privacyNavigation: 'not-applicable' } }), [])
  const valid = (privacyScreenshots: unknown) => isCatalogue({ schemaVersion: 1, projects: [{ ...policy, privacyScreenshots }] })
  assert.ok(!valid({ mobile: { ...shot, path: 'screenshots/fixture/site/privacy/mobile.webp' } }))
  assert.ok(!valid({ desktop: { ...shot, path: 'screenshots/fixture/site/privacy/desktop.webp', mode: 'mobile' } }))
  assert.ok(!valid({ thumbnail: { ...shot, path: 'screenshots/fixture/site/privacy/thumbnail.webp' } }))
  assert.ok(!valid({ desktop: { ...shot, status: 'not-applicable', path: null } }))
})

test('Privacy captures the first desktop viewport, replaces legacy captures and retries failures', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'privacy-pilot-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await mkdir(join(dir, 'public/data'), { recursive: true })
  const file = join(dir, 'public/data/catalogue.json')
  const save = (entry: Project) => writeFile(file, JSON.stringify({ schemaVersion: 1, projects: [entry] }))
  const read = async () => JSON.parse(await readFile(file, 'utf8')).projects[0]
  const run = (...args: string[]) => execFileSync(process.execPath, [
    '--import', pathToFileURL(resolve('tests/fixtures/sync.ts')).href, resolve('scripts/screenshots.ts'), '--privacy', ...args,
  ], { cwd: dir, encoding: 'utf8', stdio: 'pipe', env: { ...process.env, FAIL_CAPTURE: args.includes('--force') ? 'yes' : '' } })
  await save(policy)
  assert.throws(() => run(), /Specify project names/)
  assert.throws(() => run('--all', 'site'), /Use --all only/)
  assert.throws(() => run('--all', '--force'), /Use --all only/)
  const plan = run('--all', '--dry-run')
  assert.match(plan, /Privacy desktop viewports requiring capture: 1/)
  assert.doesNotMatch(plan, /browser launch/)
  assert.deepEqual(await read(), policy)
  const output = run('--all')
  assert.match(output, /\[1\/1\] fixture\/site/)
  assert.match(output, /privacyScreenshots completed 1 failed 0/)
  assert.match(output, /desktop 1440x900/)
  assert.doesNotMatch(output, /mobile/)
  const entry = await read()
  assert.deepEqual(entry.screenshots, policy.screenshots)
  assert.deepEqual(Object.keys(entry.privacyScreenshots), ['desktop'])
  assert.equal(entry.privacyScreenshots.desktop.mode, 'viewport-1440x900')
  assert.equal(entry.privacyScreenshots.desktop.url, policy.legalAnalysis!.privacy!.url)
  assert.doesNotMatch(run('site'), /browser launch/)
  const desktop = join(dir, 'public', entry.privacyScreenshots.desktop.path)
  const previous = await readFile(desktop)
  assert.throws(() => run('--force', 'site'), /503[\s\S]*Failed projects: fixture\/site/)
  assert.equal((await read()).privacyScreenshots.desktop.status, 'failed')
  assert.deepEqual(await readFile(desktop), previous)
  assert.match(run('site'), /desktop 1440x900/)
  assert.deepEqual(await read(), entry)
  await rm(desktop)
  assert.match(run('site'), /desktop 1440x900/)
  for (const change of [{ mode: undefined }, { url: project.deployedUrl }, { revision: 'old' }]) {
    await save({ ...entry, privacyScreenshots: { desktop: { ...entry.privacyScreenshots.desktop, ...change } } })
    assert.match(run('site'), /desktop 1440x900/)
    assert.deepEqual(await read(), entry)
  }
})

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

test('rendered panels distinguish motion, separate backdrops and hidden origins', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  for (const [type, style, transform, direction, overlay] of [
    ['drawer', 'inset:0 auto 0 0;width:70%', 'translateX(-100%)', 'left', true],
    ['drawer', 'inset:0 0 0 auto;width:70%', 'translateX(100%)', 'right', false],
    ['partial-drawer', 'inset:0 0 auto auto;width:65%;height:50%', 'translateX(100%)', 'right', false],
    ['fullscreen', 'inset:0', 'translateY(100%)', 'bottom', null],
    ['dropdown', 'inset:60px 0 auto;height:220px', 'translateY(-150%)', 'top', false],
    ['modal', 'inset:25%', '', null, true],
    ['unknown', 'bottom:0;left:0;height:100px;width:100%', '', null, null],
  ] as const) {
    await page.setContent(`<button class="burger" onclick="document.body.className='open'">Menu</button>
      <style>nav {position:fixed;${style};${transform ? 'transform:' + transform : 'display:none'}}
      .open nav {display:block;transform:none}
      .open aside {position:fixed;inset:0;background:#0005}</style>
      ${overlay ? '<aside></aside>' : ''}
      <nav><a href="#one">One</a> <a href="#two">Two</a></nav>`)
    let result
    await openMenu(page, menu => { result = menu })
    const backdropStatus = type === 'fullscreen' ? 'not-applicable' : type === 'unknown' ? 'unknown'
      : overlay ? 'present' : 'absent'
    assert.deepEqual(result, { type, direction, overlay, backdrop: overlay, backdropStatus, headerVisible: null })
  }
})

test('detached menus retain header evidence and transparent viewport layers are not backdrops', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  for (const covered of [false, true]) {
    await page.setContent(`<style>
      header {position:fixed;inset:0 0 auto;height:50px}
      aside {display:none;position:fixed;inset:0;background:${covered ? '#0008' : 'transparent'};pointer-events:${covered ? 'auto' : 'none'}}
      nav {position:fixed;top:80px;left:20%;width:60%;height:250px;background:white;pointer-events:auto}
      </style><header><button class="burger" onclick="document.querySelector('aside').style.display='block'">Menu</button></header>
      <aside><nav><a href="#a">A</a> <a href="#b">B</a></nav></aside>`)
    let result
    await openMenu(page, menu => { result = menu })
    assert.deepEqual(result, { type: covered ? 'modal' : 'popover', direction: null,
      backdrop: covered, backdropStatus: covered ? 'present' : 'absent', overlay: covered, headerVisible: !covered })
  }
})

test('backdrops require separate paint and evidence outside the panel', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  for (const [css, expected] of [
    ['nav {background:#3338;backdrop-filter:blur(8px)}', 'absent'],
    ['aside {position:fixed;inset:0;pointer-events:none;background:#1119}', 'absent'],
    ['aside {position:fixed;inset:0;pointer-events:none} .open aside {background:#0006}', 'present'],
    ['.open aside {position:fixed;inset:55px 0 0;backdrop-filter:blur(3px)}', 'present'],
    ['.open body::before {content:"";position:fixed;inset:0;background:#0006}', 'present'],
    ['.open aside {position:fixed;inset:0}', 'unknown'],
    ['.open aside {position:fixed;inset:0 0 45%;background:#2229}', 'unknown'],
  ]) {
    await page.setContent(`<style>nav {display:none;position:fixed;inset:0 0 0 35%;z-index:3}
      .open nav {display:block} ${css}</style>
      <button class="burger" onclick="document.documentElement.classList.add('open')">Menu</button>
      <aside></aside><nav><a href="#a">One</a> <a href="#b">Two</a></nav>`)
    let status
    await openMenu(page, menu => { status = menu.backdropStatus })
    assert.equal(status, expected, css)
  }
})
