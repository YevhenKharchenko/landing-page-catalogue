import { readFile } from 'node:fs/promises'
import { isCatalogue, isConfig } from '../core/catalogue.ts'
import { override } from '../core/classification.ts'
import { configPath } from './files.ts'

// A config-only push can reach Pages before the scheduled sync.
export async function browseData(path: string) {
  const config = JSON.parse(await readFile(configPath, 'utf8'))
  const data = JSON.parse(await readFile(path, 'utf8'))
  if (!isConfig(config) || !isCatalogue(data)) throw new Error('Invalid config or catalogue')
  const projects = data.projects.filter(p => override(config, p.fullName) !== 'rejected')
  const catalogue = { ...data, projects }
  const compact = JSON.stringify({
    ...catalogue,
    projects: projects.map(({ containerAnalysis, ...project }) => project),
  })
  return { catalogue, compact, excluded: projects.length !== data.projects.length }
}
