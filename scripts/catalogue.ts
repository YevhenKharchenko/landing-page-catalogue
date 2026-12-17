import { project, setOverride } from '../core/classification.ts'
import { cataloguePath, configPath, inputs, save, saveCatalogue } from './files.ts'
import { readFile } from 'node:fs/promises'
import { isCatalogue } from '../core/catalogue.ts'
import { currentAnalysis } from '../core/analysis.ts'
import { resolveProject, searchMetadata, summary } from '../core/search.ts'

async function query(action: string, args: string[]) {
  const json = args.includes('--json')
  const names = args.filter(arg => arg !== '--json')
  if (!names.length || (action === 'inspect' && names.length !== 1)
    || (action === 'compare' && (names.length < 2 || names.length > 3))) {
    throw new Error('Usage: search "terms" | inspect name | compare name name [name] [--json]')
  }
  const data: unknown = JSON.parse(await readFile(cataloguePath, 'utf8'))
  if (!isCatalogue(data)) throw new Error('Invalid catalogue')
  const projects = action === 'search' ? searchMetadata(data.projects, names.join(' '))
    : names.map(name => resolveProject(data.projects, name))
  if (json) {
    const records = projects.map(p => ({ ...p, analysis: currentAnalysis(p) ?? null }))
    console.log(JSON.stringify(action === 'inspect' ? records[0] : records, null, 2))
  } else if (action === 'search') {
    for (const p of projects) console.log(p.fullName, '—', summary(p).Layout)
    console.log(projects.length, 'matches')
  } else {
    const rows = projects.map(summary)
    for (const key of Object.keys(rows[0]) as (keyof typeof rows[number])[]) {
      console.log(key.padEnd(10), rows.map(row => row[key]).join('  |  '))
    }
  }
}

async function main() {
  const [action, name, ...extra] = process.argv.slice(2)
  if (['search', 'inspect', 'compare'].includes(action)) return query(action, process.argv.slice(3))
  if ((action !== 'add' && action !== 'remove') || !name || extra.length) {
    throw new Error('Usage: npm run catalogue -- add|remove repo-name')
  }
  const { config, catalogue, repos } = await inputs()
  const fullName = (name.includes('/') ? name : config.sourceAccount + '/' + name).toLowerCase()
  const repo = repos.find(r => r.fullName.toLowerCase() === fullName)
  if (!repo) throw new Error('Unknown repository. Check discovery results.')
  if (action === 'add' && (!repo.hasPages || !repo.deployedUrl)) {
    throw new Error('A known Pages deployment is required.')
  }
  const existing = catalogue.projects.find(p => p.fullName.toLowerCase() === fullName)
  const projects = catalogue.projects.filter(p => p !== existing)
  if (action === 'add') projects.push(existing ?? project(repo, null))
  await save(configPath, setOverride(config, repo.fullName, action))
  await saveCatalogue({ schemaVersion: 1, projects })
  console.log(JSON.stringify({ action, fullName: repo.fullName, projects: projects.length }))
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : 'Catalogue update failed')
  process.exitCode = 1
})
