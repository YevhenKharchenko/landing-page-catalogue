import type { Project } from './catalogue.ts'

export const headerVersion = 3
const positions = ['left', 'center', 'right', 'none', 'unknown'] as const
const backgrounds = ['solid', 'transparent', 'translucent', 'image', 'gradient', 'unknown'] as const
const alignments = ['left', 'center', 'right', 'distributed', 'unknown'] as const
const arrangements = ['horizontal', 'vertical', 'multi-row', 'collapsed', 'none', 'unknown'] as const
const compositions = ['single-row', 'stacked', 'unknown'] as const
const positioning = ['fixed', 'sticky', 'static', 'relative', 'absolute', 'unknown'] as const

export interface HeaderView {
  composition: typeof compositions[number]
  logoPosition: typeof positions[number]
  navigation: typeof arrangements[number]
  navigationAlignment: typeof alignments[number] | null
  ctaPosition: typeof positions[number]
  background: typeof backgrounds[number]
  backdropBlur: boolean | null
  floating: boolean | null
  positioning: typeof positioning[number]
  scrolledBackground: typeof backgrounds[number] | null
  backgroundChanged: boolean | null
}

export interface HeaderAnalysis {
  version: number
  revision: string
  url: string
  desktop: HeaderView
  mobile: HeaderView
}

export function currentHeaderAnalysis(p: Project) {
  const a = p.headerAnalysis
  return a && a.version === headerVersion && a.url === p.deployedUrl && a.revision === p.lastIndexedRevision ? a : undefined
}

export function needsHeaderAnalysis(project: Project) {
  return project.headerAnalysisPending === true || !currentHeaderAnalysis(project)
}

const flags = [true, false] as const
export const headerChoices = {
  composition: compositions, logoPosition: positions, navigation: arrangements,
  navigationAlignment: alignments, cta: flags, background: backgrounds,
  backdropBlur: flags, floating: flags, backgroundChanged: flags,
}
export type HeaderKey = keyof typeof headerChoices
export type HeaderCriteria = { [K in HeaderKey]?: typeof headerChoices[K][number] }
export interface HeaderFilters {
  desktopHeader?: HeaderCriteria
  mobileHeader?: HeaderCriteria
}
export const headerKeys = Object.keys(headerChoices) as HeaderKey[]

export function headerEvidence(filters: HeaderFilters) {
  return (['desktop', 'mobile'] as const).flatMap(width => {
    const name = width === 'desktop' ? 'desktopHeader' : 'mobileHeader'
    const criteria = filters[name]
    if (!criteria) return []
    return headerKeys.flatMap(key => {
      const expected = criteria[key]
      if (expected == null) return []
      return [{ field: name + '.' + key, expected, actual(project: Project) {
        const view = currentHeaderAnalysis(project)?.[width]
        if (!view) return null
        if (key === 'cta') return view.ctaPosition === 'unknown' ? null : view.ctaPosition !== 'none'
        return view[key]
      } }]
    })
  })
}

function choice(values: readonly string[], value: unknown) {
  return typeof value === 'string' && values.includes(value)
}

export function isHeaderView(value: unknown): value is HeaderView {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  return choice(compositions, v.composition) && choice(positions, v.logoPosition) && choice(positions, v.ctaPosition)
    && choice(arrangements, v.navigation) && choice(positioning, v.positioning)
    && (v.navigation === 'none' || v.navigation === 'collapsed'
      ? v.navigationAlignment === null : choice(alignments, v.navigationAlignment))
    && choice(backgrounds, v.background)
    && (v.scrolledBackground === null || choice(backgrounds, v.scrolledBackground))
    && [v.backgroundChanged, v.floating, v.backdropBlur].every(x => x === null || typeof x === 'boolean')
    && (v.scrolledBackground !== null || v.backgroundChanged === null)
}
