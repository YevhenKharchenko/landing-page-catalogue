import { currentAnalysis, placements, sectionKinds, sections } from '../core/analysis.ts'
import type { SectionConstraint, StructuralFilters } from '../core/browse.ts'
import type { Project } from '../core/catalogue.ts'

function label(value: string | number) {
  if (value === 'split-text-image') return 'Split text/image'
  if (value === 'full-width-image') return 'Full-width image'
  const text = String(value).replaceAll('-', ' ')
  return text === 'faq' ? 'FAQ' : text[0].toUpperCase() + text.slice(1)
}

function requirementSummary({ purposes = [], layouts = [], gridColumns = [], imagePlacements = [] }: SectionConstraint) {
  const parts = []
  if (purposes.length) parts.push(purposes.map(label).join(' or '))
  if (gridColumns.length) {
    parts.push(gridColumns.join('- or ') + '-column grid')
  } else if (layouts.length) {
    parts.push(layouts.map(value => value === 'split-text-image' ? 'Split' : label(value)).join(' or '))
  }
  if (imagePlacements.length) parts.push('Image ' + imagePlacements.join(' or '))
  return parts.join(' · ')
}

export function setupStructure(form: HTMLFormElement, projects: Project[], refresh: () => void) {
  const panel = form.querySelector<HTMLElement>('#structure-panel')!
  const toggle = form.querySelector<HTMLButtonElement>('#structure-toggle')!
  const min = panel.querySelector<HTMLInputElement>('#min-sections')!
  const max = panel.querySelector<HTMLInputElement>('#max-sections')!
  const error = panel.querySelector<HTMLElement>('#range-error')!
  const list = panel.querySelector<HTMLElement>('#requirements')!
  const add = panel.querySelector<HTMLButtonElement>('#add-requirement')!
  const columns = new Set<number>()
  for (const project of projects) {
    const a = currentAnalysis(project)
    a?.sectionLayouts?.forEach((row, i) => {
      if (row.layout === 'card-grid' && row.columns && a.sections[i] !== 'footer') columns.add(row.columns)
    })
  }

  let id = 0
  let opened: HTMLButtonElement | undefined
  function closeChoices() {
    if (!opened) return
    opened.setAttribute('aria-expanded', 'false')
    document.getElementById(opened.getAttribute('aria-controls')!)!.hidden = true
    opened = undefined
  }
  function outside(event: Event) {
    if (opened && !opened.parentElement!.contains(event.target as Node)) closeChoices()
  }
  // Mobile lists occupy space. Collapsing on pointerdown can move the next
  // button out from under the pointer before its click reaches it.
  document.addEventListener('click', outside, true)
  document.addEventListener('focusin', event => {
    if (!panel.closest('dialog') || (event.target instanceof Element && event.target.matches(':focus-visible'))) {
      outside(event)
    }
  })
  panel.onkeydown = event => {
    if (event.key !== 'Escape') return
    if (opened) {
      event.preventDefault()
      event.stopPropagation()
      opened.focus()
      closeChoices()
    } else if (!panel.closest('dialog')) {
      toggle.click()
      toggle.focus()
    }
  }

  function picker<T extends string | number>(title: string, choices: readonly T[]) {
    const field = document.createElement('div')
    field.className = 'picker'
    const caption = document.createElement('span')
    caption.textContent = title
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'toggle'
    const options = document.createElement('div')
    options.className = 'choices'
    options.id = 'choices-' + ++id
    options.hidden = true
    options.setAttribute('role', 'group')
    options.setAttribute('aria-label', title)
    button.setAttribute('aria-controls', options.id)
    button.setAttribute('aria-expanded', 'false')
    field.append(caption, button, options)
    const boxes = choices.map(value => {
      const item = document.createElement('label')
      const box = document.createElement('input')
      box.type = 'checkbox'
      box.value = String(value)
      item.append(box, label(value))
      options.append(item)
      return box
    })
    button.onclick = () => {
      const expand = options.hidden
      closeChoices()
      if (!expand) return
      opened = button
      button.setAttribute('aria-expanded', 'true')
      options.hidden = false
      const rect = button.getBoundingClientRect()
      options.classList.toggle('above', rect.bottom + options.offsetHeight + 8 > innerHeight && rect.top > innerHeight - rect.bottom)
      if (panel.closest('dialog')) field.scrollIntoView({ block: 'nearest' })
    }
    function selected(empty = 'Any') {
      const values = choices.filter((_, i) => boxes[i].checked)
      button.textContent = values.map(label).join(', ') || empty
      button.setAttribute('aria-label', title + ', ' + button.textContent)
      return values
    }
    return { field, button, boxes, selected }
  }

  const rows: ReturnType<typeof requirement>[] = []
  function requirement() {
    const element = document.createElement('div')
    element.className = 'requirement'
    element.setAttribute('role', 'group')
    const heading = document.createElement('b')
    const remove = document.createElement('button')
    remove.type = 'button'
    remove.textContent = 'Remove'
    const layout = picker('Layout', sectionKinds.filter(k => k !== 'unknown'))
    const grid = picker('Grid columns', [...columns].sort((a, b) => a - b))
    const image = picker('Image placement', placements)
    const purpose = picker('Section purpose', sections.filter(k => k !== 'unknown' && k !== 'footer'))
    element.append(heading, remove, layout.field, grid.field, image.field, purpose.field)
    list.append(element)
    function read(): SectionConstraint {
      const layouts = layout.selected(grid.boxes.some(box => box.checked) ? 'Card grid (implied)' : 'Any')
      grid.button.disabled = !columns.size || layouts.some(value => value !== 'card-grid')
      const gridColumns = grid.selected(grid.button.disabled ? 'Unavailable' : 'Any')
      for (const box of layout.boxes) box.disabled = !!gridColumns.length && box.value !== 'card-grid'
      return { layouts, gridColumns, imagePlacements: image.selected(), purposes: purpose.selected() }
    }
    function discard() {
      const index = rows.findIndex(row => row.element === element)
      rows.splice(index, 1)
      element.remove()
      if (!rows.length) rows.push(requirement())
      return rows[index] ?? rows.at(-1)!
    }
    remove.onclick = () => {
      const next = discard()
      refresh()
      next.focus()
    }
    return { element, heading, remove, read, discard, focus: () => layout.button.focus() }
  }

  function clearRange() {
    min.value = max.value = ''
  }
  function clear() {
    closeChoices()
    clearRange()
    list.replaceChildren()
    rows.length = 0
    rows.push(requirement())
  }
  clear()
  panel.querySelector<HTMLButtonElement>('#clear-structure')!.onclick = () => {
    clear()
    refresh()
  }
  add.onclick = () => {
    const row = requirement()
    rows.push(row)
    refresh()
    row.focus()
  }

  const chips: { text: string, remove: () => void }[] = []
  function read(): StructuralFilters {
    chips.length = 0
    const filters: StructuralFilters = {}
    const invalid = [min, max].some(input => !input.validity.valid || (input.value && !Number.isSafeInteger(input.valueAsNumber)))
    const message = invalid ? 'Use whole numbers of zero or more.'
      : min.valueAsNumber > max.valueAsNumber ? 'Minimum cannot exceed maximum.' : ''
    error.textContent = message && message + ' Section range ignored.'
    for (const input of [min, max]) input.setAttribute('aria-invalid', String(!!message))
    if (message || min.value || max.value) {
      if (!message) {
        if (min.value) filters.minSectionCount = min.valueAsNumber
        if (max.value) filters.maxSectionCount = max.valueAsNumber
      }
      const range = min.value && max.value
        ? min.valueAsNumber === max.valueAsNumber ? String(min.valueAsNumber) : min.value + '–' + max.value
        : min.value ? min.value + '+' : '≤ ' + max.value
      const text = range + (range === '1' ? ' section' : ' sections')
      chips.push({ text: message ? 'Invalid section range' : text, remove: clearRange })
    }
    const constraints: SectionConstraint[] = []
    rows.forEach((row, i) => {
      const name = 'Requirement ' + (i + 1)
      row.heading.textContent = name
      row.element.setAttribute('aria-label', name)
      row.remove.setAttribute('aria-label', 'Remove ' + name)
      const constraint = row.read()
      const text = requirementSummary(constraint)
      row.remove.hidden = rows.length === 1 && !text
      if (!text) return
      constraints.push(constraint)
      chips.push({ text, remove: row.discard })
    })
    return { ...filters, sectionConstraints: constraints }
  }
  return { read, summaries: () => chips, clear, closeChoices }
}
