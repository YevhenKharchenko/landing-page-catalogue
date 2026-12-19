import { backdropStatuses, type BackdropStatus, components, directions, layouts, mobileMenuTypes, placements, sectionKinds, sections, type SectionLayout } from './analysis.ts'
import { legalFormats, privacyFormats, privacyNavigations } from './catalogue.ts'
import { headerEvidence, type HeaderFilters } from './header.ts'
import type { CarouselFilters } from './carousel-filter.ts'
import { carouselFields, headerCriteria, footerFields } from './search-input.ts'
import { footerEvidence, type FooterFilters } from './footer.ts'

export interface DesignSection {
  purpose?: typeof sections[number] | null
  layout?: SectionLayout['layout'] | null
  columns?: number | null
  imagePlacement?: SectionLayout['imagePlacement']
}

export interface DesignProfile extends HeaderFilters, FooterFilters, CarouselFilters {
  schemaVersion: 1
  sourceProject?: string
  mobileMenuType?: typeof mobileMenuTypes[number] | null
  mobileMenuDirection?: typeof directions[number] | null
  mobileMenuBackdrop?: boolean | BackdropStatus | null
  mobileMenuHeaderVisible?: boolean | null
  heroLayout?: typeof layouts[number] | null
  sections?: DesignSection[]
  components?: (typeof components[number])[]
  legalFormat?: typeof legalFormats[number] | null
  privacyFormat?: typeof privacyFormats[number] | null
  privacyNavigation?: typeof privacyNavigations[number] | null
}

export function known(value: unknown) {
  return value != null && value !== 'Unknown' && value !== 'unknown'
}

function check(ok: unknown, field: string): asserts ok {
  if (!ok) throw new Error('Invalid design profile: ' + field)
}

function fields(value: unknown, keys: string[], path: string) {
  check(value && typeof value === 'object' && !Array.isArray(value), path)
  for (const key of Object.keys(value)) check(keys.includes(key), path + '.' + key)
}

export function parseProfile(value: unknown): DesignProfile {
  fields(value, ['schemaVersion', 'sourceProject', 'heroLayout', 'mobileMenuType',
    'mobileMenuDirection', 'mobileMenuBackdrop', 'mobileMenuHeaderVisible', 'sections', 'components', 'legalFormat',
    'privacyFormat', 'privacyNavigation', 'desktopHeader', 'mobileHeader', 'desktopFooter', 'mobileFooter', 'carouselCount', 'carousels'], 'profile')
  const p = value as DesignProfile
  check(carouselFields.carouselCount.safeParse(p.carouselCount).success, 'carouselCount')
  check(carouselFields.carousels.safeParse(p.carousels).success, 'carousels')
  for (const field of ['desktopFooter', 'mobileFooter'] as const) {
    check(footerFields[field].safeParse(p[field]).success, field)
  }
  for (const field of ['desktopHeader', 'mobileHeader'] as const) {
    check(p[field] === undefined || headerCriteria.safeParse(p[field]).success, field)
  }
  check(p.schemaVersion === 1, 'schemaVersion')
  check(p.sourceProject === undefined || (typeof p.sourceProject === 'string'
    && /^[^/\s]+\/[^/\s]+$/.test(p.sourceProject)), 'sourceProject')
  check(p.mobileMenuType == null || mobileMenuTypes.includes(p.mobileMenuType), 'mobileMenuType')
  check(p.mobileMenuDirection == null || directions.includes(p.mobileMenuDirection), 'mobileMenuDirection')
  check(p.mobileMenuBackdrop == null || typeof p.mobileMenuBackdrop === 'boolean'
    || backdropStatuses.includes(p.mobileMenuBackdrop), 'mobileMenuBackdrop')
  check(p.mobileMenuHeaderVisible == null || typeof p.mobileMenuHeaderVisible === 'boolean', 'mobileMenuHeaderVisible')
  check(p.heroLayout == null || layouts.includes(p.heroLayout), 'heroLayout')
  check(p.legalFormat == null || legalFormats.includes(p.legalFormat), 'legalFormat')
  check(p.privacyFormat == null || privacyFormats.includes(p.privacyFormat), 'privacyFormat')
  check(p.privacyNavigation == null || privacyNavigations.includes(p.privacyNavigation), 'privacyNavigation')
  check(p.components === undefined || (Array.isArray(p.components)
    && p.components.every(c => components.includes(c)) && new Set(p.components).size === p.components.length), 'components')
  check(p.sections === undefined || Array.isArray(p.sections), 'sections')
  for (const [i, row] of (p.sections ?? []).entries()) {
    const path = 'sections[' + i + ']'
    fields(row, ['purpose', 'layout', 'columns', 'imagePlacement'], path)
    check(row.purpose == null || sections.includes(row.purpose), path + '.purpose')
    check(row.layout == null || sectionKinds.includes(row.layout), path + '.layout')
    check(row.columns == null || (Number.isSafeInteger(row.columns) && row.columns > 0), path + '.columns')
    check(row.imagePlacement == null || placements.includes(row.imagePlacement), path + '.imagePlacement')
  }
  check(known(p.mobileMenuDirection) || known(p.mobileMenuBackdrop) || known(p.mobileMenuHeaderVisible)
    || known(p.mobileMenuType) || known(p.heroLayout) || known(p.legalFormat) || p.components?.length
    || known(p.privacyFormat) || known(p.privacyNavigation)
    || headerEvidence(p).some(h => known(h.expected))
    || p.carouselCount != null || p.carousels?.length || footerEvidence(p).length > 0
    || p.sections?.some(row => Object.values(row).some(known)), 'provide at least one known characteristic')
  return p
}
