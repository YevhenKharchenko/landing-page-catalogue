import { isCatalogue, legalFormats, type Project } from '../core/catalogue.ts'
import { browse, formatOf, nameOf, yearOf } from '../core/browse.ts'
import { openPreview, projectLinks } from './preview.ts'
import { backdropStatuses, components, currentAnalysis, directions, layouts, mobileMenuTypes } from '../core/analysis.ts'

const form = document.querySelector('form')!
const search = document.querySelector('input')!
const legal = document.querySelector<HTMLSelectElement>('#legal')!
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
const component = document.querySelector<HTMLButtonElement>('#component')!
const options = document.querySelector<HTMLElement>('#component-options')!
const componentFilter = component.parentElement!

function toggleComponents(open: boolean) {
  component.setAttribute('aria-expanded', String(open))
  options.hidden = !open
  if (open) {
    const box = component.getBoundingClientRect()
    const below = innerHeight - box.bottom
    const needed = options.offsetHeight + 6
    // Keep the next row of controls reachable on two-column screens.
    const preferAbove = matchMedia('(max-width: 850px)').matches && box.top >= needed
    options.classList.toggle('above', preferAbove || (below < needed && box.top > below))
  }
}

component.onclick = () => toggleComponents(options.hidden === true)
componentFilter.onkeydown = event => {
  if (event.key === 'Escape' && !options.hidden) {
    toggleComponents(false)
    component.focus()
  }
}
function dismissComponents(event: Event) {
  if (!options.hidden && !componentFilter.contains(event.target as Node)) toggleComponents(false)
}
document.addEventListener('pointerdown', dismissComponents)
document.addEventListener('focusin', dismissComponents)

const grid = document.querySelector('ul')!
const message = document.querySelector('section')!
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

function projectCard(project: Project) {
  const card = document.createElement('li')
  const preview = button('Open preview', () => openPreview([project]))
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
  const details = document.createElement('p')
  const analysis = currentAnalysis(project)
  details.textContent = (project.createdAt?.slice(0, 10) ?? 'Date unknown') + ' · Legal ' + formatOf(project)
  if (analysis?.mobileMenu) details.append(' · ' + analysis.mobileMenu.type + ' menu')
  if (analysis) details.append(' · ' + analysis.heroLayout + ' hero')
  const label = document.createElement('label')
  const box = document.createElement('input')
  box.type = 'checkbox'
  box.value = project.fullName
  box.setAttribute('aria-label', 'Compare ' + project.fullName)
  box.onchange = () => {
    if (box.checked && selected.size < limit) selected.set(box.value, project)
    else selected.delete(box.value)
    updateSelection()
  }
  label.append(box, 'Compare')
  const links = projectLinks(project)
  links.append(label)
  card.append(preview, title, details, links)
  return card
}

async function loadCatalogue() {
  const response = await fetch(import.meta.env.BASE_URL + 'data/catalogue.json')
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
  for (const value of [...new Set(projects.map(yearOf))].sort().reverse()) year.add(new Option(value))

  function render(page = 1) {
    const checked = [...options.querySelectorAll<HTMLInputElement>('input:checked')]
    const required = components.filter(key => checked.some(input => input.value === key))
    component.textContent = required.length ? 'Components (' + required.length + ')' : 'All components'
    const { items, total, pages, current } = browse(projects, {
      query: search.value, legal: legal.value, year: year.value, sort: sort.value, page,
      mobileMenuDirection: menuDirection.value, mobileMenuBackdrop: backdropStatuses.find(status => status === menuBackdrop.value),
      mobileMenuHeaderVisible: booleanFilter('#menu-header'),
      layout: layout.value, mobileMenuType: mobileMenuType.value, component: required,
    })
    document.querySelector('#count')!.textContent = String(total)
    grid.replaceChildren(...items.map(projectCard))
    updateSelection()
    message.hidden = true
    if (!projects.length) showMessage('No projects yet', 'Landing pages will appear here once indexed.')
    else if (!total) showMessage('No matching projects', 'Try another repository name or reset filters.')

    pagination.replaceChildren()
    if (pages <= 1) return
    function goTo(next: number) {
      render(next)
      window.scrollTo(0, 0)
    }
    const previous = button('Previous', () => goTo(current - 1))
    const next = button('Next', () => goTo(current + 1))
    previous.disabled = current === 1
    next.disabled = current === pages
    const picker = document.createElement('select')
    picker.setAttribute('aria-label', 'Page')
    for (let i = 1; i <= pages; i++) picker.add(new Option('Page ' + i + ' of ' + pages, String(i)))
    picker.value = String(current)
    picker.onchange = () => goTo(Number(picker.value))
    pagination.append(previous, picker, next)
  }

  document.querySelector('fieldset')!.disabled = false
  form.onsubmit = event => event.preventDefault()
  form.oninput = () => render()
  form.onreset = () => {
    toggleComponents(false)
    setTimeout(() => render(), 0)
  }
  render()
}

loadCatalogue().catch(error => {
  console.error(error)
  showMessage('Couldn’t load the catalogue', 'Refresh the page to try again.')
})
