import { z } from 'zod'
import { currentAnalysis, placements, sectionKinds, sections } from './analysis.ts'
import { attributes, carouselData } from './carousel-filter.ts'
import type { Project } from './catalogue.ts'
import { currentContainerAnalysis, type ContainerView } from './container.ts'
import { known } from './profile.ts'
import { carouselView } from './search-input.ts'

const viewport = z.strictObject({
  width: z.number().positive().optional().describe('Effective content width in CSS pixels'),
  leftGutter: z.number().nonnegative().optional(),
  rightGutter: z.number().nonnegative().optional(),
  height: z.number().positive().optional().describe('Section border-box height in CSS pixels'),
  carousel: carouselView.optional(),
}).refine(v => Object.keys(v).length > 0)

export const sectionCriteria = z.strictObject({
  purpose: z.enum(sections).exclude(['unknown']).optional(),
  layout: z.enum(sectionKinds).exclude(['unknown']).optional().describe('Desktop layout'),
  columns: z.int().positive().optional(),
  imagePlacement: z.enum(placements).optional(),
  desktop: viewport.optional(),
  mobile: viewport.optional(),
}).refine(v => Object.keys(v).length > 0, 'Specify at least one section criterion')

type Criteria = z.infer<typeof sectionCriteria>
type Value = string | number | boolean

function linked(view: ContainerView | undefined, index: number, purpose: string) {
  if (!view) return
  const rows = purpose === 'footer' ? [view.footer] : view.sections
  const found = rows.filter(r => r?.sectionIndex === index)
  if (found.length === 1 && found[0]?.kind === purpose) return found[0]
}

function scoreSection(p: Project, index: number, q: Criteria) {
  const a = currentAnalysis(p)!
  const purpose = a.sections[index]
  const row = a.sectionLayouts![index]
  const geometry = p.containerAnalysisPending ? undefined : currentContainerAnalysis(p)
  const desktop = linked(geometry?.desktop, index, purpose)
  const mobile = linked(geometry?.mobile, index, purpose)
  const instances = carouselData(p)?.carousels.filter(c => c.sectionIndex === index)
  const carousel = instances?.length === 1 ? instances[0] : undefined
  const matches: string[] = [], unknown: string[] = []
  const differences: { field: string, expected: Value, actual: Value | string[] }[] = []
  let earned = 0

  function compare(field: string, expected: Value | undefined, actual: Value | string[] | null | undefined,
    tolerance?: number) {
    if (expected === undefined) return
    if (actual == null || !known(actual)) {
      unknown.push(field)
    } else if (Array.isArray(actual) ? actual.some(v => v === expected) : actual === expected) {
      matches.push(field)
      earned++
    } else {
      differences.push({ field, expected, actual })
      if (tolerance) earned += Math.max(0, 1 - Math.abs(Number(actual) - Number(expected)) / tolerance)
    }
  }

  compare('purpose', q.purpose, purpose)
  compare('layout', q.layout, row.layout)
  compare('columns', q.columns, row.columns)
  compare('imagePlacement', q.imagePlacement, row.imagePlacement)
  for (const key of ['desktop', 'mobile'] as const) {
    const request = q[key]
    if (!request) continue
    const region = key === 'desktop' ? desktop : desktop && mobile?.id === desktop.id ? mobile : undefined
    const box = region?.content
    compare(key + '.width', request.width, box?.width, Math.max(32, (request.width ?? 0) * .2))
    compare(key + '.height', request.height, region?.height, Math.max(48, (request.height ?? 0) * .3))
    compare(key + '.leftGutter', request.leftGutter, box?.left, Math.max(16, (request.leftGutter ?? 0) * .5))
    compare(key + '.rightGutter', request.rightGutter, box?.right, Math.max(16, (request.rightGutter ?? 0) * .5))
    if (request.carousel) {
      const values = attributes(region && carousel ? carousel[key] : null)
      for (const [field, expected] of Object.entries(request.carousel)) {
        compare(key + '.carousel.' + field, expected, values[field as keyof typeof values])
      }
    }
  }
  if (!earned) return
  const total = matches.length + differences.length + unknown.length
  const percent = (n: number) => Math.round(n * 1000 / total) / 10
  return { fullName: p.fullName, sectionIndex: index, id: desktop?.id ?? null, purpose, ...row,
    score: percent(earned), coverage: percent(total - unknown.length), matches, differences, unknown }
}

export function rankSections(projects: readonly Project[], criteria: Criteria, limit = 5) {
  const ranked = []
  for (const p of projects) {
    if (p.indexingStatus !== 'indexed' || p.analysisPending) continue
    const rows = currentAnalysis(p)?.sectionLayouts
    if (!rows) continue
    for (let i = 0; i < rows.length; i++) {
      const result = scoreSection(p, i, criteria)
      if (result) ranked.push(result)
    }
  }
  return ranked.sort((a, b) => b.score - a.score || b.matches.length - a.matches.length
    || b.coverage - a.coverage || a.fullName.localeCompare(b.fullName) || a.sectionIndex - b.sectionIndex)
    .slice(0, Math.min(10, limit))
}
