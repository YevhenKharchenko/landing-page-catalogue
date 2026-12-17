import { project, setOverride } from '../core/classification.ts'
import { configPath, inputs, save, saveCatalogue } from './files.ts'

async function main() {
  const [action, name, ...extra] = process.argv.slice(2)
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
