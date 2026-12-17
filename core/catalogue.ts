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

export interface Project {
  fullName: string
  repositoryUrl: string
  deployedUrl: string | null
  createdAt: string | null
  lastIndexedRevision: string | null
  indexingStatus: 'unknown' | 'pending' | 'indexed' | 'failed'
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

function isProject(value: unknown): value is Project {
  if (!isRecord(value) || !isFullName(value.fullName)) return false
  const { repositoryUrl, deployedUrl, createdAt, lastIndexedRevision, indexingStatus } = value
  return typeof repositoryUrl === 'string'
    && repositoryUrl.toLowerCase() === 'https://github.com/' + value.fullName.toLowerCase()
    && (deployedUrl === null || isWebUrl(deployedUrl))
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
