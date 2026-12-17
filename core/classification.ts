import type { CatalogueConfig, Project } from './catalogue.ts'
import type { Evidence } from './evidence.ts'

export type Candidate = Pick<Project, 'fullName' | 'repositoryUrl' | 'createdAt' | 'deployedUrl'> & {
  hasPages: boolean | null
}

export type Decision = 'accepted' | 'rejected' | 'needs review'

export function classify(repo: Candidate, evidence: Evidence, config: CatalogueConfig) {
  const { page, tree } = evidence
  const reasons: string[] = []
  const name = repo.fullName.toLowerCase()
  const recent = !!repo.createdAt && repo.createdAt >= '2024-08'
  if (repo.createdAt) reasons.push(recent
    ? 'Created in or after the August 2024 landing-page sample'
    : 'Predates the August 2024 landing-page sample')
  const landing = !!page?.footer && page.sections >= 2
  const modular = !!tree?.entries.includes('src/index.html') && tree.partials >= 4
  const legal = !!page?.links.length || !!tree?.legalFiles.length

  let automatic: Decision
  if (repo.hasPages === false) {
    automatic = 'rejected'
    reasons.push('GitHub Pages disabled')
  } else if (!repo.hasPages || !repo.deployedUrl) {
    automatic = 'needs review'
    reasons.push('Missing Pages status or deployment URL')
  } else if (legal && (landing || modular)) {
    automatic = 'accepted'
    reasons.push(landing ? 'Multi-section landing page with footer' : 'HTML entry with section partials')
    reasons.push(page?.links.length ? 'Linked legal document' : 'Legal document in source tree')
  } else if (modular && landing && recent) {
    automatic = 'accepted'
    reasons.push('Multi-section site matches the sampled modular project layout despite missing legal documents')
  } else if (!legal && !page?.footer && tree?.vitePromo && page?.title === 'New App Template') {
    automatic = 'rejected'
    reasons.push('Vite starter title and promo partial without a footer or legal documents')
  } else if (evidence.errors.length || !page || legal || modular) {
    automatic = 'needs review'
    reasons.push('Incomplete or conflicting structural evidence')
  } else if (/\/goit-.*-hw-\d+$/.test(name) || (!landing && !recent)) {
    automatic = 'rejected'
    reasons.push(name.includes('-hw-') ? 'Coursework naming and no legal documents'
      : 'Older project without multi-section footer layout or legal documents')
  } else {
    automatic = 'needs review'
    reasons.push('Possible landing page without sufficient supporting legal or source evidence')
  }
  const manual = override(config, repo.fullName)
  const decision = manual ?? automatic
  if (manual) reasons.push('Manual ' + (decision === 'accepted' ? 'include' : 'exclude'))
  return { fullName: repo.fullName, createdAt: repo.createdAt, automatic, decision, reasons, evidence }
}

export function override(config: CatalogueConfig, name: string): Decision | undefined {
  const matches = (entry: string) => entry.toLowerCase() === name.toLowerCase()
  if (config.exclude.some(matches)) return 'rejected'
  if (config.include.some(matches)) return 'accepted'
}

export function setOverride(config: CatalogueConfig, name: string, action: 'add' | 'remove') {
  const keep = (entry: string) => entry.toLowerCase() !== name.toLowerCase()
  const next = { ...config, include: config.include.filter(keep), exclude: config.exclude.filter(keep) }
  next[action === 'add' ? 'include' : 'exclude'].push(name)
  return next
}

export function project(repo: Candidate, revision: string | null): Project {
  const { fullName, repositoryUrl, deployedUrl, createdAt } = repo
  return { fullName, repositoryUrl, deployedUrl, createdAt, lastIndexedRevision: revision,
    indexingStatus: revision ? 'indexed' : 'pending' }
}
