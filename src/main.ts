import { isCatalogue, legalFormats, privacyFormats, privacyNavigations, type Project } from '../core/catalogue.ts'
import { browse, filterProjects, formatOf, nameOf, pageSize, yearOf } from '../core/browse.ts'
import { carouselData } from '../core/carousel-filter.ts'
import { openPreview, projectLinks } from './preview.ts'
import { setupFilters } from './filters.ts'
import { backdropStatuses, components, currentAnalysis, directions, layouts, mobileMenuTypes } from '../core/analysis.ts'

const form = document.querySelector('form')!
const search = document.querySelector('input')!
const legal = document.querySelector<HTMLSelectElement>('#legal')!
const privacyFormat = document.querySelector<HTMLSelectElement>('#privacy-format')!
const privacyNavigation = document.querySelector<HTMLSelectElement>('#privacy-navigation')!
const year = document.querySelector<HTMLSelectElement>('#year')!
const sort = document.querySelector<HTMLSelectElement>('#sort')!
const layout = document.querySelector<HTMLSelectElement>('#layout')!
const mobileMenuType = document.querySelector<HTMLSelectElement>('#mobile-menu-type')!
const menuBackdrop = document.querySelector<HTMLSelectElement>('#menu-backdrop')!
const menuDirection = document.querySelector<HTMLSelectElement>('#menu-direction')!
function booleanFilter(id: string) {
  const value = document.querySelector<HTMLSelectElement>(id)!.value
  return value ? value === 'true' : undefined
}
const options = document.querySelector<HTMLElement>('#component-options')!

const grid = document.querySelector('ul')!
const message = document.querySelector('section')!
const quickPages = document.querySelector<HTMLElement>('#quick-pages')!
const [back, forward] = quickPages.querySelectorAll('button')
const indicator = quickPages.querySelector('span')!
const pagination = document.querySelector('nav')!
const compare = document.querySelector<HTMLButtonElement>('#compare')!
const selected = new Map<string, Project>()
const limit = 3

function showMessage(title: string, detail: string) {
  message.hidden = false
  message.querySelector('h2')!.textContent = title
  message.querySelector('p')!.textContent = detail
}

function button(label: string, action: () => void) {
  const element = document.createElement('button')
  element.textContent = label
  element.onclick = action
  return element
}

function updateSelection() {
  document.querySelector('aside')!.hidden = !selected.size
  compare.textContent = 'Compare (' + selected.size + '/' + limit + ')'
  compare.disabled = selected.size < 2
  document.querySelector('#selection')!.replaceChildren(...Array.from(selected.values(), project =>
    button(nameOf(project) + ' ×', () => {
      selected.delete(project.fullName)
      updateSelection()
    })))
  for (const box of grid.querySelectorAll('input')) {
    box.checked = selected.has(box.value)
    box.disabled = !box.checked && selected.size >= limit
  }
}

compare.onclick = () => openPreview([...selected.values()])
document.querySelector<HTMLButtonElement>('#clear')!.onclick = () => {
  selected.clear()
  updateSelection()
}

function toggleSelection(project: Project) {
  if (selected.has(project.fullName)) selected.delete(project.fullName)
  else if (selected.size < limit) selected.set(project.fullName, project)
  updateSelection()
}

function cardDetails(project: Project) {
  const details = document.createElement('p')
  const analysis = currentAnalysis(project)
  const count = analysis?.sectionCount
  const hero = analysis?.heroLayout
  const menu = analysis?.mobileMenu?.type
  const scan = carouselData(project)
  const carouselCount = scan?.carousels.length
  const structure = [
    hero && hero !== 'unknown' && hero + ' hero',
    count != null && count + (count === 1 ? ' section' : ' sections'),
  ].filter(Boolean).join(' · ')
  const features = [
    menu && menu !== 'unknown' && menu + ' menu',
    scan?.status === 'complete' ? carouselCount + (carouselCount === 1 ? ' carousel' : ' carousels')
      : (carouselCount || analysis?.components.carousel) && 'Carousel detected',
  ].filter(Boolean).join(' · ')
  if (!structure && !features) details.textContent = 'Structure unavailable'
  if (structure) details.append(structure)
  if (structure && features) details.append(document.createElement('br'))
  if (features) details.append(features)
  return details
}

function projectCard(project: Project, open: () => void) {
  const card = document.createElement('li')
  const preview = button('Open preview', open)
  preview.className = 'preview'
  preview.setAttribute('aria-label', 'Preview ' + project.fullName)
  const path = project.screenshots?.thumbnail?.path
  if (path) {
    const image = document.createElement('img')
    image.loading = 'lazy'
    image.decoding = 'async'
    image.alt = ''
    image.onerror = () => preview.textContent = 'Thumbnail unavailable'
    image.src = import.meta.env.BASE_URL + path
    preview.replaceChildren(image)
  }
  const title = document.createElement('h2')
  title.textContent = nameOf(project)
  title.title = project.fullName
  const label = document.createElement('label')
  const box = document.createElement('input')
  box.type = 'checkbox'
  box.value = project.fullName
  box.setAttribute('aria-label', 'Compare ' + project.fullName)
  box.onchange = () => toggleSelection(project)
  label.append(box, 'Compare')
  const links = projectLinks(project)
  links.append(label)
  card.append(preview, title, cardDetails(project), links)
  return card
}

