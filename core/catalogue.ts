import { isAnalysis, type Analysis } from './analysis.ts'
import { isCarouselAnalysis, type CarouselAnalysis } from './carousel.ts'
import { isHeaderView, type HeaderAnalysis } from './header.ts'
import { isFooterView, type FooterAnalysis } from './footer.ts'
import { isContainerView, type ContainerAnalysis } from './container.ts'

export interface CatalogueConfig {
  schemaVersion: 1
  sourceAccount: string | null
  include: string[]
  exclude: string[]
}

export interface Catalogue {
  schemaVersion: 1
  projects: Project[]
}

export const shotKinds = ['desktop', 'mobile', 'mobile-menu', 'thumbnail'] as const
export const privacyShotKinds = ['desktop'] as const
export const privacyCaptureMode = 'viewport-1440x900' as const
export type ShotKind = typeof shotKinds[number]
export interface Shot {
  status: 'success' | 'failed' | 'not-applicable'
  path: string | null
  revision: string | null
  url: string | null
}

export const legalFormats = ['HTML', 'PDF', 'Mixed', 'Unknown'] as const
export const privacyFormats = ['HTML', 'PDF', 'Unknown'] as const
export const privacyNavigations = ['full', 'return-only', 'unknown', 'not-applicable'] as const

export const legalAnalysisVersion = 1
export interface LegalDocument {
  url: string
  format: 'HTML' | 'PDF'
}

export interface LegalAnalysis {
  version: number
  revision: string
  url: string
  privacy: LegalDocument | null
  terms: LegalDocument | null
  privacyNavigation: typeof privacyNavigations[number]
}

export interface Project {
  containerAnalysis?: ContainerAnalysis
  containerAnalysisPending?: true
  carouselAnalysis?: CarouselAnalysis
  carouselAnalysisPending?: true
  footerAnalysis?: FooterAnalysis
  footerAnalysisPending?: true
  headerAnalysis?: HeaderAnalysis
  headerAnalysisPending?: true
  legalAnalysis?: LegalAnalysis
  legalAnalysisPending?: true
  analysis?: Analysis
  analysisPending?: true
  legalFormat?: typeof legalFormats[number]
  fullName: string
  repositoryUrl: string
  deployedUrl: string | null
  createdAt: string | null
  lastIndexedRevision: string | null
  indexingStatus: 'unknown' | 'pending' | 'indexed' | 'failed'
  screenshots?: Partial<Record<ShotKind, Shot>>
  privacyScreenshots?: { desktop?: Shot & { mode?: typeof privacyCaptureMode } }
}

export function currentLegalAnalysis(project: Project) {
  const a = project.legalAnalysis
  return a && a.version === legalAnalysisVersion && a.revision === project.lastIndexedRevision
    && a.url === project.deployedUrl ? a : undefined
}

export function needsLegalAnalysis(project: Project) {
  return !currentLegalAnalysis(project) || project.legalAnalysisPending === true
}

export function currentPrivacyShot(project: Project) {
  const analysis = currentLegalAnalysis(project)
  const shot = project.privacyScreenshots?.desktop
  if (!analysis || project.legalAnalysisPending || analysis.privacy?.format !== 'HTML'
    || new URL(analysis.privacy.url).origin !== new URL(analysis.url).origin) return
  return shot?.status === 'success' && shot.path && shot.mode === privacyCaptureMode
    && shot.revision === analysis.revision && shot.url === analysis.privacy.url ? shot : undefined
}

