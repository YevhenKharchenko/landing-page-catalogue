import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { basename, join, resolve } from 'node:path'
import { currentAnalysis } from '../core/analysis.ts'
import { currentCarouselAnalysis } from '../core/carousel.ts'
import { legalFacts, type Project } from '../core/catalogue.ts'
import { currentFooterAnalysis } from '../core/footer.ts'
import { currentHeaderAnalysis } from '../core/header.ts'
import { resolveProject } from '../core/search.ts'
import { digest, javascript, markup, styles } from './component-source.ts'
import { replaceChanged, settings } from './files.ts'
import { swiperCalls } from './swiper-source.ts'

type Sources = Map<string, Buffer>
const output = 'discovery/component-fingerprints.json'

// Read committed blobs directly. No checkout, filters, network or working-tree edits.
export function sources(root: string, revision: string, inventory?: Set<string>): Sources {
  if (!/^[a-f0-9]{40}$/i.test(revision)) throw Error('Invalid revision')
  const git = (args: string[], input?: string) => execFileSync('git', ['-C', root, ...args], {
    input, maxBuffer: 16 * 1024 * 1024, stdio: ['pipe', 'pipe', 'pipe'],
    env: { ...process.env, GIT_NO_LAZY_FETCH: '1', GIT_NO_REPLACE_OBJECTS: '1' },
  })
  const listing = git(['ls-tree', '-r', '-z', revision, '--', 'src',
    ...(inventory ? ['public', 'vite.config.js', 'global.styles.js'] : [])]).toString().split('\0')
  const files = listing.flatMap(line => {
    if (inventory) {
      const blob = /^100\d+ blob (\w+)\t(.+)$/.exec(line)
      if (!blob) return []
      inventory.add(blob[2])
      return !blob[2].startsWith('public/') && /\.(html|[cm]?js|s?css)$/i.test(blob[2])
        ? [{ id: blob[1], path: blob[2] }] : []
    }
    const match = /^100\d+ blob (\w+)\tsrc\/((?:js\/[\w.-]+\.js|partials\/[\w.-]+\.html|scss\/components\/[\w.-]+\.scss|index\.html|privacy-policy\.html))$/.exec(line)
    return match ? [{ id: match[1], path: match[2] }] : []
  })
  const bytes = git(['cat-file', '--batch'], files.map(f => f.id + '\n').join(''))
  let offset = 0
  const result: Sources = new Map()
  for (const file of files) {
    const end = bytes.indexOf(10, offset)
    const [id, type, length] = bytes.toString('ascii', offset, end).split(' ')
    if (id !== file.id || type !== 'blob') throw Error('Missing source blob')
    offset = end + 1
    result.set(file.path, bytes.subarray(offset, offset + Number(length)))
    offset += Number(length) + 1
  }
  return result
}

export function component(files: Sources, paths: string[], absent = false) {
  const parts = paths.map(path => {
    const bytes = files.get(path)
    if (!bytes?.length) return { path, state: 'unknown' }
    const raw = digest(bytes)
    const text = bytes.toString()
    try {
      const evidence = path.endsWith('.js') ? { normalized: javascript(text) }
        : path.endsWith('.scss') ? { rules: styles(text) } : markup(text)
      return { path, raw, state: 'present', ...evidence }
    } catch {
      return { path, raw, state: 'failed' }
    }
  })
  const state = parts.some(p => p.state === 'failed') ? 'failed'
    : parts.every(p => p.state === 'present') ? 'present'
    : parts.some(p => p.state === 'present') ? 'partial' : absent ? 'absent' : 'unknown'
  return { state, files: state === 'absent' ? [] : parts }
}

const pair = (name: string) => ['partials/' + name + '.html', 'scss/components/' + name + '.scss']

