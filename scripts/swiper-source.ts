import { parseAst } from 'vite'
import { swiperFields, type Carousel, type SwiperOptions } from '../core/carousel.ts'

type Statement = ReturnType<typeof parseAst>['body'][number]
type Expression = Extract<Statement, { type: 'ExpressionStatement' }>['expression']
type ObjectNode = Extract<Expression, { type: 'ObjectExpression' }>
type Call = Extract<Expression, { type: 'NewExpression' }>
type Invocation = Extract<Expression, { type: 'CallExpression' }>
export interface SwiperCall {
  selector: string
  declared: Carousel['declared']
}

// Traverse nested callbacks as well as top-level constructors. Never evaluate site code.
function* invocations(node: unknown): Generator<Call | Invocation> {
  if (!node || typeof node !== 'object') return
  if ('type' in node && (node.type === 'NewExpression' || node.type === 'CallExpression')) {
    yield node as Call | Invocation
  }
  for (const child of Object.values(node)) yield* invocations(child)
}

function properties(node: ObjectNode, issues: string[]) {
  const fields = new Map<string, Expression>()
  for (const p of node.properties) {
    if (p.type !== 'Property' || p.computed || p.kind !== 'init') {
      // A spread may replace every preceding declaration.
      fields.clear()
      issues.push('Dynamic object keys or spread')
      continue
    }
    const key = p.key.type === 'Identifier' ? p.key.name :
      p.key.type === 'Literal' ? String(p.key.value) : null
    if (key !== null) fields.set(key, p.value as Expression)
  }
  return fields
}

function literal(node: Expression) {
  if (node.type === 'Literal') return node.value
  if (node.type === 'UnaryExpression' && node.argument.type === 'Literal') {
    if (node.operator === '!') return !node.argument.value
    if (node.operator === '-' && typeof node.argument.value === 'number') return -node.argument.value
  }
  return undefined
}

const subfields = {
  autoplay: ['delay', 'disableOnInteraction'],
  navigation: ['prevEl', 'nextEl'],
  pagination: ['el', 'clickable', 'type'],
}

function options(fields: Map<string, Expression>, issues: string[]): SwiperOptions {
  const result: SwiperOptions = {}
  for (const [key, schema] of Object.entries(swiperFields)) {
    const node = fields.get(key)
    if (!node) continue
    let value: unknown = literal(node)
    if (node.type === 'ObjectExpression' && Object.hasOwn(subfields, key)) {
      const nested = properties(node, issues)
      value = Object.fromEntries(subfields[key as keyof typeof subfields].flatMap(name => {
        const field = nested.get(name)
        if (!field) return []
        const v = literal(field)
        if (v === undefined) issues.push('Dynamic option: ' + key + '.' + name)
        return [[name, v ?? null]]
      }))
    }
    const parsed = schema.safeParse(value)
    if (value === undefined || !parsed.success) issues.push('Unresolved option: ' + key)
    Object.assign(result, { [key]: parsed.success ? parsed.data ?? null : null })
  }
  return result
}

export function swiperCalls(source: string, issues: string[], controlSelectors: Set<string>) {
  const calls: SwiperCall[] = []
  const program = parseAst(source)
  const names = new Set(['Swiper'])
  const aliases = new Set<string>()
  for (const statement of program.body) {
    if (statement.type !== 'ImportDeclaration') continue
    for (const spec of statement.specifiers) {
      const local = spec.local.name
      names.delete(local)
      const imported = spec.type === 'ImportSpecifier' && spec.imported.type === 'Identifier'
        ? spec.imported.name : null
      if (/^swiper(?:\/|$)/.test(statement.source.value)
        && (spec.type === 'ImportDefaultSpecifier' || imported === 'Swiper' || imported === 'default')) names.add(local)
      if (imported === 'S' && /\/vendor-[\w-]+\.js$/.test(statement.source.value)) aliases.add(local)
    }
  }
  for (const call of invocations(program)) {
    if (call.type === 'CallExpression') {
      const { callee, arguments: [arg] } = call
      if (callee.type === 'MemberExpression' && callee.property.type === 'Identifier'
        && ['querySelector', 'querySelectorAll', 'getElementById'].includes(callee.property.name)
        && arg?.type === 'Literal' && typeof arg.value === 'string') {
        const selector = (callee.property.name === 'getElementById' ? '#' : '') + arg.value
        if (/^[.#](?:[\w-]+-)?(?:dots?|pagination|arrow-btn|prev-btn|next-btn)$/.test(selector)) {
          controlSelectors.add(selector)
        }
      }
      continue
    }
    if (call.callee.type !== 'Identifier') continue
    const name = call.callee.name
    if (!names.has(name) && !aliases.has(name)) continue
    const [target, config] = call.arguments
    if (target?.type !== 'Literal' || typeof target.value !== 'string' || !target.value.trim()
      || (config && config.type !== 'ObjectExpression')) {
      issues.push('Dynamic Swiper target or configuration')
      continue
    }
    const fields = config ? properties(config, issues) : new Map<string, Expression>()
    if (aliases.has(name) && !fields.has('slidesPerView')) continue
    const points = fields.get('breakpoints')
    const breakpoints: Record<string, SwiperOptions> = {}
    if (points?.type === 'ObjectExpression') {
      for (const [key, entry] of properties(points, issues)) {
        if (/^@?\d+(?:\.\d+)?$/.test(key) && entry.type === 'ObjectExpression') {
          breakpoints[key] = options(properties(entry, issues), issues)
        } else issues.push('Unsupported breakpoint: ' + key)
      }
    } else if (points) issues.push('Dynamic breakpoints')
    const base = fields.get('breakpointsBase')
    const mode = base && literal(base)
    if (base && mode !== 'container' && mode !== 'window') issues.push('Unknown breakpoint base')
    calls.push({ selector: target.value, declared: {
      base: options(fields, issues), breakpoints,
      breakpointsBase: mode === 'container' || mode === 'window' ? mode : null,
    } })
  }
  return calls
}
