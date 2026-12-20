import { currentLegalAnalysis, currentPrivacyShot, type Project } from '../core/catalogue.ts'
import { formatOf } from '../core/browse.ts'
import { describeCarousels } from '../core/carousel-filter.ts'
import { currentFooterAnalysis, describeFooter } from '../core/footer.ts'
import { currentAnalysis, describe } from '../core/analysis.ts'

const dialog = document.querySelector<HTMLDialogElement>('#preview-dialog')!
const columns = document.querySelector<HTMLElement>('#columns')!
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

interface Traversal {
  index: number
  selected: ReadonlyMap<string, Project>
  limit: number
  toggleSelection(project: Project): void
  restore(position: number): void
}

const previous = document.querySelector<HTMLButtonElement>('#previous-project')!
const next = document.querySelector<HTMLButtonElement>('#next-project')!
const position = document.querySelector<HTMLElement>('#position')!
const selection = document.querySelector<HTMLElement>('#preview-selection')!
const toggle = document.querySelector<HTMLButtonElement>('#toggle-project')!
const compare = document.querySelector<HTMLButtonElement>('#preview-compare')!
const heading = document.querySelector<HTMLElement>('#heading')!
const kinds = Object.keys(labels) as View[]
const storageKey = 'catalogue.preview.view'
let preferred: View | undefined
try {
  const saved = sessionStorage.getItem(storageKey)
  preferred = kinds.find(kind => kind === saved)
} catch { /* Storage may be blocked. Keep the preference in memory. */ }

export function openPreview(projects: Project[], traversal?: Traversal) {
  let index = traversal?.index ?? 0
  let comparison = traversal ? undefined : projects
  let view = preferred ?? kinds.find(kind => kind !== 'privacy' &&
    (comparison ?? [projects[index]]).some(p => p.screenshots?.[kind]?.path)) ?? 'desktop'

  function updateSelection() {
    if (!traversal || comparison) return
    const { selected, limit } = traversal
    const included = selected.has(projects[index].fullName)
    const full = !included && selected.size >= limit
    if (full && document.activeElement === toggle) compare.focus()
    toggle.disabled = full
    toggle.textContent = included ? 'Remove from compare' : toggle.disabled ? 'Limit reached' : 'Add to compare'
    compare.disabled = selected.size < 2
    compare.textContent = 'Compare (' + selected.size + '/' + limit + ')'
  }

  function updateNavigation() {
    const list = comparison ?? projects
    let current = index
    if (comparison) {
      // Derive the active column from native scrolling, including touch gestures.
      const range = Math.max(1, columns.scrollWidth - columns.clientWidth)
      const fraction = Math.min(1, Math.max(0, columns.scrollLeft / range))
      current = Math.round(fraction * (list.length - 1))
    }
    const text = (current + 1) + ' of ' + list.length
    const label = text + ', ' + list[current].fullName
    if (position.getAttribute('aria-label') === label) return
    position.textContent = text
    position.setAttribute('aria-label', label)
    const focused = document.activeElement
    previous.disabled = current === 0
    next.disabled = current === list.length - 1
    if (focused === previous && previous.disabled) next.focus()
    if (focused === next && next.disabled) previous.focus()
  }

  function display() {
    heading.textContent = comparison ? 'Compare projects' : 'Project preview'
    selection.hidden = !!comparison
    for (const button of views.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.value === view))
    }
    columns.className = view
    columns.replaceChildren(...(comparison ?? [projects[index]]).map(project => column(project, view)))
    columns.scrollTop = 0
    updateSelection()
    updateNavigation()
  }

  function move(step: number) {
    if (comparison) {
      columns.scrollBy({ left: step * (columns.scrollWidth - columns.clientWidth) / (comparison.length - 1) })
    } else {
      index += step
      display()
    }
  }
  previous.onclick = () => move(-1)
  next.onclick = () => move(1)
  toggle.onclick = () => {
    if (!traversal) return
    traversal.toggleSelection(projects[index])
    updateSelection()
  }
  compare.onclick = () => {
    if (!traversal) return
    comparison = [...traversal.selected.values()]
    display()
    dialog.querySelector<HTMLButtonElement>('#close')!.focus()
  }
  dialog.onkeydown = event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const button = event.key === 'ArrowLeft' ? previous : event.key === 'ArrowRight' ? next : null
    if (button && button.getClientRects().length) {
      event.preventDefault()
      button.click()
    }
  }
  views.replaceChildren(...kinds.map(kind => {
    const button = document.createElement('button')
    button.value = kind
    button.textContent = labels[kind]
    button.onclick = () => {
      preferred = kind
      try { sessionStorage.setItem(storageKey, kind) } catch { /* In-memory only. */ }
      if (view === kind) return
      view = kind
      display()
    }
    return button
  }))
  display()
  columns.scrollLeft = 0
  dialog.showModal()
  columns.onscroll = () => { if (comparison) updateNavigation() }
  dialog.onclose = () => {
    columns.replaceChildren()
    columns.onscroll = null
    traversal?.restore(index)
  }
}

document.querySelector<HTMLButtonElement>('#close')!.onclick = () => dialog.close()
