import { carouselEvidence, type CarouselFilters } from './carousel-filter.ts'
import { headerEvidence, type HeaderFilters } from './header.ts'
import { footerEvidence, type FooterFilters } from './footer.ts'
import { currentLegalAnalysis, privacyFormats, privacyNavigations, searchProjects, type Project } from './catalogue.ts'
import { backdropStatus, type BackdropStatus, currentAnalysis, menuFacts, type Analysis, type SectionLayout } from './analysis.ts'

export const pageSize = 24
export const nameOf = (project: Project) => project.fullName.split('/')[1]
export const yearOf = (project: Project) => project.createdAt?.slice(0, 4) ?? 'Unknown'
export const formatOf = (project: Project) => project.legalFormat ?? 'Unknown'

type Component = keyof Analysis['components']
type Purpose = Analysis['sections'][number]

export interface SectionConstraint {
  layouts?: readonly SectionLayout['layout'][]
  gridColumns?: readonly number[]
  imagePlacements?: readonly NonNullable<SectionLayout['imagePlacement']>[]
  purposes?: readonly Purpose[]
}

export interface StructuralFilters {
  sectionConstraints?: readonly SectionConstraint[]
  minSectionCount?: number
  maxSectionCount?: number
}

interface Options extends StructuralFilters, HeaderFilters, FooterFilters, CarouselFilters {
  query?: string
  legal?: string
  privacyFormat?: typeof privacyFormats[number]
  privacyNavigation?: typeof privacyNavigations[number]
  year?: string
  layout?: string
  mobileMenuType?: string
  mobileMenuDirection?: string
  mobileMenuBackdrop?: boolean | BackdropStatus
  mobileMenuHeaderVisible?: boolean
  component?: Component | readonly Component[]
  sort?: string
  page?: number
}

function matchesSection(row: SectionLayout, purpose: Purpose, constraint: SectionConstraint) {
  const { layouts, gridColumns, imagePlacements, purposes } = constraint
  return purpose !== 'footer'
    && (!purposes?.length || purposes.includes(purpose))
    && (!layouts?.length || layouts.includes(row.layout))
    && (!gridColumns?.length || (row.layout === 'card-grid' && row.columns != null && gridColumns.includes(row.columns)))
    && (!imagePlacements?.length || (row.imagePlacement != null && imagePlacements.includes(row.imagePlacement)))
}

function matchesSections(a: Analysis, constraints: readonly SectionConstraint[]) {
  const rows = a.sectionLayouts
  if (!rows || rows.length !== a.sections.length || constraints.length > rows.length) return false

  // Find an augmenting path for each constraint. A broad match can move to
  // another section when a narrower constraint needs its current section.
  const assigned = new Map<number, SectionConstraint>()
  const assign = (constraint: SectionConstraint, visited: Set<number>): boolean => {
    for (const [i, row] of rows.entries()) {
      if (visited.has(i) || !matchesSection(row, a.sections[i], constraint)) continue
      visited.add(i)
      const previous = assigned.get(i)
      if (!previous || assign(previous, visited)) {
        assigned.set(i, constraint)
        return true
      }
    }
    return false
  }
  return constraints.every(constraint => assign(constraint, new Set()))
}

export function filterProjects(projects: readonly Project[], {
  query = '', legal, privacyFormat, privacyNavigation, year, layout, mobileMenuType, mobileMenuDirection, mobileMenuBackdrop, mobileMenuHeaderVisible,
  component = [], sort = 'newest', sectionConstraints = [], minSectionCount, maxSectionCount, desktopHeader, mobileHeader,
  desktopFooter, mobileFooter, carouselCount, carousels,
}: Options = {}) {
  const headers = headerEvidence({ desktopHeader, mobileHeader })
  const footers = footerEvidence({ desktopFooter, mobileFooter })
  const required = typeof component === 'string' ? [component] : component
  const constraints = sectionConstraints.filter(c =>
    c.layouts?.length || c.gridColumns?.length || c.imagePlacements?.length || c.purposes?.length)
  const status = typeof mobileMenuBackdrop === 'boolean'
    ? (mobileMenuBackdrop ? 'present' : 'absent') : mobileMenuBackdrop
  const matches = searchProjects(projects, query).filter(project => {
    const a = currentAnalysis(project)
    const documents = currentLegalAnalysis(project)
    const menu = menuFacts(a?.mobileMenu)
    return (!legal || formatOf(project) === legal) && (!year || yearOf(project) === year)
      && (!privacyFormat || (documents?.privacy?.format ?? 'Unknown') === privacyFormat)
      && (!privacyNavigation || (documents?.privacyNavigation ?? 'unknown') === privacyNavigation)
      && headers.every(h => h.actual(project) === h.expected)
      && ((carouselCount == null && !carousels?.length)
        || carouselEvidence(project, { carouselCount, carousels }).every(e => e.actual === e.expected))
      && footers.every(f => f.actual(project) === f.expected)
      && (!layout || (a?.heroLayout ?? 'unanalysed') === layout)
      && (!mobileMenuType || (menu.mobileMenuType ?? 'unknown') === mobileMenuType)
      && (!mobileMenuDirection || menu.mobileMenuDirection === mobileMenuDirection)
      && (status == null || backdropStatus(a?.mobileMenu) === status)
      && (mobileMenuHeaderVisible == null || menu.mobileMenuHeaderVisible === mobileMenuHeaderVisible)
      && required.every(key => a?.components[key] === true)
      && (minSectionCount === undefined || (a?.sectionCount != null && a.sectionCount >= minSectionCount))
      && (maxSectionCount === undefined || (a?.sectionCount != null && a.sectionCount <= maxSectionCount))
      && (!constraints.length || (!!a && matchesSections(a, constraints)))
  })
  matches.sort((a, b) => {
    const name = nameOf(a).localeCompare(nameOf(b), 'en', { sensitivity: 'base' })
      || a.fullName.localeCompare(b.fullName)
    if (sort === 'az' || sort === 'za') return sort === 'az' ? name : -name
    if (!a.createdAt || !b.createdAt) return Number(!a.createdAt) - Number(!b.createdAt) || name
    const delta = Date.parse(a.createdAt) - Date.parse(b.createdAt)
    return (sort === 'oldest' ? delta : -delta) || name
  })
  return matches
}

export function browse(projects: readonly Project[], options: Options = {}) {
  const matches = filterProjects(projects, options)
  const pages = Math.ceil(matches.length / pageSize)
  const page = options.page ?? 1
  const current = Math.max(1, Math.min(page, pages))
  const start = (current - 1) * pageSize
  return { items: matches.slice(start, start + pageSize), total: matches.length, pages, current }
}
