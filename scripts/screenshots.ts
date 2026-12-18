import { readFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright'
import { isCatalogue, type Catalogue, type Project } from '../core/catalogue.ts'
import { cataloguePath, saveCatalogue } from './files.ts'
import { capture, pending, type CaptureTarget } from './capture.ts'

async function main() {
  const start = performance.now()
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    force: { type: 'boolean' }, privacy: { type: 'boolean' }, all: { type: 'boolean' }, 'dry-run': { type: 'boolean' },
  } })
  if (values.all && (!values.privacy || positionals.length || values.force)) {
    throw new Error('Use --all only with --privacy, without names or --force')
  }
  if (values.privacy && !positionals.length && !values.all) throw new Error('Specify project names or --all for Privacy desktop captures')
  const catalogue: unknown = JSON.parse(await readFile(cataloguePath, 'utf8'))
  if (!isCatalogue(catalogue)) throw new Error('Invalid catalogue')
  const selected = positionals.length ? [...new Set(positionals.map(name => {
    const matches = catalogue.projects.filter(p =>
      [p.fullName, p.fullName.split('/')[1]].some(id => id.toLowerCase() === name.toLowerCase()))
    if (matches.length !== 1) throw new Error('Unknown or ambiguous project: ' + name)
    return matches[0]
  }))] : [...catalogue.projects]
  const target = values.privacy ? 'privacyScreenshots' : 'screenshots'
  if (await screenshots(catalogue, selected, !!values.force, target, !!values['dry-run'])) process.exitCode = 1
  console.log('Elapsed', ((performance.now() - start) / 1000).toFixed(1), 'seconds')
}

export async function screenshots(catalogue: Catalogue, selected: Project[], force = false,
  target: CaptureTarget = 'screenshots', dryRun = false) {
  const jobs = selected.map(project => ({ project, kinds: pending(project, force, target) }))
    .filter(job => job.kinds.length)
  console.log(target === 'screenshots' ? 'Projects requiring screenshots:' : 'Privacy desktop viewports requiring capture:', jobs.length)
  if (!jobs.length || dryRun) return 0
  const failed: string[] = []
  const browser = await chromium.launch()
  try {
    for (const [index, { project, kinds }] of jobs.entries()) {
      console.log(`[${index + 1}/${jobs.length}] ${project.fullName}`)
      await capture(browser, project, kinds, target)
      await saveCatalogue(catalogue)
      const shots: Project['screenshots'] = project[target]
      if (kinds.some(kind => shots?.[kind]?.status === 'failed')) failed.push(project.fullName)
    }
  } finally {
    await browser.close()
  }
  console.log(target, 'completed', jobs.length - failed.length, 'failed', failed.length)
  if (failed.length) console.error('Failed projects:', failed.join(', '))
  return failed.length
}

if (import.meta.main) main().catch(error => {
  console.error(error instanceof Error ? error.message : 'Screenshot generation failed')
  process.exitCode = 1
})
