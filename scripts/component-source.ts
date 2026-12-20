import { createHash } from 'node:crypto'
import { parseFragment, type DefaultTreeAdapterMap } from 'parse5'
import { parseAst } from 'vite'

export function digest(data: string | Buffer) {
  return createHash('sha256').update(data).digest('hex')
}

function aliases() {
  const names = new Map<string, number>()
  return (name: string) => {
    if (!names.has(name)) names.set(name, names.size)
    return names.get(name)
  }
}

// Only rename declared bindings. Retain globals, method names, event names and options.
export function javascript(source: string) {
  const tree = parseAst(source)
  const bindings = new Set<string>()
  const local = aliases()
  const selector = aliases()
  JSON.stringify(tree, (_, node) => {
    if (node?.type === 'VariableDeclarator' || node?.type === 'FunctionDeclaration') {
      if (node.id?.type === 'Identifier') bindings.add(node.id.name)
    }
    if (Array.isArray(node?.params)) {
      for (const p of node.params) if (p.type === 'Identifier') bindings.add(p.name)
    }
    return node
  })
  const lookups = new Set(['querySelector', 'querySelectorAll', 'getElementById', 'closest', 'matches'])
  return digest(JSON.stringify(tree, function (key, node) {
    if (['start', 'end', 'loc', 'raw', 'comments'].includes(key)) return undefined
    if (node?.type === 'Identifier' && bindings.has(node.name)
      && key !== 'key' && !(key === 'property' && !this.computed)) {
      return { binding: local(node.name) }
    }
    if (key === 'arguments' && lookups.has(this.callee?.property?.name)
      && node[0]?.type === 'Literal' && typeof node[0].value === 'string') {
      return [{ selector: selector(node[0].value) }, ...node.slice(1)]
    }
    return node
  }))
}

type Element = DefaultTreeAdapterMap['element']
export function normalizeLoads(source: string) {
  return source.replace(/<load\s+(?:src\s*)?=\s*("[^"]+"|'[^']+')\s*\/>/gi, '<load src=$1></load>')
}

export function markup(source: string) {
  const classes = aliases()
  const links: string[] = []
  const imports: string[] = []
  function visit(element: Element): unknown {
    const { tagName, attrs } = element
    if (tagName === 'load') imports.push(attrs.find(a => a.name === 'src')?.value ?? attrs[0]?.value ?? '?')
    if (tagName === 'a') {
      const href = attrs.find(a => a.name === 'href')?.value ?? ''
      links.push(href.startsWith('mailto:') ? 'email' : href.startsWith('#') ? 'anchor'
        : href.match(/privacy|terms|cookies?|\.pdf|play\.google|apps\.apple/i)?.[0].toLowerCase() ?? 'other')
    }
    const attributes = attrs.filter(a => ['class', 'type', 'role', 'aria-expanded'].includes(a.name))
      .map(a => [a.name, a.name === 'class' ? a.value.trim().split(/\s+/)
        .filter(v => !['active', 'is-active'].includes(v))
        .map(v => v.startsWith('swiper-') ? v : classes(v)) : a.value]).sort()
    const children: unknown[] = []
    let previous = ''
    for (const child of element.childNodes) {
      if (!('tagName' in child)) continue
      const item = visit(child)
      const key = JSON.stringify(item)
      if (previous !== key) children.push(item)
      previous = key
    }
    return [tagName, attributes, children]
  }
  const html = normalizeLoads(source)
  const shape = parseFragment(html).childNodes.flatMap(n => 'tagName' in n ? [visit(n)] : [])
  return {
    normalized: digest(JSON.stringify(shape)), links, imports,
    ...(imports.length ? { organization: digest(JSON.stringify(imports)) } : {}),
  }
}

// SCSS source hints, never computed styles. Keep nested selector and breakpoint context.
export function styles(source: string) {
  const classes = aliases()
  const stack: string[] = []
  const facts: string[] = []
  const tokens = source.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '')
  for (const [, chunk, end] of tokens.matchAll(/([^{};]*)([{};])/g)) {
    const text = chunk.trim().replace(/\s+/g, ' ')
    if (end === '{') stack.push(text.replace(/\.[a-z_][\w-]*/gi, s => '.' + classes(s)))
    else if (end === '}') stack.pop()
    else {
      const match = /^(display|position|inset|top|bottom|left|right|transform|visibility|opacity|overflow[-\w]*|pointer-events|flex-direction|align-items|justify-content|grid-template-columns|text-align|(?:max-)?(?:width|height)|padding[-\w]*|gap)\s*:\s*(.+)$/.exec(text)
      if (match) facts.push([...stack, match[1] + ':' + match[2]].join('>'))
    }
  }
  return facts
}
