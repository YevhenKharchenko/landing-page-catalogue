import * as z from 'zod/mini'
import { sections } from './analysis.ts'
import type { Project } from './catalogue.ts'

export const containerVersion = 1
const distance = z.number().check(z.nonnegative())
const size = z.number().check(z.positive())
const index = z.nullable(z.int().check(z.nonnegative()))
const text = z.string().check(z.regex(/\S/))
const content = z.nullable(z.strictObject({
  width: size, left: distance, right: distance,
  alignment: z.enum(['center', 'left', 'right', 'full-width']),
}))
const layer = z.strictObject({
  element: text, borderWidth: distance, fullWidth: z.boolean(), background: z.boolean(),
  computedPadding: z.nullable(z.strictObject({ top: distance, right: distance, bottom: distance, left: distance })),
  content,
})
const region = z.strictObject({
  kind: z.enum([...sections, 'header'] as const), id: z.nullable(text), sectionIndex: index,
  height: size, content,
  paths: z.array(z.array(layer).check(z.minLength(1))).check(z.minLength(1)),
})
const staticTrack = z.strictObject({
  id: text, sectionIndex: index,
  slides: z.array(z.strictObject({ x: z.number(), y: z.number(), width: size, height: size })).check(z.minLength(1)),
})
const view = z.strictObject({
  viewport: z.strictObject({ width: z.int().check(z.positive()), height: z.int().check(z.positive()) }),
  header: z.nullable(region), sections: z.array(region), footer: z.nullable(region),
  staticTracks: z.optional(z.array(staticTrack)),
}).check(z.refine(v => {
  if (v.header && (v.header.kind !== 'header' || v.header.sectionIndex !== null)) return false
  if (v.footer && v.footer.kind !== 'footer') return false
  if (v.sections.some(s => s.kind === 'header' || s.kind === 'footer')) return false
  const indices = new Set<number>()
  function fits(box: z.infer<typeof content>) {
    return !box || Math.abs(box.left + box.width + box.right - v.viewport.width) <= .02
  }
  return [v.header, ...v.sections, v.footer].every(r => {
    if (!r) return true
    if (r.sectionIndex !== null) {
      if (indices.has(r.sectionIndex)) return false
      indices.add(r.sectionIndex)
    }
    const summary = r.content
    return fits(summary) && r.paths.every(path => {
      const leaf = path.at(-1)?.content
      return path.every(l => fits(l.content)) && (!summary || (leaf?.left === summary.left
        && leaf.right === summary.right && leaf.width === summary.width && leaf.alignment === summary.alignment))
    })
  })
}))

export type ContainerView = z.infer<typeof view>
export type Region = z.infer<typeof region>
export type Layer = z.infer<typeof layer>
export interface ContainerAnalysis {
  version: number
  revision: string
  url: string
  desktop: ContainerView
  mobile: ContainerView
}

export function isContainerView(value: unknown): value is ContainerView {
  return view.safeParse(value).success
}

export function currentContainerAnalysis(p: Project) {
  const a = p.containerAnalysis
  return a && a.version === containerVersion && a.revision === p.lastIndexedRevision
    && a.url === p.deployedUrl ? a : undefined
}

export function needsContainerAnalysis(p: Project) {
  return p.containerAnalysisPending === true || !currentContainerAnalysis(p)
}
