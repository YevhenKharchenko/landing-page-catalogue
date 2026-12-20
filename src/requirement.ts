// Keep the controls mounted so folding a row never changes its filters.
export function requirementEditor() {
  const box = document.createElement('details')
  box.className = 'editor'
  box.open = true
  const summary = document.createElement('summary')
  const heading = document.createElement('span')
  const selection = document.createElement('span')
  summary.append(heading, selection)
  const remove = document.createElement('button')
  remove.type = 'button'
  remove.textContent = 'Remove'
  box.append(summary, remove)
  function describe(name: string, text: string) {
    heading.textContent = name
    selection.textContent = ' · ' + (text || 'Any')
    remove.setAttribute('aria-label', 'Remove ' + name)
  }
  return { box, summary, remove, describe }
}
