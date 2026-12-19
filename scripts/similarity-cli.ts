import { readFile } from 'node:fs/promises'
import { parseProfile } from '../core/profile.ts'
import { resolveProject } from '../core/search.ts'
import { settings } from './files.ts'
import { implementationRanking, visualRanking, type Snapshot } from './similarity.ts'

async function main() {
  const [mode, value] = process.argv.slice(2)
  if (!value || !['design', 'source'].includes(mode)) throw Error('Use design <profile.json> or source <project>')
  const { catalogue: { projects } } = await settings()
  if (mode === 'design') {
    const profile = parseProfile(JSON.parse(await readFile(value, 'utf8')))
    return visualRanking(projects, profile)
  }
  const snapshot = JSON.parse(await readFile('discovery/component-fingerprints.json', 'utf8'))
  if (snapshot.schemaVersion !== 1 || !Array.isArray(snapshot.projects)) throw Error('Expected v1 fingerprints')
  const revisions = new Map(projects.map(p => [p.fullName, p.lastIndexedRevision]))
  const rows = (snapshot.projects as Snapshot[]).filter(r => r.revision && revisions.get(r.fullName) === r.revision)
  const target = resolveProject(projects, value)
  const source = rows.find(r => r.fullName === target.fullName)
  if (!source) throw Error('Missing current fingerprints for ' + target.fullName)
  return implementationRanking(rows, source)
}

main().then(rows => console.log(JSON.stringify(rows.slice(0, 10), null, 2))).catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
