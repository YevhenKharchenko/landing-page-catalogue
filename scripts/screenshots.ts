import { readFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright'
import { isCatalogue } from '../core/catalogue.ts'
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
  const jobs = selected.map(project => ({ project, kinds: pending(project, !!values.force) }))
    .filter(job => job.kinds.length)
  if (!jobs.length) return console.log('All selected screenshots are current.')
  const browser = await chromium.launch()
  try {
    for (const { project, kinds } of jobs) {
      console.log(project.fullName)
      await capture(browser, project, kinds)
      await saveCatalogue(catalogue)
      if (kinds.some(kind => project.screenshots?.[kind]?.status === 'failed')) process.exitCode = 1
    }
  } finally {
    await browser.close()
  }
  console.log(jobs.length, 'projects in', ((performance.now() - start) / 1000).toFixed(1), 'seconds')
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : 'Screenshot generation failed')
  process.exitCode = 1
})
