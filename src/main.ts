import { isCatalogue, searchProjects, type Project } from '../core/catalogue.ts'

const search = document.querySelector('input')!
const grid = document.querySelector('ul')!
const message = document.querySelector('section')!
const count = document.querySelector('#count')!

function showMessage(title: string, detail: string) {
  message.hidden = false
  message.querySelector('h2')!.textContent = title
  message.querySelector('p')!.textContent = detail
}

function link(text: string, href: string) {
  const anchor = document.createElement('a')
  anchor.href = href
  anchor.textContent = text
  return anchor
}

function projectCard(project: Project) {
  const card = document.createElement('li')
  const shots = project.screenshots
  const thumbnail = shots?.thumbnail?.path
  if (thumbnail) {
    const preview = document.createElement('img')
    preview.loading = 'lazy'
    preview.decoding = 'async'
    preview.alt = project.fullName + ' desktop preview'
    preview.width = 560
    preview.height = 350
    preview.src = import.meta.env.BASE_URL + thumbnail
    const full = link('', import.meta.env.BASE_URL + (shots?.desktop?.path ?? thumbnail))
    full.className = 'preview'
    full.append(preview)
    card.append(full)
  }
  const title = document.createElement('h2')
  title.textContent = project.fullName
  card.append(title)
  const views = document.createElement('div')
  views.className = 'views'
  for (const [kind, label] of [['desktop', 'Desktop'], ['mobile', 'Mobile'], ['mobile-menu', 'Menu']] as const) {
    const path = shots?.[kind]?.path
    if (path) views.append(link(label, import.meta.env.BASE_URL + path))
  }
  if (views.childElementCount) card.append(views)
  card.append(link('Repository', project.repositoryUrl))
  if (project.deployedUrl) card.append(link('Website ↗', project.deployedUrl))
  return card
}

async function loadCatalogue() {
  const response = await fetch(import.meta.env.BASE_URL + 'data/catalogue.json')
  if (!response.ok) throw new Error('Catalogue request failed: ' + response.status)
  const data: unknown = await response.json()
  if (!isCatalogue(data)) throw new Error('Invalid catalogue format')

  function render(projects: Project[]) {
    const matches = searchProjects(projects, search.value)
    count.textContent = String(matches.length)
    grid.replaceChildren(...matches.map(projectCard))
    message.hidden = true
    if (!projects.length) {
      showMessage('No projects yet', 'Landing pages will appear here once they’re indexed.')
    } else if (!matches.length) {
      showMessage('No matching projects', 'Try another repository name or clear your search.')
    }
  }

  search.disabled = false
  search.addEventListener('input', () => render(data.projects))
  render(data.projects)
}

loadCatalogue().catch(error => {
  console.error(error)
  showMessage('Couldn’t load the catalogue', 'Refresh the page to try again.')
})
