import { readFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright'
import { isCatalogue, type Catalogue, type Project } from '../core/catalogue.ts'
import { cataloguePath, saveCatalogue } from './files.ts'
import { capture, pending } from './capture.ts'

async function main() {
  const start = performance.now()
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { force: { type: 'boolean' } } })
  const catalogue: unknown = JSON.parse(await readFile(cataloguePath, 'utf8'))
  if (!isCatalogue(catalogue)) throw new Error('Invalid catalogue')
  const selected = positionals.length ? [...new Set(positionals.map(name => {
    const matches = catalogue.projects.filter(p =>
      [p.fullName, p.fullName.split('/')[1]].some(id => id.toLowerCase() === name.toLowerCase()))
    if (matches.length !== 1) throw new Error('Unknown or ambiguous project: ' + name)
    return matches[0]
  }))] : [...catalogue.projects]
  if (await screenshots(catalogue, selected, !!values.force)) process.exitCode = 1
  console.log('Elapsed', ((performance.now() - start) / 1000).toFixed(1), 'seconds')
}

export async function screenshots(catalogue: Catalogue, selected: Project[], force = false) {
  const jobs = selected.map(project => ({ project, kinds: pending(project, force) }))
    .filter(job => job.kinds.length)
  console.log('Projects requiring screenshots:', jobs.length)
  if (!jobs.length) return 0
  let failed = 0
  const browser = await chromium.launch()
  try {
    for (const { project, kinds } of jobs) {
      console.log(project.fullName)
      await capture(browser, project, kinds)
      await saveCatalogue(catalogue)
      if (kinds.some(kind => project.screenshots?.[kind]?.status === 'failed')) failed++
    }
  } finally {
    await browser.close()
  }
  return failed
}

if (import.meta.main) main().catch(error => {
  console.error(error instanceof Error ? error.message : 'Screenshot generation failed')
  process.exitCode = 1
})
