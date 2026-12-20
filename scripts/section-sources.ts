import { mkdir } from 'node:fs/promises'
import { posix, resolve } from 'node:path'
import { parse, type DefaultTreeAdapterMap } from 'parse5'
import { parseAst } from 'vite'
import { currentAnalysis } from '../core/analysis.ts'
import { carouselData } from '../core/carousel-filter.ts'
import type { Project } from '../core/catalogue.ts'
import { currentContainerAnalysis } from '../core/container.ts'
import { resolveProject } from '../core/search.ts'
import { normalizeLoads } from './component-source.ts'
import { save, settings } from './files.ts'
import { localRoot, sources } from './fingerprints.ts'
import { swiperCalls } from './swiper-source.ts'

type State = 'confirmed' | 'partial' | 'ambiguous' | 'unknown'
type Location = { path: string, line: number, endLine: number }
type Block = {
  html: Location[], id: string | null, classes: string[], footer: boolean,
  selectors: Set<string>, assets: Set<string>, missing: Set<string>
}
type Script = { path: string, selectors: string[], swipers: string[], click: boolean }
type Style = { path: string, selector: string }
type Element = DefaultTreeAdapterMap['element']
const entry = 'src/index.html'
const attr = (el: Element, key: string) => el.attrs.find(a => a.name === key)?.value ?? ''
const unique = (items: string[]) => [...new Set(items)].sort()

