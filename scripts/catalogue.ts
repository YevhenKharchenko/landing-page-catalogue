import { project, setOverride } from '../core/classification.ts'
import { cataloguePath, configPath, inputs, save, saveCatalogue } from './files.ts'
import { readFile } from 'node:fs/promises'
import { isCatalogue } from '../core/catalogue.ts'
import { filterProjects } from '../core/browse.ts'
import { backdropStatuses, currentAnalysis, directions, mobileMenuTypes } from '../core/analysis.ts'
import { parseProfile } from '../core/profile.ts'
import { rankProjects } from '../core/match.ts'
import { resolveProject, searchMetadata, summary } from '../core/search.ts'

async function query(action: string, args: string[]) {
  const json = args.includes('--json')
  const names = args.filter(arg => arg !== '--json')
  function option<const T extends string>(flag: string, values: readonly T[]) {
    const index = action === 'search' ? names.indexOf(flag) : -1
    if (index < 0) return
    const value = names.splice(index, 2)[1]
    const match = values.find(v => v === value)
    if (match === undefined || names.includes(flag)) throw new Error('Expected ' + flag + ' ' + values.join('|'))
    return match
  }
  function booleanOption(flag: string) {
    const value = option(flag, ['true', 'false'])
    return value === undefined ? undefined : value === 'true'
  }
  const backdrop = option('--mobile-menu-backdrop', [...backdropStatuses, 'true', 'false'])
  const filters = {
    mobileMenuType: option('--mobile-menu-type', mobileMenuTypes),
    mobileMenuDirection: option('--mobile-menu-direction', directions),
    mobileMenuBackdrop: backdrop === 'true' ? true : backdrop === 'false' ? false : backdrop,
    mobileMenuHeaderVisible: booleanOption('--mobile-menu-header-visible'),
  }
  if ((!names.length && Object.values(filters).every(v => v === undefined)) || (['inspect', 'match'].includes(action) && names.length !== 1)
    || (action === 'compare' && (names.length < 2 || names.length > 3))) {
    throw new Error('Usage: match profile.json | search "terms" | inspect name | compare name name [name] [--json]')
  }
  const data: unknown = JSON.parse(await readFile(cataloguePath, 'utf8'))
  if (!isCatalogue(data)) throw new Error('Invalid catalogue')
  if (action === 'match') {
    const profile = parseProfile(JSON.parse(await readFile(names[0], 'utf8')))
    const results = rankProjects(data.projects, profile)
    if (json) console.log(JSON.stringify(results, null, 2))
    else for (const r of results) {
      console.log(r.fullName, r.score + '% similarity', r.coverage + '% coverage')
      for (const group of ['matches', 'differences', 'unknown'] as const) {
        console.log(' ', group, r[group].map(e => e.field + '=' + e.expected
          + (group === 'differences' ? ' (found ' + e.actual + ')' : '')).join(', ') || '-')
      }
    }
    return
  }
  const projects = action === 'search'
    ? filterProjects(names.length ? searchMetadata(data.projects, names.join(' ')) : data.projects, filters)
    : names.map(name => resolveProject(data.projects, name))
  if (json) {
    const records = projects.map(p => ({ ...p, analysis: currentAnalysis(p) ?? null }))
    console.log(JSON.stringify(action === 'inspect' ? records[0] : records, null, 2))
  } else if (action === 'search') {
    for (const p of projects) {
      const row = summary(p)
      console.log(p.fullName, '—', row.Layout, '· Menu', row.Menu)
    }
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
  if (['search', 'inspect', 'compare', 'match'].includes(action)) return query(action, process.argv.slice(3))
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
