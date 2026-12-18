import type { Project } from '../core/catalogue.ts'
import { setupStructure } from './structure.ts'
import { headerChoices, headerKeys, type HeaderKey, type HeaderCriteria } from '../core/header.ts'

const labels: Record<HeaderKey, string> = {
  composition: 'Composition', logoPosition: 'Logo position', navigation: 'Navigation arrangement',
  navigationAlignment: 'Navigation alignment', cta: 'Header CTA', background: 'Background',
  backdropBlur: 'Backdrop blur', floating: 'Floating surface', backgroundChanged: 'Background changes on scroll',
}

function headerControls(form: HTMLFormElement, width: 'Desktop' | 'Mobile') {
  const group = document.createElement('fieldset')
  group.className = 'legal-fields'
  const legend = document.createElement('legend')
  legend.textContent = width + ' header'
  group.append(legend)
  const controls = headerKeys.map(key => {
    const label = document.createElement('label')
    const select = document.createElement('select')
    select.id = width.toLowerCase() + '-header-' + key
    select.dataset.chip = width + ' ' + labels[key].toLowerCase()
    select.add(new Option('Any', ''))
    for (const value of headerChoices[key]) {
      const text = typeof value === 'boolean' ? (value ? 'Yes' : 'No') : value[0].toUpperCase() + value.slice(1)
      select.add(new Option(text, String(value)))
    }
    label.append(labels[key], select)
    group.append(label)
    return { key, select }
  })
  form.querySelector('#header-options')!.append(group)
  return (): HeaderCriteria => Object.fromEntries(controls.filter(c => c.select.value).map(({ key, select }) =>
    [key, headerChoices[key][select.selectedIndex - 1]]))
}

export function setupFilters(form: HTMLFormElement, projects: Project[], refresh: () => void) {
  const mobile = matchMedia('(max-width: 700px)')
  const dialog = form.querySelector<HTMLDialogElement>('#filter-dialog')!
  const body = dialog.querySelector('#filter-body')!
  const show = dialog.querySelector<HTMLButtonElement>('#show-results')!
  const open = form.querySelector<HTMLButtonElement>('#filters')!
  const sort = form.querySelector('#sort')!
  const search = form.querySelector<HTMLInputElement>('[type=search]')!
  const chips = form.querySelector<HTMLElement>('#chips')!
  const structure = setupStructure(form, projects, refresh)
  const desktop = headerControls(form, 'Desktop')
  const phone = headerControls(form, 'Mobile')
  const groups = [...form.querySelectorAll<HTMLElement>('.filter-group')].map(group => {
    const toggle = group.querySelector('button')!
    const panel = document.getElementById(toggle.getAttribute('aria-controls')!)!
    const title = toggle.textContent
    const inputs = [...panel.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input, select')]
    function expand(expanded: boolean) {
      toggle.setAttribute('aria-expanded', String(expanded))
      panel.hidden = !expanded
    }
    toggle.onclick = event => {
      expand(panel.hidden === true)
      if (group.id === 'structure-group' && !panel.hidden && !mobile.matches && !event.detail) {
        panel.querySelector('input')!.focus()
      }
    }
    group.onkeydown = event => {
      if (!mobile.matches && event.key === 'Escape' && !panel.hidden) {
        expand(false)
        toggle.focus()
      }
    }
    return { group, panel, toggle, title, inputs, expand }
  })

  function dismiss(event?: Event) {
    if (mobile.matches) return
    for (const { group, expand } of groups) {
      if (group.id !== 'hero-group' && group.id !== 'structure-group' && !group.contains(event?.target as Node | null)) expand(false)
    }
  }
  document.addEventListener('pointerdown', dismiss)
  document.addEventListener('focusin', dismiss)
  open.onclick = () => dialog.showModal()
  show.onclick = dialog.querySelector<HTMLButtonElement>('#dismiss')!.onclick = () => dialog.close()
  dialog.onclose = () => {
    if (mobile.matches) open.focus({ preventScroll: true })
  }

  // Move the same form controls so their values and input handlers survive resizing.
  function positionGroups() {
    if (dialog.open) dialog.close()
    structure.closeChoices()
    for (const { group, panel, expand } of groups) {
      if (group.id === 'structure-group') {
        if (mobile.matches) group.append(panel)
        else chips.parentElement!.before(panel)
      }
      if (mobile.matches) {
        if (group.id === 'more-group') body.prepend(group)
        else body.append(group)
      } else sort.before(group)
      expand(!mobile.matches && group.id === 'hero-group')
    }
    updateLabels()
  }
  mobile.onchange = positionGroups

  function addChip(text: string, remove: () => void) {
    const chip = document.createElement('button')
    chip.type = 'button'
    chip.textContent = text + ' ×'
    chip.setAttribute('aria-label', 'Remove ' + text)
    chip.onclick = () => {
      const index = [...chips.children].indexOf(chip)
      remove()
      refresh()
      const next = chips.querySelectorAll('button')
      const target = next[index] ?? next[index - 1] ?? search
      target.focus()
    }
    chips.append(chip)
  }

  function updateLabels() {
    chips.replaceChildren()
    let count = 0
    for (const { inputs, group, title, toggle } of groups) {
      if (group.id === 'structure-group') {
        const summaries = structure.summaries()
        count += summaries.length
        toggle.textContent = summaries.length ? title + ' (' + summaries.length + ')' : title
        for (const { text, remove } of summaries) addChip(text, remove)
        continue
      }
      const active = inputs.filter(input => input instanceof HTMLSelectElement ? input.value : input.checked)
      const label = mobile.matches && group.id === 'more-group' ? 'General' : title
      toggle.textContent = active.length ? label + ' (' + active.length + ')' : label
      count += active.length
      for (const input of active) {
        const text = input instanceof HTMLSelectElement
          ? input.dataset.chip + ' · ' + input.selectedOptions[0].text
          : input.labels![0].textContent
        addChip(text, () => {
          if (input instanceof HTMLInputElement) input.checked = false
          else input.value = ''
        })
      }
    }
    open.querySelector('span')!.textContent = count ? 'Filters (' + count + ')' : 'Filters'
    if (search.value.trim()) addChip('Search · ' + search.value.trim(), () => { search.value = '' })
    chips.parentElement!.hidden = !chips.childElementCount
  }

  positionGroups()
  form.onsubmit = event => event.preventDefault()
  form.oninput = refresh
  form.onreset = () => {
    structure.clear()
    dismiss()
    if (!dialog.open) search.focus()
    setTimeout(refresh, 0)
  }
  function update(total: number) {
    updateLabels()
    show.textContent = 'Show ' + total + (total === 1 ? ' project' : ' projects')
  }
  return { structure: structure.read, headers: () => ({ desktopHeader: desktop(), mobileHeader: phone() }), update }
}
