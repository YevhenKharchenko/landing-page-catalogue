import type { Project } from './catalogue.ts'

export const layouts = ['centered', 'split', 'full-width', 'other', 'unknown'] as const
export const sections = ['hero', 'about', 'features', 'gallery', 'faq', 'testimonials', 'contact', 'footer', 'unknown'] as const
export const components = ['carousel', 'accordion', 'burger menu', 'sticky header', 'cta'] as const
export const technologies = ['HTML', 'CSS', 'JavaScript', 'ES modules', 'Swiper', 'Vite'] as const
export const mobileMenuTypes = ['fullscreen', 'drawer', 'partial-drawer', 'dropdown', 'popover', 'modal', 'unknown'] as const
export const directions = ['left', 'right', 'top', 'bottom'] as const
export const backdropStatuses = ['present', 'absent', 'unknown', 'not-applicable'] as const
export type BackdropStatus = typeof backdropStatuses[number]

export function backdropFlag(status: BackdropStatus) {
  return status === 'present' ? true : status === 'absent' ? false : null
}

export function backdropStatus(menu?: MobileMenu): BackdropStatus {
  if (menu?.backdropStatus) return menu.backdropStatus
  const flag = menu?.backdrop ?? menu?.overlay
  return flag == null ? 'unknown' : flag ? 'present' : 'absent'
}

export interface MobileMenu {
  type: typeof mobileMenuTypes[number]
  direction: typeof directions[number] | null
  overlay: boolean | null
  backdrop?: boolean | null
  backdropStatus?: BackdropStatus
  headerVisible?: boolean | null
}

export function menuFacts(menu?: MobileMenu) {
  return {
    mobileMenuType: menu?.type ?? null,
    mobileMenuDirection: menu?.direction ?? null,
    mobileMenuBackdrop: menu?.backdrop ?? menu?.overlay ?? null,
    mobileMenuHeaderVisible: menu?.headerVisible ?? null,
  }
}

export const analysisVersion = 2
export const mobileMenuVersion = 1
export const sectionKinds = ['split-text-image', 'card-grid', 'centered-text', 'full-width-image', 'carousel', 'accordion', 'unknown'] as const
export const placements = ['left', 'right', 'above', 'below', 'alternating', 'both-sides', 'background', 'full-width'] as const

export interface SectionLayout {
  layout: typeof sectionKinds[number]
  imagePlacement: typeof placements[number] | null
  columns: number | null
}

export interface Analysis {
  version: number
  revision: string
  url: string
  sections: (typeof sections[number])[]
  sectionCount: number | null
  mobileMenu?: MobileMenu
  mobileMenuVersion?: number
  mobileMenuPending?: true
  heroLayout: typeof layouts[number]
  // Version 1 records remain readable until their next successful refresh.
  sectionLayouts?: SectionLayout[]
  heroBackground?: boolean | null
  heroVisualLayout?: typeof layouts[number]
  ctaCount?: number | null
  components: Record<typeof components[number], true | null>
  structure: { entries: string[], partials: number } | null
  technologies: (typeof technologies[number])[]
}

export function isAnalysis(value: unknown): value is Analysis {
  if (!value || typeof value !== 'object') return false
  const a = value as Analysis
  const s = a.structure
  return (a.version === 1 || (a.version === analysisVersion && validStructure(a)))
    && typeof a.revision === 'string' && !!a.revision && typeof a.url === 'string' && /^https?:\/\//i.test(a.url)
    && (a.mobileMenuVersion === undefined || (Number.isSafeInteger(a.mobileMenuVersion) && a.mobileMenuVersion > 0))
    && (a.mobileMenuPending === undefined || a.mobileMenuPending === true)
    && (a.mobileMenu === undefined || (!!a.mobileMenu && mobileMenuTypes.includes(a.mobileMenu.type)
      && (a.mobileMenu.direction === null || directions.includes(a.mobileMenu.direction))
      && (a.mobileMenu.headerVisible == null || typeof a.mobileMenu.headerVisible === 'boolean')
      && (a.mobileMenu.backdrop === undefined || a.mobileMenu.backdrop === a.mobileMenu.overlay)
      && (a.mobileMenu.backdropStatus === undefined || (backdropStatuses.includes(a.mobileMenu.backdropStatus)
        && backdropFlag(a.mobileMenu.backdropStatus) === a.mobileMenu.overlay))
      && (a.mobileMenu.overlay === null || typeof a.mobileMenu.overlay === 'boolean')))
    && layouts.includes(a.heroLayout)
    && Array.isArray(a.sections) && a.sections.every(k => sections.includes(k))
    && (a.sectionCount ?? 0) === a.sections.filter(k => k !== 'footer').length
    && (a.sectionCount === null || Number.isSafeInteger(a.sectionCount))
    && !!a.components && components.every(k => a.components[k] === true || a.components[k] === null)
    && Array.isArray(a.technologies) && a.technologies.every(k => technologies.includes(k))
    && (s === null || (!!s && Array.isArray(s.entries) && s.entries.every(e => typeof e === 'string')
      && Number.isSafeInteger(s.partials) && s.partials >= 0))
}

function validStructure(a: Analysis) {
  return Array.isArray(a.sections) && Array.isArray(a.sectionLayouts)
    && a.sectionLayouts.length === a.sections.length
    && a.sectionLayouts.every(row => row && sectionKinds.includes(row.layout)
      && (row.imagePlacement === null || placements.includes(row.imagePlacement))
      && (row.columns === null || (Number.isSafeInteger(row.columns) && row.columns > 0)))
    && (a.heroBackground === null || typeof a.heroBackground === 'boolean')
    && a.heroVisualLayout !== undefined && layouts.includes(a.heroVisualLayout)
    && (a.ctaCount === null ? a.components?.cta === null
      : a.ctaCount !== undefined && Number.isSafeInteger(a.ctaCount) && a.ctaCount > 0 && a.components?.cta === true)
}

export function currentAnalysis(project: Project) {
  const a = project.analysis
  return a && a.version === analysisVersion && a.revision === project.lastIndexedRevision
    && a.url === project.deployedUrl ? a : undefined
}

export function needsAnalysis(project: Project) {
  return !currentAnalysis(project) || project.analysisPending === true
}

export function hasMenuCapture(project: Project) {
  const shot = project.screenshots?.['mobile-menu']
  return shot?.status === 'success' && shot.revision === project.lastIndexedRevision && shot.url === project.deployedUrl
}

export function completeMenu(a: Analysis, version = mobileMenuVersion) {
  const menu = a.mobileMenu
  // Unversioned measurements are always v1, even after the extractor advances.
  return (a.mobileMenuVersion ?? 1) === version && !a.mobileMenuPending
    && menu !== undefined && menu.direction !== undefined && menu.headerVisible !== undefined
    && menu.backdrop !== undefined && menu.backdropStatus !== undefined
}

export function needsMenu(project: Project) {
  const a = currentAnalysis(project)
  return !!a && hasMenuCapture(project) && !completeMenu(a)
}

export function detected(a: Analysis) {
  return components.filter(k => a.components[k])
}

export function describe(a: Analysis) {
  return [a.heroLayout + ' hero', (a.sectionCount ?? '?') + ' sections', ...detected(a)].join(' · ')
}