export function legalFacts(project: Project) {
  const legalAnalysis = currentLegalAnalysis(project) ?? null
  return {
    legalAnalysis,
    privacyFormat: legalAnalysis?.privacy?.format ?? null,
    privacyNavigation: legalAnalysis?.privacyNavigation ?? null,
    privacyUrl: legalAnalysis?.privacy?.url ?? null,
    termsFormat: legalAnalysis?.terms?.format ?? null,
    termsUrl: legalAnalysis?.terms?.url ?? null,
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

const account = /^[a-z0-9][a-z0-9-]*$/i

function isFullName(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const [owner, repo, ...extra] = value.split('/')
  return account.test(owner) && !!repo && /^[\w.-]+$/.test(repo)
    && repo !== '.' && repo !== '..' && extra.length === 0
}

function uniqueNames(names: string[]) {
  return new Set(names.map(name => name.toLowerCase())).size === names.length
}

export function isConfig(value: unknown): value is CatalogueConfig {
  return isRecord(value) && value.schemaVersion === 1
    && (value.sourceAccount === null ||
      (typeof value.sourceAccount === 'string' && account.test(value.sourceAccount)))
    && Array.isArray(value.include) && value.include.every(isFullName)
    && Array.isArray(value.exclude) && value.exclude.every(isFullName)
    && uniqueNames([...value.include, ...value.exclude])
}

function isWebUrl(value: unknown): value is string {
  if (typeof value !== 'string' || !URL.canParse(value)) return false
  const url = new URL(value)
  return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password
}

function validDocument(value: unknown): value is LegalDocument | null {
  if (value === null) return true
  if (!isRecord(value) || !isWebUrl(value.url)) return false
  const path = new URL(value.url).pathname
  return (value.format === 'PDF' && /\.pdf$/i.test(path))
    || (value.format === 'HTML' && /\.html?$/i.test(path))
}

function validLegalAnalysis(value: unknown) {
  if (!isRecord(value) || typeof value.version !== 'number' || !Number.isSafeInteger(value.version)
    || value.version < 1 || typeof value.revision !== 'string' || !value.revision.trim()
    || !isWebUrl(value.url) || !validDocument(value.privacy) || !validDocument(value.terms)) return false
  const nav = value.privacyNavigation
  if (!value.privacy) return nav === 'unknown'
  if (value.privacy.format === 'PDF') return nav === 'not-applicable'
  return nav === 'full' || nav === 'return-only' || nav === 'unknown'
}

function validScreenshots(value: unknown, name: string, privacy = false) {
  const kinds = privacy ? privacyShotKinds : shotKinds
  return isRecord(value) && Object.entries(value).every(([kind, shot]) => {
    if (!kinds.some(k => k === kind) || !isRecord(shot)) return false
    const expected = 'screenshots/' + name + (privacy ? '/privacy/' : '/') + kind + '.webp'
    if (privacy && (!isWebUrl(shot.url) || typeof shot.revision !== 'string' || !shot.revision.trim())) return false
    // Unmarked desktop records are legacy full-page captures and need refreshing.
    if (privacy && shot.mode !== undefined && shot.mode !== privacyCaptureMode) return false
    return (shot.revision === null || typeof shot.revision === 'string')
      && (shot.url === null || isWebUrl(shot.url))
      && ((shot.status === 'success' && shot.path === expected)
        || (shot.status === 'failed' && (shot.path === null || shot.path === expected))
        || (shot.status === 'not-applicable' && kind === 'mobile-menu' && shot.path === null))
  })
}

function isProject(value: unknown): value is Project {
  if (!isRecord(value) || !isFullName(value.fullName)) return false
  if (value.carouselAnalysis !== undefined && !isCarouselAnalysis(value.carouselAnalysis)) return false
  if (value.carouselAnalysisPending !== undefined && value.carouselAnalysisPending !== true) return false
  if (value.containerAnalysisPending !== undefined && value.containerAnalysisPending !== true) return false
  for (const [analysis, validView] of [[value.headerAnalysis, isHeaderView], [value.footerAnalysis, isFooterView],
    [value.containerAnalysis, isContainerView]] as const) {
    if (analysis !== undefined && (!isRecord(analysis) || typeof analysis.version !== 'number'
      || !Number.isSafeInteger(analysis.version) || analysis.version < 1 || !isWebUrl(analysis.url)
      || typeof analysis.revision !== 'string' || !analysis.revision.trim()
      || !validView(analysis.desktop) || !validView(analysis.mobile))) return false
  }
  if (value.footerAnalysisPending !== undefined && value.footerAnalysisPending !== true) return false
  if (value.headerAnalysisPending !== undefined && value.headerAnalysisPending !== true) return false
  const { repositoryUrl, deployedUrl, createdAt, lastIndexedRevision, indexingStatus } = value
  return typeof repositoryUrl === 'string'
    && repositoryUrl.toLowerCase() === 'https://github.com/' + value.fullName.toLowerCase()
    && (deployedUrl === null || isWebUrl(deployedUrl))
    && (value.analysis === undefined || isAnalysis(value.analysis))
    && (value.legalAnalysis === undefined || validLegalAnalysis(value.legalAnalysis))
    && (value.legalAnalysisPending === undefined || value.legalAnalysisPending === true)
    && (value.analysisPending === undefined || value.analysisPending === true)
    && (value.legalFormat === undefined || legalFormats.some(format => format === value.legalFormat))
    && (value.screenshots === undefined || validScreenshots(value.screenshots, value.fullName))
    && (value.privacyScreenshots === undefined || validScreenshots(value.privacyScreenshots, value.fullName, true))
    && (createdAt === null || (typeof createdAt === 'string'
      && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/.test(createdAt)
      && Number.isFinite(Date.parse(createdAt))))
    && (lastIndexedRevision === null ||
      (typeof lastIndexedRevision === 'string' && lastIndexedRevision.trim().length > 0))
    && (indexingStatus === 'unknown' || indexingStatus === 'pending'
      || indexingStatus === 'indexed' || indexingStatus === 'failed')
}

export function isCatalogue(value: unknown): value is Catalogue {
  return isRecord(value) && value.schemaVersion === 1
    && Array.isArray(value.projects) && value.projects.every(isProject)
    && uniqueNames(value.projects.map(project => project.fullName))
}

export function searchProjects(projects: readonly Project[], query: string) {
  const term = query.trim().toLowerCase()
  return projects.filter(project => project.fullName.toLowerCase().includes(term))
}