// Build a landing-only import graph. Resolve references against the committed
// inventory, never against the current checkout or the network.
function landing(files: Map<string, Buffer>, inventory: Set<string>) {
  const read = (path: string) => files.get(path)?.toString() ?? ''
  const blocks: Block[] = []
  const scripts: Script[] = []
  const styles = new Map<string, string>()
  const visited = new Set<string>()
  const issues = new Set<string>()
  function find(ref: string, bases: string[], extensions: string[] = ['']) {
    const name = ref.split(/[?#]/)[0]
    if (!name || /^(?:\w+:|\/\/)/.test(name)) return
    for (const base of bases) {
      const path = name.startsWith('/') ? 'src' + name : posix.join(posix.dirname(base), name)
      for (const ext of extensions) {
        const file = path + ext
        if (inventory.has(file)) return file
        const partial = posix.join(posix.dirname(file), '_' + posix.basename(file))
        if (ext === '.scss' && inventory.has(partial)) return partial
      }
    }
    if (name.startsWith('/') && inventory.has('public' + name)) return 'public' + name
  }
  function asset(block: Block, ref: string, bases: string[]) {
    if (!ref || /^(?:#|\w+:|\/\/)/.test(ref)) return
    const path = find(ref, bases)
    if (path) block.assets.add(path)
    else block.missing.add('unresolved asset')
  }
  function dependency(path: string, root = path) {
    if (visited.has(path)) return
    visited.add(path)
    const text = read(path)
    if (/\.s?css$/.test(path)) {
      styles.set(path, root)
      for (const [, ref] of text.matchAll(/@(?:import|use|forward)\s+['"]([^'"]+)['"]/g)) {
        const next = find(ref, [path], ['', '.scss', '.css'])
        if (next) dependency(next, root)
        else if (ref.startsWith('.')) issues.add('style import in ' + path)
      }
    } else if (/\.[cm]?js$/.test(path)) {
      const selectors: string[] = []
      const imports: string[] = []
      let click = false
      try {
        JSON.stringify(parseAst(text), (_, node) => {
          if (node?.type === 'ImportDeclaration') imports.push(node.source.value)
          if (node?.type === 'CallExpression') {
            const method = node.callee?.property?.name
            const value = node.arguments[0]?.value
            if (method === 'addEventListener' && value === 'click') click = true
            if (typeof value === 'string' && ['querySelector', 'querySelectorAll', 'closest', 'matches', 'getElementById'].includes(method)) {
              selectors.push(method === 'getElementById' ? '#' + value : value)
            }
          }
          return node
        })
        const swipers = /swiper/i.test(text) ? swiperCalls(text, [], new Set()).map(c => c.selector) : []
        scripts.push({ path, selectors: unique(selectors), swipers, click })
      } catch { issues.add('script parse in ' + path) }
      for (const ref of imports.filter(s => s.startsWith('.') || s.startsWith('/'))) {
        const next = find(ref, [path], ['', '.js', '.mjs'])
        if (next) dependency(next)
        else issues.add('script import in ' + path)
      }
    }
  }

  function html(path: string, stack: string[], owner?: Block) {
    if (!files.has(path) || stack.includes(path)) {
      issues.add('missing or recursive HTML include')
      return
    }
    const document = parse(normalizeLoads(read(path)), { sourceCodeLocationInfo: true })
    function walk(parent: DefaultTreeAdapterMap['parentNode'], parentBlock?: Block) {
      for (const el of parent.childNodes) {
        if (!('tagName' in el)) continue
        const tag = el.tagName
        const src = attr(el, 'src')
        if (tag === 'load') {
          const part = find(src, [path, entry])
          if (part) html(part, [...stack, path], parentBlock)
          else issues.add('HTML include in ' + path)
          continue
        }
        if (tag === 'script' || (tag === 'link' && attr(el, 'rel') === 'stylesheet')) {
          const ref = src || attr(el, 'href')
          const next = find(ref, [entry, path])
          if (next) dependency(next)
          else if (ref.startsWith('.')) issues.add('entry import in ' + path)
          continue
        }
        if (['header', 'dialog', 'template'].includes(tag)) continue
        const id = attr(el, 'id') || null
        const classes = attr(el, 'class').split(/\s+/).filter(Boolean)
        const role = attr(el, 'role')
        const footer = tag === 'footer' || role === 'contentinfo'
        let block = parentBlock
        const loc = el.sourceCodeLocation
        if (!block && loc && (footer || tag === 'section' || classes.includes('section') || role === 'region')) {
          block = { id, classes, footer, html: [], selectors: new Set(), assets: new Set(), missing: new Set() }
          blocks.push(block)
        }
        if (block) {
          if (loc && !block.html.some(h => h.path === path)) {
            block.html.push({ path, line: loc.startLine, endLine: loc.endLine })
          }
          if (id) block.selectors.add('#' + id)
          for (const c of classes) block.selectors.add('.' + c)
          for (const key of ['src', 'poster', 'data-src', ...(tag === 'use' ? ['href', 'xlink:href'] : [])]) {
            asset(block, attr(el, key), [entry, path])
          }
          for (const item of attr(el, 'srcset').split(',')) asset(block, item.trim().split(/\s+/)[0], [entry, path])
        }
        walk(el, block)
      }
    }
    walk(document, owner)
  }
  html(entry, [])
  // Vite injects common Sass via additionalData in these projects.
  const config = read('vite.config.js')
  if (config.includes('additionalData') && config.includes('./global.styles')) {
    for (const [, ref] of read('global.styles.js').matchAll(/@import\s+["']([^"']+)["']/g)) {
      const next = find(ref, ['global.styles.js'])
      if (next) dependency(next)
    }
  }

  const rules = new Map<Block, Style[]>(blocks.map(b => [b, []]))
  for (const [path, root] of styles) {
    // Keep selector scope through nested media rules. Never attribute every
    // URL in a shared stylesheet to every section using it.
    // null is top-level scope. An empty map is a selector that matched nothing.
    const scopes: (Map<Block, string> | null)[] = [null]
    const css = read(path).replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '')
    for (const [, text, token] of css.matchAll(/([^{};]*)([{};])/g)) {
      const current = scopes.at(-1) ?? null
      if (token === '{') {
        if (text.trim().startsWith('@')) scopes.push(current)
        else {
          const scope = new Map<Block, string>()
          for (const selector of text.split(',').map(s => s.trim())) {
            const keys = selector.match(/[.#][\w-]+/g) ?? []
            const first = keys[0]
            for (const b of blocks) {
              if (current && !current.has(b)) continue
              if (first && keys.every(k => b.selectors.has(k))) {
                scope.set(b, first)
                const list = rules.get(b)!
                if (!list.some(r => r.path === path)) list.push({ path, selector: first })
              } else if (selector.startsWith('&:') && current?.has(b)) scope.set(b, current.get(b)!)
            }
          }
          scopes.push(scope)
        }
      } else {
        for (const [, url] of text.matchAll(/url\(\s*['"]?([^'")\s]+)['"]?\s*\)/gi)) {
          if (current) for (const b of current.keys()) asset(b, url, [path, root])
        }
        if (token === '}' && scopes.length > 1) scopes.pop()
      }
    }
  }
  return { blocks, rules, scripts, issues: [...issues] }
}

export function mapSections(p: Project, files: Map<string, Buffer>, inventory = new Set(files.keys())) {
  const a = currentAnalysis(p)
  if (!a || p.analysisPending || !p.lastIndexedRevision) throw Error('Missing current structural analysis')
  const view = !p.containerAnalysisPending ? currentContainerAnalysis(p)?.desktop : undefined
  const carousel = carouselData(p)
  const { blocks, rules, scripts, issues } = landing(files, inventory)
  const sections = a.sections.map((purpose, sectionIndex) => {
    const region = purpose === 'footer' ? view?.footer : view?.sections.find(r => r.sectionIndex === sectionIndex)
    const linked = region?.sectionIndex === sectionIndex && region.kind === purpose ? region : null
    const id = linked?.id ?? null
    const classes = linked?.paths[0][0].element.split('.').slice(1).filter(c => c !== 'section') ?? []
    const tracks = carousel?.carousels.filter(c => c.sectionIndex === sectionIndex) ?? []
    const candidates = blocks.filter(b => b.footer === (purpose === 'footer') && (id ? b.id === id :
      classes.some(c => b.classes.includes(c)) || tracks.some(c => b.selectors.has(c.selector))))
    const identity = { sectionIndex, purpose, id }
    const duplicate = id && view?.sections.filter(r => r.id === id).length !== 1 && purpose !== 'footer'
    if (candidates.length !== 1 || duplicate) return {
      ...identity, state: candidates.length ? 'ambiguous' as const : 'unknown' as const,
      candidates: candidates.map(b => b.html[0]), html: [], styles: [], scripts: [], assets: [],
    }
    const b = candidates[0]
    const missing = new Set(b.missing)
    const accordion = a.sectionLayouts?.[sectionIndex]?.layout === 'accordion'
    const matches = scripts.flatMap(script => {
      const selectors = script.selectors.filter(s => b.selectors.has(s))
      const instances = tracks.filter(c => b.selectors.has(c.selector) && script.swipers.includes(c.selector)
        && carousel?.carousels.filter(other => other.selector === c.selector).length === 1
        && blocks.filter(other => other.selectors.has(c.selector)).length === 1
        && scripts.flatMap(other => other.swipers).filter(s => s === c.selector).length === 1)
      if (!selectors.length && !instances.length) return []
      return [{ path: script.path, selectors, carouselIds: instances.map(c => c.id),
        accordionClick: accordion && script.click && selectors.length > 0 }]
    })
    for (const track of tracks) {
      if (!matches.some(m => m.carouselIds.includes(track.id))) missing.add('unresolved carousel initializer')
    }
    if (accordion && !matches.some(m => m.accordionClick)) missing.add('accordion script')
    const styles = rules.get(b)!
    if (!styles.length) missing.add('stylesheet')
    if (!id) missing.add('no ID corroboration')
    if (classes.length && !classes.some(c => b.classes.includes(c))) missing.add('root class mismatch')
    const state: State = missing.size || issues.length ? 'partial' : 'confirmed'
    return { ...identity, state, classes: classes.filter(c => b.classes.includes(c)), html: b.html,
      styles, scripts: matches, assets: [...b.assets].sort(), issues: [...missing] }
  })
  return { fullName: p.fullName, revision: p.lastIndexedRevision, url: p.deployedUrl, issues, sections }
}

async function main() {
  const [directories, ...names] = process.argv.slice(2)
  const all = names.length === 1 && names[0] === '--all'
  if (!directories || !names.length || (!all && names.some(n => n.startsWith('-')))) {
    throw Error('Supply semicolon-separated checkout roots then project names or --all')
  }
  const roots = directories.split(';').filter(Boolean).map(r => resolve(r))
  const { catalogue } = await settings()
  const jobs = all ? catalogue.projects.filter(p => p.indexingStatus === 'indexed')
    : [...new Set(names.map(name => resolveProject(catalogue.projects, name)))]
  const start = performance.now()
  const projects = []
  const failed = []
  for (const p of jobs) {
    try {
      const root = localRoot(p.fullName, roots)
      if (!root || !p.lastIndexedRevision || p.indexingStatus !== 'indexed') throw Error('Missing checkout or index')
      const inventory = new Set<string>()
      const files = sources(root, p.lastIndexedRevision, inventory)
      projects.push(mapSections(p, files, inventory))
    } catch {
      failed.push(p.fullName)
    }
  }
  const output = all ? 'discovery/section-sources-all.json' : 'discovery/section-sources.json'
  if (!projects.length) throw Error('No readable indexed sources. Previous report preserved. ' + failed.join(', '))
  await mkdir('discovery', { recursive: true })
  await save(output, { schemaVersion: 1, projects, failed })
  const sections = projects.flatMap(p => p.sections)
  console.log(output, projects.length, 'projects', sections.length, 'sections',
    Object.fromEntries((['html', 'styles', 'scripts', 'assets'] as const).map(k =>
      [k, sections.filter(s => s[k].length).length])),
    'elapsed seconds', ((performance.now() - start) / 1000).toFixed(2))
  if (failed.length) {
    console.error('Failed:', failed.join(', '))
    process.exitCode = 2
  }
}

if (import.meta.main) main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
