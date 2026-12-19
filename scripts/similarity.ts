import type { Project } from '../core/catalogue.ts'
import { currentCarouselAnalysis } from '../core/carousel.ts'
import { rankProjects } from '../core/match.ts'
import { known, type DesignProfile } from '../core/profile.ts'

// Relative budgets, not probabilities. An omitted request consumes no budget.
const visualWeights = { menu: 24, header: 22, footer: 22, sections: 16, hero: 6, carousel: 6, privacy: 4, features: 6 }
const componentWeights = { header: 1, menu: 1, footer: 1, faq: 1, privacy: 1, carousels: 1 }
type Role = keyof typeof componentWeights
type Signal = { field: string, weight: number, similarity: number | null }
const percent = (fraction: number) => Math.round(fraction * 1000) / 10

function summarize(signals: Signal[]) {
  const total = signals.reduce((s, x) => s + x.weight, 0)
  const observed = signals.filter(x => x.similarity !== null)
  const covered = observed.reduce((s, x) => s + x.weight, 0)
  const points = observed.reduce((s, x) => s + x.weight * x.similarity!, 0)
  return {
    score: covered ? percent(points / total) : null,
    coverage: total ? percent(covered / total) : 0,
    signals,
  }
}

function order<T extends { score: number | null, coverage: number, fullName: string }>(rows: T[]) {
  return rows.filter(r => r.score !== null).sort((a, b) =>
    b.score! - a.score! || b.coverage - a.coverage || a.fullName.localeCompare(b.fullName))
}

function visualGroup(field: string): keyof typeof visualWeights {
  if (field.startsWith('mobileMenu')) return 'menu'
  if (field.includes('Header.')) return 'header'
  if (field.includes('Footer.')) return 'footer'
  if (field.startsWith('sections')) return 'sections'
  if (field.startsWith('hero')) return 'hero'
  if (/carousel/i.test(field)) return 'carousel'
  if (/^(privacy|legal)/.test(field)) return 'privacy'
  return 'features'
}

export function visualRanking(projects: Project[], profile: DesignProfile, weights = visualWeights) {
  return order(projects.flatMap(project => {
    // Evaluate one at a time to retain the shared alignment without the top-ten cutoff.
    const match = rankProjects([project], profile)[0]
    if (!match) return []
    const evidence = [...match.matches, ...match.differences, ...match.unknown]
    const groups = new Map<string, number>()
    for (const e of evidence) {
      const key = visualGroup(e.field)
      groups.set(key, (groups.get(key) ?? 0) + e.weight)
    }
    const signals = evidence.map(e => {
      const group = visualGroup(e.field)
      // Limit a lone weak clue (e.g. menu header visibility) within a primary group.
      const floor = group === 'menu' ? 5 : group === 'header' || group === 'footer' ? 4 : 0
      const weight = weights[group] * e.weight / Math.max(floor, groups.get(group)!)
      let similarity = !known(e.actual) ? null : Number(e.expected === e.actual)
      // Static desktop cards are plausible substitutes. Visibility is not column geometry.
      if (e.expected === 'card-grid' && e.actual === 'carousel' && e.candidateSection != null) {
        const staticCards = currentCarouselAnalysis(project)?.carousels.some(c =>
          c.sectionIndex === e.candidateSection && c.desktop?.state === 'static'
          && c.desktop.partialSlides === 'none' && c.desktop.visibleSlides === c.slideCount
          && (c.slideCount ?? 0) > 1)
        if (staticCards) similarity = 0.5
      }
      return { ...e, group, weight, similarity }
    })
    return [{ fullName: project.fullName, ...summarize(signals), signals }]
  }))
}

interface FileEvidence {
  path: string
  raw?: string
  normalized?: string
  rules?: string[]
  links?: string[]
  organization?: string
}
interface Component {
  state: string
  files: FileEvidence[]
}
interface Rail extends Component {
  path: string
  index: number
  declared: unknown
}
export interface Snapshot {
  fullName: string
  revision: string
  implementation: (Record<Exclude<Role, 'carousels'>, Component> & {
    carousels: { state: string, instances: Rail[] }
  }) | null
}

