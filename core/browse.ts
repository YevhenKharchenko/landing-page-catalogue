import { searchProjects, type Project } from './catalogue.ts'
import { currentAnalysis, detected } from './analysis.ts'

export const pageSize = 24
export const nameOf = (project: Project) => project.fullName.split('/')[1]
export const yearOf = (project: Project) => project.createdAt?.slice(0, 4) ?? 'Unknown'
export const formatOf = (project: Project) => project.legalFormat ?? 'Unknown'

interface Options {
  query?: string
  legal?: string
  year?: string
  layout?: string
  component?: string
  sort?: string
  page?: number
}

export function filterProjects(projects: readonly Project[], {
  query = '', legal, year, layout, component, sort = 'newest',
}: Options = {}) {
  const matches = searchProjects(projects, query).filter(project => {
    const a = currentAnalysis(project)
    return (!legal || formatOf(project) === legal) && (!year || yearOf(project) === year)
      && (!layout || (a?.heroLayout ?? 'unanalysed') === layout)
      && (!component || (a && detected(a).some(k => k === component)))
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
