import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { Octokit } from '@octokit/rest'
import { isConfig } from '../core/catalogue.ts'
import { discover } from './discovery.ts'
import { github } from './inspect.ts'

async function main() {
  const config: unknown = JSON.parse(await readFile('catalogue.config.json', 'utf8'))
  if (!isConfig(config) || !config.sourceAccount) {
    throw new Error('Check catalogue.config.json and set sourceAccount to a GitHub login.')
  }
  const client = process.argv.includes('--gh') ? github() : new Octokit({
    auth: process.env.GITHUB_TOKEN?.trim() || undefined,
    request: { timeout: 30000 },
    log: { debug() {}, info() {}, warn() {}, error() {} },
  })
  const report = await discover(client, config.sourceAccount)
  const partial = report.failures.length > 0 || report.summary.unresolvedUrls > 0 || report.summary.pagesUnknown > 0
  const path = partial ? 'discovery/repositories.partial.json' : 'discovery/repositories.json'
  await mkdir('discovery', { recursive: true })
  const temp = path + '.' + process.pid + '.tmp'
  await writeFile(temp, JSON.stringify(report, null, 2) + '\n')
  await rename(temp, path)
  console.log(JSON.stringify({
    sourceAccount: report.sourceAccount, listingComplete: report.listingComplete,
    ...report.summary, path,
  }, null, 2))
  for (const issue of report.failures) console.error(issue)
  if (partial) process.exitCode = 1
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : 'Discovery failed')
  process.exitCode = 1
})
