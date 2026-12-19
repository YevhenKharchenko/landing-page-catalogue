import { readFile } from 'node:fs/promises'
import { parseProfile } from '../core/profile.ts'
import { rankSource } from './implementation-index.ts'
import { settings } from './files.ts'
import { visualRanking } from './similarity.ts'

async function main() {
  const [mode, value] = process.argv.slice(2)
  if (!value || !['design', 'source'].includes(mode)) throw Error('Use design <profile.json> or source <project>')
  const { catalogue: { projects } } = await settings()
  if (mode === 'design') {
    const profile = parseProfile(JSON.parse(await readFile(value, 'utf8')))
    return visualRanking(projects, profile)
  }
  return (await rankSource(projects, value)).ranked
}

main().then(rows => console.log(JSON.stringify(rows.slice(0, 10), null, 2))).catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
