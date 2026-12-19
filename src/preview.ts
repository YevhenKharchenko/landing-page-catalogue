import { currentLegalAnalysis, currentPrivacyShot, type Project } from '../core/catalogue.ts'
import { formatOf } from '../core/browse.ts'
import { describeCarousels } from '../core/carousel-filter.ts'
import { currentFooterAnalysis, describeFooter } from '../core/footer.ts'
import { currentAnalysis, describe } from '../core/analysis.ts'

const dialog = document.querySelector<HTMLDialogElement>('#preview-dialog')!
const columns = document.querySelector('#columns')!
const views = document.querySelector('#views')!
const labels = { desktop: 'Desktop', mobile: 'Mobile', 'mobile-menu': 'Mobile menu', privacy: 'Privacy Policy' }
type View = keyof typeof labels

export function link(text: string, href: string) {
  const anchor = document.createElement('a')
  anchor.href = href
  anchor.target = '_blank'
  anchor.rel = 'noopener'
  anchor.textContent = text
  return anchor
}

export function projectLinks(project: Project) {
  const links = document.createElement('div')
  links.className = 'links'
  links.append(link('GitHub ↗', project.repositoryUrl))
  if (project.deployedUrl) links.append(link('Website ↗', project.deployedUrl))
  return links
}

function column(project: Project, view: View) {
  const article = document.createElement('article')
  const heading = document.createElement('h3')
  heading.textContent = project.fullName
  const details = document.createElement('p')
  details.textContent = [
    'Created ' + (project.createdAt?.slice(0, 10) ?? 'Unknown'),
    'Legal · ' + formatOf(project),
    project.indexingStatus,
    project.lastIndexedRevision?.slice(0, 8),
  ].filter(Boolean).join('  /  ')
  details.title = project.lastIndexedRevision ?? ''
  const analysis = currentAnalysis(project)
  if (analysis) details.append(document.createElement('br'), describe(analysis).replace('accordion', 'Accordion'))
  const links = projectLinks(project)
  const policy = view === 'privacy' ? currentLegalAnalysis(project)?.privacy : null
  if (policy) links.append(link('Privacy Policy (' + policy.format + ') ↗', policy.url))
  const shot = view === 'privacy' ? currentPrivacyShot(project) : project.screenshots?.[view]
  const frame = document.createElement('div')
  frame.className = 'shot'
  frame.textContent = shot?.status === 'not-applicable' ? 'Not applicable' : 'Screenshot unavailable'
  if (view === 'privacy') {
    frame.textContent = !policy ? 'Privacy Policy unavailable'
      : policy.format === 'PDF' ? 'PDF document · No screenshot' : 'Privacy screenshot unavailable'
  }
  if (shot?.path) {
    const url = import.meta.env.BASE_URL + shot.path
    const full = link('Full size ↗', url)
    links.append(full)
    const image = document.createElement('img')
    image.alt = project.fullName + ' — ' + labels[view]
    image.onerror = () => {
      frame.textContent = 'Screenshot unavailable'
      full.remove()
    }
    image.src = url
    frame.replaceChildren(image)
    if (view !== 'privacy' && (shot.status === 'failed' || shot.revision !== project.lastIndexedRevision || shot.url !== project.deployedUrl)) {
      details.append(' / Previous capture')
    }
  }
  const metadata = document.createElement('div')
  metadata.append(details)
  if (view !== 'privacy') {
    const disclosure = document.createElement('details')
    const title = document.createElement('summary')
    const [count, ...items] = describeCarousels(project)
    title.textContent = 'Carousels · ' + count
    disclosure.append(title)
    for (const item of items) {
      const line = document.createElement('p')
      line.textContent = item
      disclosure.append(line)
    }
    metadata.append(disclosure)
  }
  const footer = currentFooterAnalysis(project)
  if (footer && view !== 'privacy') {
    const disclosure = document.createElement('details')
    const title = document.createElement('summary')
    title.textContent = 'Footer details'
    disclosure.append(title)
    for (const width of ['desktop', 'mobile'] as const) {
      const line = document.createElement('p')
      line.textContent = labels[width] + ' · ' + describeFooter(footer[width])
      disclosure.append(line)
    }
    metadata.append(disclosure)
  }
  article.append(heading, metadata, links, frame)
  return article
}

export function openPreview(projects: Project[]) {
  document.querySelector('#heading')!.textContent = projects.length === 1 ? 'Project preview' : 'Compare projects'
  const kinds = Object.keys(labels) as View[]
  function display(view: View) {
    for (const button of views.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.value === view))
    }
    columns.className = view
    columns.replaceChildren(...projects.map(project => column(project, view)))
    columns.scrollTop = 0
  }
  views.replaceChildren(...kinds.map(kind => {
    const button = document.createElement('button')
    button.value = kind
    button.textContent = labels[kind]
    button.onclick = () => display(kind)
    return button
  }))
  display(kinds.find(kind => kind !== 'privacy' && projects.some(p => p.screenshots?.[kind]?.path)) ?? 'desktop')
  columns.scrollLeft = 0
  dialog.showModal()
}

document.querySelector<HTMLButtonElement>('#close')!.onclick = () => dialog.close()
dialog.onclose = () => columns.replaceChildren()
