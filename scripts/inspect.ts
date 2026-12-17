import { execFileSync } from 'node:child_process'
import { readFile, writeFile, rename } from 'node:fs/promises'
import { Octokit } from '@octokit/rest'
import { inspectHtml, inspectTree, type Evidence } from '../core/evidence.ts'
import type { Repository } from './discovery.ts'

export function github() {
  try {
    const auth = execFileSync(process.env.GH_PATH || 'gh', ['auth', 'token', '--hostname', 'github.com'],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
    if (auth) return new Octokit({ auth, request: { timeout: 30000 },
      log: { debug() {}, info() {}, warn() {}, error() {} } })
  } catch {
    // Do not propagate subprocess output.
  }
  throw new Error('GitHub CLI login unavailable. Check gh auth status or GH_PATH.')
}

type Cached = Omit<Evidence, 'errors'> & { pushedAt: string | null, url: string | null, branch: string | null }
type Cache = Record<string, Cached>

export async function inspect(repos: Repository[], client?: Octokit, path = 'discovery/inspections.json') {
  const cache: Cache = await readFile(path, 'utf8').then(JSON.parse, error => {
    if (error.code === 'ENOENT') return {}
    throw error
  })
  const results = new Map<string, Evidence>()
  let stopped = false
  let cursor = 0
  async function worker() {
    while (cursor < repos.length) {
      const repo = repos[cursor++]
      const { fullName, pushedAt, deployedUrl: url, defaultBranch: branch } = repo
      const [owner, name] = fullName.split('/')
      let item = cache[fullName]
      if (!pushedAt || item?.pushedAt !== pushedAt || item.url !== url || item.branch !== branch) {
        item = cache[fullName] = { pushedAt, url, branch }
      }
      const errors: string[] = []
      if (!item.page && url) {
        try {
          const site = new URL(url)
          if (site.protocol !== 'https:' || site.hostname !== owner.toLowerCase() + '.github.io') {
            throw new Error()
          }
          const response = await fetch(site, { redirect: 'manual', signal: AbortSignal.timeout(15000) })
          if (response.ok) item.page = inspectHtml(await response.text())
          else errors.push('Homepage HTTP ' + response.status)
        } catch {
          errors.push('Homepage unavailable or outside owner GitHub Pages host')
        }
      }
      // Older cached trees lack the promo flag. Only ambiguous templates need a fresh lookup.
      const checkStarter = item.tree?.vitePromo === undefined && item.page?.title === 'New App Template'
        && !item.page.footer && !item.page.links.length && !item.tree?.legalFiles.length
      if (client && (!item.tree || checkStarter) && branch && !stopped) {
        try {
          const { data } = await client.rest.git.getTree({ owner, repo: name, tree_sha: branch, recursive: '1' })
          if (data.truncated) errors.push('Incomplete Git tree')
          else item.tree = inspectTree(data.tree.flatMap(file =>
            file.type === 'blob' && file.path ? [file.path] : []), data.sha)
        } catch (error) {
          const status = (error as { status?: number }).status
          if (status === 401 || status === 403 || status === 429) stopped = true
          errors.push('Git tree unavailable: ' + (status ?? 'network error'))
        }
      }
      if (!item.tree && stopped) errors.push('API inspection stopped after authentication or rate limit error')
      results.set(fullName, { page: item.page, tree: item.tree, errors })
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker))
  await writeFile(path + '.tmp', JSON.stringify(cache, null, 2) + '\n')
  await rename(path + '.tmp', path)
  return results
}
