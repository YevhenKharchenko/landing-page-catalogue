import type { Project } from '../core/catalogue.ts'
import { attributes, carouselData, type CarouselFilters } from '../core/carousel-filter.ts'
import type { CarouselRequirement } from '../core/search-input.ts'

const labels = {
  state: 'State', visibleSlides: 'Fully visible slides', partialSlides: 'Partial slides',
  centered: 'Centered', arrows: 'Arrows', pagination: 'Pagination',
  arrowPosition: 'Arrow position', arrangement: 'Arrow arrangement', surroundPagination: 'Arrows flank pagination',
  functional: 'Working arrows', position: 'Pagination position', alignment: 'Pagination alignment',
  indicatorCount: 'Indicators', activeStyle: 'Active indicator', clickable: 'Clickable pagination',
  represents: 'Pagination maps to', windowed: 'Moving indicators',
  loop: 'Loop', autoplay: 'Autoplay', swipe: 'Swipe', drag: 'Drag',
}

export function setupCarousels(form: HTMLFormElement, projects: Project[], refresh: () => void) {
  const data = projects.flatMap(p => carouselData(p) ?? [])
  const rows = data.flatMap(a => a.carousels)
  const panel = form.querySelector<HTMLElement>('#carousel-panel')!
  const list = panel.querySelector<HTMLElement>('#carousel-list')!
  const add = panel.querySelector<HTMLButtonElement>('button')!
  const maximum = Math.max(0, ...data.map(a => a.carousels.length))
  function picker(parent: Element, key: string, title: string, values: unknown[]) {
    const choices = [...new Set(values.flat().filter(v => v != null))]
      .sort((a, b) => String(a).localeCompare(String(b), 'en', { numeric: true }))
    const label = document.createElement('label')
    const select = document.createElement('select')
    select.name = key
    select.add(new Option('Any', ''))
    for (const value of choices) {
      const text = typeof value === 'boolean' ? value ? 'Yes' : 'No' : String(value).replaceAll('-', ' ')
      select.add(new Option(text, String(value)))
    }
    label.append(title, select)
    if (choices.length) parent.append(label)
    return { select, title, value: () => choices[select.selectedIndex - 1] }
  }
  const count = picker(panel.querySelector('.structure-bar')!, 'carouselCount', 'Exact count',
    data.filter(a => a.status === 'complete').map(a => a.carousels.length))

  function create() {
    const box = document.createElement('section')
    const heading = document.createElement('strong')
    const remove = document.createElement('button')
    remove.type = 'button'
    remove.textContent = 'Remove'
    const top = document.createElement('div')
    top.className = 'structure-bar'
    top.append(heading, remove)
    box.append(top)
    const fields = [
      picker(top, 'role', 'Section role', rows.map(c => c.role)),
      picker(top, 'content', 'Slide content', rows.map(c => c.content)),
    ]
    for (const width of ['desktop', 'mobile'] as const) {
      const group = document.createElement('fieldset')
      const legend = document.createElement('legend')
      legend.textContent = width === 'desktop' ? 'Desktop' : 'Mobile'
      const extra = document.createElement('details')
      const summary = document.createElement('summary')
      summary.textContent = 'Advanced controls and behavior'
      const grid = document.createElement('div')
      const advanced = document.createElement('div')
      extra.append(summary, advanced)
      group.append(legend, grid, extra)
      box.append(group)
      const views = rows.map(c => attributes(c[width]))
      for (const key of Object.keys(labels) as (keyof typeof labels)[]) {
        const basic = ['state','visibleSlides','partialSlides','centered','arrows','pagination'].includes(key)
        fields.push(picker(basic ? grid : advanced, width + '.' + key, labels[key], views.map(v => v[key])))
      }
    }
    list.append(box)
    remove.onclick = () => {
      discard(box)
      refresh()
      add.focus()
    }
    return { box, heading, fields, remove }
  }
  const entries: ReturnType<typeof create>[] = []
  function update() {
    add.disabled = entries.length >= maximum
    entries.forEach(({ heading, remove }, i) => {
      heading.textContent = 'Carousel ' + (i + 1)
      remove.hidden = entries.length === 1
    })
  }
  function discard(box: HTMLElement) {
    entries.splice(entries.findIndex(e => e.box === box), 1)
    box.remove()
    if (!entries.length) entries.push(create())
    update()
  }
  function clear() {
    list.replaceChildren()
    entries.length = 0
    entries.push(create())
    count.select.value = ''
    update()
  }
  clear()
  add.onclick = () => {
    const item = create()
    entries.push(item)
    update()
    item.box.querySelector('select')?.focus()
  }
  function read(): CarouselFilters {
    const carousels: CarouselRequirement[] = []
    for (const { fields } of entries) {
      const row: Record<string, unknown> = {}
      for (const { select, value } of fields) {
        if (!select.value) continue
        const [name, key] = select.name.split('.')
        if (key) {
          const view = (row[name] ??= {}) as Record<string, unknown>
          view[key] = value()
        } else row[name] = value()
      }
      if (Object.keys(row).length) carousels.push(row)
    }
    return { carouselCount: count.value() as number | undefined, carousels }
  }
  function summaries() {
    const chips = entries.flatMap(({ box, heading, fields }) => {
      const active = fields.filter(f => f.select.value).map(({ select, title }) =>
        (select.name.includes('.') ? select.name.split('.')[0] + ' ' : '') + title + ' ' + select.selectedOptions[0].text)
      return active.length ? [{ text: heading.textContent + ' · ' + active.join(', '), remove: () => discard(box) }] : []
    })
    if (count.select.value) chips.unshift({ text: 'Carousel count · ' + count.select.value, remove: () => { count.select.value = '' } })
    return chips
  }
  return { read, clear, summaries }
}