function carousels(files: Sources, project: Project) {
  const saved = currentCarouselAnalysis(project)
  const instances = []
  const issues: string[] = []
  for (const path of [...files.keys()].sort()) {
    if (!path.startsWith('js/')) continue
    const text = files.get(path)!.toString()
    if (!/swiper/i.test(text)) continue
    try {
      const controls = new Set<string>()
      const calls = swiperCalls(text, issues, controls)
      for (const [index, call] of calls.entries()) {
        const matches = saved?.carousels.filter(c => c.selector === call.selector)
        instances.push({
          path, index, ...call, scriptControls: [...controls].sort(),
          visualId: matches?.length === 1 ? matches[0].id : null,
          ...component(files, [...pair(basename(path, '.js')), path]),
        })
      }
    } catch { issues.push('Parse failed: ' + path) }
  }
  const incomplete = issues.length || instances.some(c => c.state !== 'present')
    || (saved && saved.carousels.length !== instances.length)
  const state = instances.length ? incomplete ? 'partial' : 'present'
    : issues.length ? 'failed' : saved?.status === 'complete' && !saved.carousels.length ? 'absent' : 'unknown'
  return { state, instances, issues }
}

export function extract(project: Project, files: Sources) {
  const analysis = currentAnalysis(project)
  const legal = legalFacts(project)
  const imports = markup(files.get('index.html')?.toString() ?? '').imports
  const privacy = markup(files.get('privacy-policy.html')?.toString() ?? '').imports
  const dedicated = privacy.includes('partials/privacy-header.html')
  const shared = privacy.includes('partials/header.html')
  return {
    imports,
    header: component(files, [...pair('header'), 'js/header.js']),
    menu: component(files, [...pair('menu'), 'js/header.js']),
    footer: component(files, pair('footer')),
    faq: component(files, [...pair('faq'), 'js/faq.js'],
      !!analysis && imports.length > 0 && !analysis.sections.includes('faq') && !imports.some(s => /faq/i.test(s))),
    privacy: {
      format: legal.privacyFormat,
      header: dedicated ? 'dedicated' : shared ? 'shared' : null,
      ...component(files, ['privacy-policy.html', ...pair('privacy'),
        ...(dedicated ? pair('privacy-header') : [])], legal.privacyFormat === 'PDF'),
    },
    carousels: carousels(files, project),
  }
}

export function localRoot(fullName: string, roots: string[]) {
  return roots.map(r => join(r, fullName.split('/')[1])).find(r => existsSync(join(r, '.git')))
}

function record(project: Project, roots: string[]) {
  const { fullName, lastIndexedRevision: revision } = project
  const a = currentAnalysis(project)
  const h = currentHeaderAnalysis(project)
  const f = currentFooterAnalysis(project)
  const c = currentCarouselAnalysis(project)
  const visual = {
    menu: a?.mobileMenu ?? null,
    header: h ? { desktop: h.desktop, mobile: h.mobile } : null,
    footer: f ? { desktop: f.desktop, mobile: f.mobile } : null,
    structure: a ? { hero: a.heroLayout, sections: a.sections, layouts: a.sectionLayouts } : null,
    privacyNavigation: legalFacts(project).privacyNavigation,
    carouselStatus: c?.status ?? 'unknown',
    carousels: c?.carousels.map(({ id, sectionIndex, role, content, slideCount, desktop, mobile }) =>
      ({ id, sectionIndex, role, content, slideCount, desktop, mobile })) ?? null,
  }
  const base = { fullName, revision, visual }
  const root = localRoot(fullName, roots)
  if (!root || !revision) return { ...base, state: 'unknown', implementation: null }
  try {
    return { ...base, state: 'present', implementation: extract(project, sources(root, revision)) }
  } catch {
    return { ...base, state: 'failed', implementation: null }
  }
}

async function main() {
  const [directories, ...names] = process.argv.slice(2)
  if (!directories || !names.length || names.length > 30) throw Error('Provide local roots and 1–30 names')
  const roots = directories.split(';').map(r => resolve(r))
  const { catalogue } = await settings()
  const selected = new Set(names.map(name => resolveProject(catalogue.projects, name)))
  const projects = [...selected].sort((a, b) => a.fullName < b.fullName ? -1 : 1).map(p => record(p, roots))
  const json = JSON.stringify({ schemaVersion: 1, projects }) + '\n'
  await mkdir('discovery', { recursive: true })
  await replaceChanged(output, json)
  console.log(output, projects.length, 'projects,', Buffer.byteLength(json), 'bytes')
  if (projects.some(p => p.state !== 'present')) process.exitCode = 1
}

if (import.meta.main) main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
