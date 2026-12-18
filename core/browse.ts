import { searchProjects, type Project } from './catalogue.ts'
import { backdropStatus, type BackdropStatus, currentAnalysis, menuFacts, type Analysis } from './analysis.ts'

export const pageSize = 24
export const nameOf = (project: Project) => project.fullName.split('/')[1]
export const yearOf = (project: Project) => project.createdAt?.slice(0, 4) ?? 'Unknown'
export const formatOf = (project: Project) => project.legalFormat ?? 'Unknown'

type Component = keyof Analysis['components']

interface Options {
  query?: string
  legal?: string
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

export function filterProjects(projects: readonly Project[], {
  query = '', legal, year, layout, mobileMenuType, mobileMenuDirection, mobileMenuBackdrop, mobileMenuHeaderVisible,
  component = [], sort = 'newest',
}: Options = {}) {
  const required = typeof component === 'string' ? [component] : component
  const status = typeof mobileMenuBackdrop === 'boolean'
    ? (mobileMenuBackdrop ? 'present' : 'absent') : mobileMenuBackdrop
  const matches = searchProjects(projects, query).filter(project => {
    const a = currentAnalysis(project)
    const menu = menuFacts(a?.mobileMenu)
    return (!legal || formatOf(project) === legal) && (!year || yearOf(project) === year)
      && (!layout || (a?.heroLayout ?? 'unanalysed') === layout)
      && (!mobileMenuType || (menu.mobileMenuType ?? 'unknown') === mobileMenuType)
      && (!mobileMenuDirection || menu.mobileMenuDirection === mobileMenuDirection)
      && (status == null || backdropStatus(a?.mobileMenu) === status)
      && (mobileMenuHeaderVisible == null || menu.mobileMenuHeaderVisible === mobileMenuHeaderVisible)
      && required.every(key => a?.components[key] === true)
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
