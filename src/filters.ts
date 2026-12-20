import { setupCarousels } from './carousels.ts'
import type { Project } from '../core/catalogue.ts'
import { setupStructure } from './structure.ts'
import { headerChoices, headerKeys, type HeaderKey } from '../core/header.ts'
import { currentFooterAnalysis, footerChoices, footerKeys, footerLabels } from '../core/footer.ts'

const labels: Record<HeaderKey, string> = {
  composition: 'Composition', logoPosition: 'Logo position', navigation: 'Navigation arrangement',
  navigationAlignment: 'Navigation alignment', cta: 'Header CTA', background: 'Background',
  backdropBlur: 'Backdrop blur', floating: 'Floating surface', backgroundChanged: 'Background changes on scroll',
}

function viewControls<K extends string, T extends Record<K, readonly (string | number | boolean)[]>>(
  form: HTMLFormElement, width: 'Desktop' | 'Mobile', area: 'header' | 'footer',
  keys: K[], labels: Record<K, string>, choices: T, available = (_key: K, _value: T[K][number]) => true,
) {
  const group = document.createElement('fieldset')
  group.className = 'legal-fields'
  const legend = document.createElement('legend')
  legend.textContent = width + ' ' + area
  group.append(legend)
  const controls = keys.map(key => {
    const label = document.createElement('label')
    const select = document.createElement('select')
    select.id = width.toLowerCase() + '-' + area + '-' + key
    select.dataset.chip = width + (area === 'footer' ? ' footer ' : ' ') + labels[key].toLowerCase()
    select.add(new Option('Any', ''))
    const values = choices[key].filter(value => available(key, value))
    for (const value of values) {
      const text = typeof value === 'boolean' ? (value ? 'Yes' : 'No')
        : typeof value === 'number' ? String(value) : value[0].toUpperCase() + value.slice(1)
      select.add(new Option(text, String(value)))
    }
    label.append(labels[key], select)
    if (values.length) group.append(label)
    return { key, select, values }
  })
  form.querySelector('#' + area + '-options')!.append(group)
  return () => Object.fromEntries(controls.filter(c => c.select.value)
    .map(({ key, select, values }) => [key, values[select.selectedIndex - 1]])) as { [P in K]?: T[P][number] }
}

export function setupFilters(form: HTMLFormElement, projects: Project[], refresh: () => void) {
  const mobile = matchMedia('(max-width: 700px)')
  const dialog = form.querySelector<HTMLDialogElement>('#filter-dialog')!
  const body = dialog.querySelector('#filter-body')!
  const show = dialog.querySelector<HTMLButtonElement>('#show-results')!
  const open = form.querySelector<HTMLButtonElement>('#filters')!
  const toolbar = form.querySelector('.toolbar')!
  const sort = form.querySelector<HTMLSelectElement>('#sort')!
  const clear = form.querySelector<HTMLButtonElement>('#clear-filters')!
  const reset = form.querySelector<HTMLButtonElement>('#reset-all')!
  const search = form.querySelector<HTMLInputElement>('[type=search]')!
  const chips = form.querySelector<HTMLElement>('#chips')!
  const carousel = setupCarousels(form, projects, refresh)
  const structure = setupStructure(form, projects, refresh)
  const desktop = viewControls(form, 'Desktop', 'header', headerKeys, labels, headerChoices)
  const phone = viewControls(form, 'Mobile', 'header', headerKeys, labels, headerChoices)
  const footers = projects.map(currentFooterAnalysis)
  const desktopFooter = viewControls(form, 'Desktop', 'footer', footerKeys, footerLabels, footerChoices.desktopFooter,
    (key, value) => footers.some(f => f?.desktop[key] === value))
  const mobileFooter = viewControls(form, 'Mobile', 'footer', footerKeys, footerLabels, footerChoices.mobileFooter,
    (key, value) => footers.some(f => f?.mobile[key] === value))
  const groups = [...form.querySelectorAll<HTMLElement>('.filter-group')].map(group => {
    const toggle = group.querySelector('button')!
    const panel = document.getElementById(toggle.getAttribute('aria-controls')!)!
    const title = toggle.textContent
    const large = group.id === 'carousel-group' || group.id === 'structure-group'
    const inputs = [...panel.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input, select')]
    function expand(expanded: boolean) {
      toggle.setAttribute('aria-expanded', String(expanded))
      panel.hidden = !expanded
    }
    toggle.onclick = event => {
      if (large && panel.hidden) {
        structure.closeChoices()
        for (const other of groups) if (other.large) other.expand(false)
      }
      expand(panel.hidden === true)
      alignDropdowns()
      if (group.id === 'carousel-group' && !panel.hidden && !mobile.matches && !event.detail) {
        panel.querySelector('select')!.focus()
      }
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
    if (group.id === 'carousel-group') panel.onkeydown = group.onkeydown
    return { group, panel, toggle, title, inputs, expand, large }
  })

  // A wrapped trigger can land at either edge of the toolbar.
  function alignDropdowns() {
    if (mobile.matches) return
    for (const { group, panel, large } of groups) {
      if (!large && !panel.hidden && group.id !== 'hero-group') {
        panel.classList.toggle('align-left', group.getBoundingClientRect().right < panel.offsetWidth)
      }
    }
  }
  window.addEventListener('resize', alignDropdowns)

  function dismiss(event?: Event) {
    if (mobile.matches) return
    for (const { group, expand, large } of groups) {
      if (group.id !== 'hero-group' && !large && !group.contains(event?.target as Node | null)) expand(false)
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
    for (const { group, panel, expand, large } of groups) {
      if (large) {
        if (mobile.matches) group.append(panel)
        else chips.parentElement!.after(panel)
      }
      if (mobile.matches) {
        if (group.id === 'more-group') body.prepend(group)
        else body.append(group)
      } else toolbar.append(group)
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
    for (const { inputs, group, title, toggle, large } of groups) {
      if (large) {
        const summaries = group.id === 'carousel-group' ? carousel.summaries() : structure.summaries()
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
    clear.hidden = !count
    reset.hidden = !search.value && sort.selectedIndex === 0
    chips.parentElement!.hidden = clear.hidden && reset.hidden
    alignDropdowns()
  }

  positionGroups()
  form.onsubmit = event => event.preventDefault()
  form.oninput = refresh
  clear.onclick = () => {
    const query = search.value
    const order = sort.value
    form.reset()
    search.value = query
    sort.value = order
  }
  form.onreset = () => {
    carousel.clear()
    structure.clear()
    dismiss()
    if (!dialog.open) search.focus()
    setTimeout(refresh, 0)
  }
  function update(total: number) {
    updateLabels()
    show.textContent = 'Show ' + total + (total === 1 ? ' project' : ' projects')
  }
  return { structure: structure.read, views: () => ({
    ...carousel.read(),
    desktopHeader: desktop(), mobileHeader: phone(), desktopFooter: desktopFooter(), mobileFooter: mobileFooter(),
  }), update }
}