async function loadCatalogue() {
  const response = await fetch(import.meta.env.BASE_URL + 'data/browse.json')
  if (!response.ok) throw new Error('Catalogue request failed: ' + response.status)
  const data: unknown = await response.json()
  if (!isCatalogue(data)) throw new Error('Invalid catalogue format')
  const { projects } = data
  for (const key of [...layouts, 'unanalysed']) {
    layout.add(new Option(key[0].toUpperCase() + key.slice(1), key))
  }
  for (const edge of directions) menuDirection.add(new Option('From ' + edge, edge))
  for (const key of mobileMenuTypes) {
    mobileMenuType.add(new Option(key[0].toUpperCase() + key.slice(1), key))
  }
  for (const format of legalFormats) {
    if (projects.some(p => formatOf(p) === format)) legal.add(new Option(format))
  }
  for (const format of privacyFormats) privacyFormat.add(new Option(format))
  for (const value of [...new Set(projects.map(yearOf))].sort().reverse()) year.add(new Option(value))

  const filters = setupFilters(form, projects, () => render())
  function render(page = 1) {
    const checked = [...options.querySelectorAll<HTMLInputElement>('input:checked')]
    const required = components.filter(key => checked.some(input => input.value === key))
    const criteria = {
      ...filters.structure(),
      ...filters.views(),
      query: search.value, legal: legal.value, year: year.value, sort: sort.value, page,
      privacyFormat: privacyFormats.find(value => value === privacyFormat.value),
      privacyNavigation: privacyNavigations.find(value => value === privacyNavigation.value),
      mobileMenuDirection: menuDirection.value, mobileMenuBackdrop: backdropStatuses.find(status => status === menuBackdrop.value),
      mobileMenuHeaderVisible: booleanFilter('#menu-header'),
      layout: layout.value, mobileMenuType: mobileMenuType.value, component: required,
    }
    const { items, total, pages, current } = browse(projects, criteria)
    document.querySelector('#count')!.textContent = String(total)
    filters.update(total)
    grid.replaceChildren(...items.map((project, offset) => projectCard(project, () => {
      const index = (current - 1) * pageSize + offset
      openPreview(filterProjects(projects, criteria), {
        index, selected, limit, toggleSelection,
        restore(position) {
          const target = Math.floor(position / pageSize) + 1
          if (target !== current) render(target)
          const card = grid.querySelectorAll<HTMLButtonElement>('.preview')[position % pageSize]
          card.focus({ preventScroll: true })
          if (position !== index) card.scrollIntoView({ block: 'center' })
        },
      })
    })))
    updateSelection()
    message.hidden = true
    if (!projects.length) showMessage('No projects yet', 'Landing pages will appear here once indexed.')
    else if (!total) showMessage('No matching projects', 'Try another repository name or reset filters.')

    pagination.replaceChildren()
    quickPages.hidden = pages <= 1
    if (pages <= 1) return
    function goTo(next: number, control?: HTMLButtonElement) {
      render(next)
      window.scrollTo(0, 0)
      const target = control?.disabled ? (control === back ? forward : back) : control
      const focus = target ?? grid.querySelector<HTMLButtonElement>('.preview')!
      focus.focus({ preventScroll: true })
      if (focus.getBoundingClientRect().top >= window.innerHeight) focus.scrollIntoView({ block: 'center' })
    }
    indicator.textContent = current + ' / ' + pages
    indicator.setAttribute('aria-label', 'Page ' + current + ' of ' + pages)
    back.onclick = () => goTo(current - 1, back)
    forward.onclick = () => goTo(current + 1, forward)
    const previous = button('Previous', () => goTo(current - 1))
    const next = button('Next', () => goTo(current + 1))
    back.disabled = previous.disabled = current === 1
    forward.disabled = next.disabled = current === pages
    const picker = document.createElement('select')
    picker.setAttribute('aria-label', 'Page')
    for (let i = 1; i <= pages; i++) picker.add(new Option('Page ' + i + ' of ' + pages, String(i)))
    picker.value = String(current)
    picker.onchange = () => goTo(Number(picker.value))
    pagination.append(previous, picker, next)
  }

  document.querySelector('fieldset')!.disabled = false
  render()
}

loadCatalogue().catch(error => {
  console.error(error)
  showMessage('Couldn’t load the catalogue', 'Refresh the page to try again.')
})
