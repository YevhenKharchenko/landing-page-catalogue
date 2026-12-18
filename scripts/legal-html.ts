import { parse, type DefaultTreeAdapterMap } from 'parse5'
import type { LegalAnalysis, LegalDocument } from '../core/catalogue.ts'

type Element = DefaultTreeAdapterMap['element']
type Parent = DefaultTreeAdapterMap['parentNode']

function attr(element: Element, name: string) {
  return element.attrs.find(a => a.name === name)?.value.trim()
}

function* elements(root: Parent, skip: string[] = []): Generator<Element> {
  for (const child of root.childNodes) {
    if (!('tagName' in child) || skip.includes(child.tagName)) continue
    yield child
    yield* elements(child, skip)
  }
}

function label(element: Element): string {
  return attr(element, 'aria-label') || attr(element, 'alt') || element.childNodes.map(child =>
    'value' in child ? child.value : 'tagName' in child ? label(child) : '').join(' ')
}

export function landingLinks(html: string) {
  return [...elements(parse(html))].filter(e => e.tagName === 'a')
    .map(a => ({ href: attr(a, 'href') ?? '', text: label(a) }))
}

function webLink(href: string, base: string) {
  if (!href || !URL.canParse(href, base)) return
  const url = new URL(href, base)
  if (/^https?:$/.test(url.protocol) && !url.username && !url.password) return url
}

function kind(name: string) {
  const normalized = name.toLowerCase().replace(/[^a-z]/g, '')
  const privacy = /^(privacy|dataprotection|informativasullaprivacy)/.test(normalized)
  const terms = /^(terms|conditions|terminiecondizioni)/.test(normalized)
  if (privacy !== terms) return privacy ? 'privacy' : 'terms'
}

export function documents(base: string, links: { href: string, text?: string }[]) {
  const matches = { privacy: new Map<string, LegalDocument>(), terms: new Map<string, LegalDocument>() }
  for (const { href, text } of links) {
    const url = webLink(href, base)
    if (!url || !/\.(html?|pdf)$/i.test(url.pathname)) continue
    const type = kind(text ?? '') ?? kind(url.pathname.split('/').at(-1)!)
    if (!type) continue
    matches[type].set(url.href, { url: url.href, format: /\.pdf$/i.test(url.pathname) ? 'PDF' : 'HTML' })
  }
  function unique(candidates: Map<string, LegalDocument>) {
    return candidates.size === 1 ? [...candidates.values()][0] : null
  }
  return { privacy: unique(matches.privacy), terms: unique(matches.terms) }
}

function primaryHeader(doc: Parent) {
  const headers = [...elements(doc, ['article', 'section', 'aside', 'footer'])]
    .filter(e => e.tagName === 'header' || attr(e, 'role') === 'banner')
  return headers.length === 1 ? headers[0] : undefined
}

// A copied site menu can retain bare fragments. Exclude local legal tables of contents.
export function fragmentMenu(html: string) {
  const doc = parse(html)
  const header = primaryHeader(doc)
  if (!header) return
  const nav = [...elements(header)].find(e => e.tagName === 'nav' || attr(e, 'role') === 'navigation')
  if (!nav) return
  const ids = new Set([...elements(doc)].map(e => attr(e, 'id')))
  const links = [...elements(nav)].filter(e => e.tagName === 'a').map(e => attr(e, 'href') ?? '')
  if (new Set(links).size < 2 || !links.every(href => /^#.+/.test(href))) return
  return { links, ids }
}

export function privacyNavigation(html: string, privacy: string, landing: string): LegalAnalysis['privacyNavigation'] {
  const header = primaryHeader(parse(html))
  if (!header) return 'unknown'

  const home = new URL(landing)
  const current = new URL(privacy)
  const canonical = (url: URL) => url.pathname.replace(/\/index\.html?$/i, '/')
  const root = canonical(home)
  const targets = new Set<string>()
  let menu = false
  let other = false
  for (const e of elements(header)) {
    if (['nav', 'ul', 'ol'].includes(e.tagName) || attr(e, 'role') === 'navigation') menu = true
    if (e.tagName === 'button') other = true
    if (e.tagName !== 'a') continue
    const url = webLink(attr(e, 'href') ?? '', privacy)
    if (!url || url.origin !== home.origin || !url.pathname.startsWith(root)
      || url.pathname === current.pathname || /\.(?:pdf|zip)$/i.test(url.pathname)) {
      other = true
      continue
    }
    targets.add(canonical(url) + url.hash)
  }
  if (targets.size > 1 && (menu || [...targets].every(t => t.startsWith(root + '#') || t === root))) {
    return 'full'
  }
  return !other && targets.size === 1 && targets.has(root) ? 'return-only' : 'unknown'
}
