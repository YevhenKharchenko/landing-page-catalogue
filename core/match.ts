import { backdropStatus, currentAnalysis, menuFacts, type Analysis } from './analysis.ts'
import { legalFacts, type Project } from './catalogue.ts'
import { headerEvidence } from './header.ts'
import { carouselEvidence } from './carousel-filter.ts'
import { footerEvidence } from './footer.ts'
import { known, type DesignProfile, type DesignSection } from './profile.ts'

type Evidence = {
  field: string
  expected: string | number | boolean
  actual: string | number | boolean | null
  weight: number
  candidateSection?: number
}

function points(e: Evidence) {
  return e.weight * (e.actual === e.expected ? 1 : known(e.actual) ? 0 : 0.35)
}

const weights = { layout: 6, columns: 3, imagePlacement: 3, purpose: 1 }

// Align each request to a distinct later block. Extra candidate blocks are optional.
function align(request: DesignSection[], analysis?: Analysis): Evidence[] {
  const rows = analysis?.sections ?? []
  let previous = Array.from({ length: rows.length + 1 }, () => ({ score: 0, evidence: [] as Evidence[] }))
  for (const [i, section] of request.entries()) {
    const keys = (Object.keys(weights) as (keyof DesignSection)[]).filter(k => known(section[k]))
    if (!keys.length) continue
    function compare(j?: number): Evidence[] {
      const row = j === undefined ? undefined : { ...analysis?.sectionLayouts?.[j], purpose: rows[j] }
      return keys.map(k => ({
        field: 'sections[' + i + '].' + k, expected: section[k]!, weight: weights[k],
        actual: row ? row[k] ?? null : rows.length ? 'unaligned' : null,
        candidateSection: j,
      }))
    }
    const gap = compare()
    const next = previous.map(state => ({
      score: state.score, evidence: state.evidence.concat(gap),
    }))
    for (const [j, purpose] of rows.entries()) {
      if (next[j].score > next[j + 1].score) next[j + 1] = next[j]
      if (purpose === 'footer' && section.purpose !== 'footer') continue
      if (purpose === 'hero' && known(section.purpose) && section.purpose !== 'hero') continue
      if ((section.purpose === 'hero' || section.purpose === 'footer') && purpose !== section.purpose
        && (known(purpose) || rows.includes(section.purpose))) continue
      const pair = compare(j)
      const score = previous[j].score + pair.reduce((sum, e) => sum + points(e), 0)
      if (score >= next[j + 1].score) {
        next[j + 1] = { score, evidence: previous[j].evidence.concat(pair) }
      }
    }
    previous = next
  }
  return previous[rows.length].evidence
}

function evaluate(p: Project, profile: DesignProfile) {
  const a = currentAnalysis(p)
  const evidence = align(profile.sections ?? [], a)
  const headers = headerEvidence(profile).filter(h => known(h.expected))
  for (const h of headers) {
    evidence.push({ field: h.field, expected: h.expected, actual: h.actual(p), weight: Math.min(2, 4 / headers.length) })
  }
  // Both widths share a budget per feature, including related legal, copyright and action fields.
  const groups = new Map<string, ReturnType<typeof footerEvidence>>()
  for (const item of footerEvidence(profile)) {
    const { key } = item
    const group = key.startsWith('legal') ? 'legal' : key.startsWith('copyright') ? 'copyright'
      : key === 'hasStoreBadge' || key === 'hasCTA' ? 'action' : key
    groups.set(group, [...groups.get(group) ?? [], item])
  }
  for (const group of groups.values()) {
    const weight = Math.min(2, 4 / groups.size) / group.length
    for (const f of group) evidence.push({ field: f.field, expected: f.expected, actual: f.actual(p), weight })
  }
  const requests = carouselEvidence(p, profile)
  const budget = profile.components?.includes('carousel') ? 2 : 4
  for (const item of requests) evidence.push({ ...item, weight: Math.min(2, budget / requests.length) })
  const menu = menuFacts(a?.mobileMenu)
  for (const field of Object.keys(menu) as (keyof typeof menu)[]) {
    if (!known(profile[field])) continue
    const status = backdropStatus(a?.mobileMenu)
    const actual = field === 'mobileMenuBackdrop'
      && (typeof profile[field] === 'string' || status === 'not-applicable') ? status : menu[field]
    evidence.push({ field, expected: profile[field]!, actual, weight: field === 'mobileMenuType' ? 5 : 2 })
  }
  if (known(profile.heroLayout)) {
    evidence.push({ field: 'heroLayout', expected: profile.heroLayout!, actual: a?.heroLayout ?? null, weight: 8 })
  }
  for (const c of profile.components ?? []) {
    evidence.push({ field: 'components.' + c, expected: true, actual: a?.components[c] ?? null, weight: 5 })
  }
  const legal = legalFacts(p)
  // Prefer document evidence when a profile repeats the same format.
  if (known(profile.legalFormat) && profile.legalFormat !== profile.privacyFormat) {
    evidence.push({ field: 'legalFormat', expected: profile.legalFormat!, actual: p.legalFormat ?? null, weight: 2 })
  }
  if (known(profile.privacyFormat)) {
    evidence.push({ field: 'privacyFormat', expected: profile.privacyFormat!, actual: legal.privacyFormat, weight: 2 })
  }
  if (known(profile.privacyNavigation)
    && !(profile.privacyFormat === 'PDF' && profile.privacyNavigation === 'not-applicable')) {
    evidence.push({ field: 'privacyNavigation', expected: profile.privacyNavigation!, actual: legal.privacyNavigation, weight: 2 })
  }
  const total = evidence.reduce((sum, e) => sum + e.weight, 0)
  const percentage = (n: number) => Math.round(1000 * n / total) / 10
  const unknown = evidence.filter(e => !known(e.actual))
  return {
    fullName: p.fullName, repositoryUrl: p.repositoryUrl, deployedUrl: p.deployedUrl,
    score: percentage(evidence.reduce((sum, e) => sum + points(e), 0)),
    coverage: percentage(total - unknown.reduce((sum, e) => sum + e.weight, 0)),
    matches: evidence.filter(e => e.actual === e.expected),
    differences: evidence.filter(e => known(e.actual) && e.actual !== e.expected),
    unknown,
  }
}

export function rankProjects(projects: readonly Project[], profile: DesignProfile) {
  return projects.filter(p => p.fullName.toLowerCase() !== profile.sourceProject?.toLowerCase())
    .map(p => evaluate(p, profile))
    .filter(result => result.coverage > 0)
    .sort((a, b) => b.score - a.score || b.coverage - a.coverage || a.fullName.localeCompare(b.fullName))
    .slice(0, 10)
}