const usable = (state?: string) => state === 'present' || state === 'partial'
function overlap(a: string[], b: string[]) {
  const left = new Set(a)
  const right = new Set(b)
  return 2 * [...left].filter(x => right.has(x)).length / (left.size + right.size)
}

export function compareComponent(target: Component, candidate?: Component, rail = false): Signal[] {
  if (!usable(target.state)) return []
  const signals: Signal[] = []
  for (const file of target.files) {
    if (!file.raw) continue
    const extension = file.path.split('.').at(-1)
    const other = usable(candidate?.state) ? candidate?.files.find(f =>
      rail ? f.path.endsWith('.' + extension) : f.path === file.path) : undefined
    const add = (field: string, value: number | undefined, weight = 1) => {
      signals.push({ field: file.path + ':' + field, weight,
        similarity: candidate?.state === 'absent' ? 0 : value ?? null })
    }
    add('exact', other?.raw ? Number(file.raw === other.raw) : undefined, 1)
    if (file.normalized) add('normalized', other?.normalized
      ? Number(file.normalized === other.normalized) : undefined, 2)
    if (file.organization) add('imports', other?.organization
      ? Number(file.organization === other.organization) : undefined, 2)
    if (file.links?.length) add('link roles', other?.links
      ? Number(JSON.stringify(file.links) === JSON.stringify(other.links)) : undefined)
    if (extension === 'scss' && file.rules?.length) {
      add('rules', other?.rules ? overlap(file.rules, other.rules) : undefined, 2)
    }
  }
  return signals
}

function railSignals(source: Rail[], candidate: NonNullable<Snapshot['implementation']>['carousels'] | undefined) {
  // Greedy one-to-one pairing. Never count a single matching initializer twice.
  const available = usable(candidate?.state) ? [...candidate!.instances] : []
  return source.flatMap(rail => {
    const options = available.map((other, i) => {
      const signals = compareComponent(rail, other, true)
      signals.push({ field: 'options', weight: 2,
        similarity: Number(JSON.stringify(rail.declared) === JSON.stringify(other.declared)) })
      return { i, other, signals, score: summarize(signals).score ?? 0 }
    }).sort((a, b) => b.score - a.score)
    const best = options[0]
    const label = rail.path + '#' + rail.index
    if (!best) return [{ field: label, weight: 1,
      similarity: candidate?.state === 'present' || candidate?.state === 'absent' ? 0 : null }]
    available.splice(best.i, 1)
    const total = best.signals.reduce((s, x) => s + x.weight, 0)
    return best.signals.map(s => ({ ...s, weight: s.weight / total,
      field: label + ' → ' + best.other.path + '#' + best.other.index + ':' + s.field }))
  })
}

export function implementationRanking(rows: Snapshot[], target: Snapshot, weights = componentWeights) {
  const source = target.implementation
  if (!source) throw Error('Missing source fingerprints')
  return order(rows.filter(r => r.fullName !== target.fullName && r.implementation).map(row => {
    const components = (Object.keys(weights) as Role[]).map(role => {
      const candidate = row.implementation?.[role]
      const signals = role === 'carousels'
        ? railSignals(usable(source.carousels.state) ? source.carousels.instances : [], row.implementation?.carousels)
        : compareComponent(source[role], row.implementation?.[role])
      return { role, target: source[role].state, candidate: candidate?.state, ...summarize(signals) }
    })
    const signals = components.flatMap(c => {
      const total = c.signals.reduce((sum, s) => sum + s.weight, 0)
      return c.signals.map(s => ({ ...s, weight: weights[c.role] * s.weight / total }))
    })
    const { score, coverage } = summarize(signals)
    return { fullName: row.fullName, score, coverage, components }
  }))
}
