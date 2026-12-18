import type { Project } from './catalogue.ts'

export const footerVersion = 3
const positions = ['left', 'center', 'right', 'none'] as const
const layouts = ['horizontal', 'vertical', 'wrapped', 'none'] as const
const compositions = ['single-row', 'stacked', 'multi-row', 'multi-column'] as const
const visiblePlacements = ['inline', 'top', 'middle', 'bottom'] as const
const placements = [...visiblePlacements, 'none'] as const
const backgrounds = ['solid', 'transparent', 'translucent', 'gradient', 'image'] as const
type Alignment = Exclude<typeof positions[number], 'none'>

export interface FooterView {
  composition: typeof compositions[number] | null
  logoPosition: typeof positions[number] | null
  navigation: typeof layouts[number] | null
  legalLayout: typeof layouts[number] | null
  legalAlignment: Alignment | 'distributed' | null
  legalLinkCount: number | null
  copyrightPlacement: typeof placements[number] | null
  copyrightAlignment: Alignment | null
  hasContact: boolean | null
  hasSocialLinks: boolean | null
  hasStoreBadge: boolean | null
  hasCTA: boolean | null
  background: typeof backgrounds[number] | null
}

export interface FooterAnalysis {
  version: number
  revision: string
  url: string
  desktop: FooterView
  mobile: FooterView
}

// Keep the selectable vocabulary narrower than the extractor's possible observations.
const flags = [true, false] as const
const alignments = ['left', 'center', 'right'] as const
const common = {
  logoPosition: ['left', 'center', 'none'],
  navigation: layouts,
  legalAlignment: [...alignments, 'distributed'],
  legalLinkCount: [2, 3, 4],
  copyrightPlacement: visiblePlacements,
  copyrightAlignment: alignments,
  hasContact: flags, hasSocialLinks: flags, hasStoreBadge: flags, hasCTA: flags,
  background: backgrounds,
} as const
export const footerChoices = {
  desktopFooter: { ...common, composition: compositions, legalLayout: ['horizontal', 'vertical'] },
  mobileFooter: { ...common, composition: ['stacked', 'multi-row', 'multi-column'],
    legalLayout: ['horizontal', 'vertical', 'wrapped'] },
} as const
export const footerLabels = {
  composition: 'Composition', logoPosition: 'Logo position', navigation: 'Navigation',
  legalLayout: 'Legal layout', legalAlignment: 'Legal alignment', legalLinkCount: 'Legal link count',
  copyrightPlacement: 'Copyright placement', copyrightAlignment: 'Copyright alignment',
  hasContact: 'Contact', hasSocialLinks: 'Social links', hasStoreBadge: 'Store badge', hasCTA: 'CTA',
  background: 'Background',
} satisfies Record<keyof FooterView, string>
export const footerKeys = Object.keys(footerLabels) as (keyof FooterView)[]
export type FooterFilters = {
  [W in keyof typeof footerChoices]?: {
    [K in keyof FooterView]?: (typeof footerChoices)[W][K][number]
  }
}

export function footerEvidence(filters: FooterFilters) {
  return (['desktop', 'mobile'] as const).flatMap(width => {
    const name = width === 'desktop' ? 'desktopFooter' : 'mobileFooter'
    const criteria = filters[name]
    if (!criteria) return []
    return footerKeys.flatMap(key => {
      const expected = criteria[key]
      if (expected == null) return []
      return [{ key, field: name + '.' + key, expected, actual(project: Project) {
        return currentFooterAnalysis(project)?.[width][key] ?? null
      } }]
    })
  })
}

export function describeFooter(view: FooterView) {
  return footerKeys.map(key => footerLabels[key] + ' ' + (view[key] ?? 'unknown')).join(', ')
}

export function currentFooterAnalysis(p: Project) {
  const a = p.footerAnalysis
  if (!a || a.url !== p.deployedUrl || a.revision !== p.lastIndexedRevision) return
  // v3 only reclassifies candidates that v2 added to navigation. A lone link yields null, not none.
  const unchanged = footerVersion === 3 && a.version === 2
    && a.desktop.navigation === 'none' && a.mobile.navigation === 'none'
  return a.version === footerVersion || unchanged ? a : undefined
}

export function needsFooterAnalysis(p: Project) {
  return p.footerAnalysisPending === true || !currentFooterAnalysis(p)
}

function optional(values: readonly string[], value: unknown) {
  return value === null || typeof value === 'string' && values.includes(value)
}

export function isFooterView(value: unknown): value is FooterView {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  const count = v.legalLinkCount
  return optional(compositions, v.composition) && optional(positions, v.logoPosition)
    && optional(layouts, v.navigation) && optional(layouts, v.legalLayout)
    && optional(['left', 'center', 'right', 'distributed'], v.legalAlignment)
    && (count === null || typeof count === 'number' && Number.isSafeInteger(count) && count >= 0)
    && (count === 0) === (v.legalLayout === 'none')
    && (count !== 0 || v.legalAlignment === null)
    && optional(placements, v.copyrightPlacement)
    && optional(['left', 'center', 'right'], v.copyrightAlignment)
    && (v.copyrightPlacement !== 'none' || v.copyrightAlignment === null)
    && [v.hasContact, v.hasSocialLinks, v.hasStoreBadge, v.hasCTA].every(x => x === null || typeof x === 'boolean')
    && (v.hasStoreBadge !== true || v.hasCTA === true)
    && optional(backgrounds, v.background)
}
