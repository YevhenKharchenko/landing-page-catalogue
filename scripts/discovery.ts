import type { Octokit } from '@octokit/rest'

export interface Repository {
  fullName: string
  repositoryUrl: string
  createdAt: string | null
  updatedAt: string | null
  pushedAt: string | null
  defaultBranch: string | null
  description: string | null
  homepage: string | null
  language: string | null
  archived: boolean | null
  fork: boolean
  hasPages: boolean | null
  deployedUrl: string | null
  urlSource: 'homepage' | 'pages-api' | null
}

interface Failure {
  request: string
  status: number | null
  reason: string
  retryAt: string | null
}

function failure(request: string, error: unknown): Failure {
  // Never serialize Octokit errors, which can contain request headers.
  const e = error as { status?: number, message?: string, response?: { headers: Record<string, string> } }
  const headers = e.response?.headers ?? {}
  const limited = e.status === 429 || (e.status === 403 && (
    headers['x-ratelimit-remaining'] === '0' || !!headers['retry-after'] || /rate limit/i.test(e.message ?? '')
  ))
  const retry = headers['retry-after']
    ? Date.now() + Number(headers['retry-after']) * 1000
    : Number(headers['x-ratelimit-reset']) * 1000

  return {
    request,
    status: e.status ?? null,
    reason: limited ? 'Rate limited' : e.status === 401 ? 'Check GITHUB_TOKEN'
      : e.status === 403 ? 'Access denied' : e.status === 404 ? 'Not found or inaccessible'
      : 'Request failed',
    retryAt: limited && Number.isFinite(retry) ? new Date(retry).toISOString() : null,
  }
}

// Only accept a published homepage when both the Pages flag and exact site path agree.
function pagesHomepage(fullName: string, homepage: string | null) {
  if (!homepage) return null
  const [owner, repo] = fullName.toLowerCase().split('/')
  const host = owner + '.github.io'
  const expected = 'https://' + host + (repo === host ? '' : '/' + repo)
  return homepage.toLowerCase().replace(/\/$/, '') === expected ? homepage : null
}

export async function discover(client: Octokit, sourceAccount: string) {
  const records = new Map<string, Repository>()
  const failures: Failure[] = []
  let listingComplete = false
  let page = 1
  try {
    const pages = client.paginate.iterator(client.rest.repos.listForUser, {
      username: sourceAccount, type: 'owner', sort: 'created', direction: 'desc', per_page: 100,
    })
    for await (const response of pages) {
      for (const repo of response.data) {
        if (repo.private) continue
        const homepage = repo.homepage ?? null
        const deployedUrl = repo.has_pages ? pagesHomepage(repo.full_name, homepage) : null
        records.set(repo.full_name.toLowerCase(), {
          fullName: repo.full_name,
          repositoryUrl: repo.html_url,
          createdAt: repo.created_at ?? null,
          updatedAt: repo.updated_at ?? null,
          pushedAt: repo.pushed_at ?? null,
          defaultBranch: repo.default_branch ?? null,
          description: repo.description,
          homepage,
          language: repo.language ?? null,
          archived: repo.archived ?? null,
          fork: repo.fork,
          hasPages: repo.has_pages ?? null,
          deployedUrl,
          urlSource: deployedUrl ? 'homepage' : null,
        })
      }
      page++
    }
    listingComplete = true
  } catch (error) {
    failures.push(failure('List repositories page ' + page, error))
  }

  const repositories = [...records.values()].sort((a, b) =>
    (b.createdAt ?? '').localeCompare(a.createdAt ?? '') || a.fullName.localeCompare(b.fullName))

  // Finish pagination first so optional site lookups cannot exhaust the listing budget.
  if (listingComplete) {
    for (const record of repositories) {
      if (!record.hasPages || record.deployedUrl) continue
      const [owner, repo] = record.fullName.split('/')
      try {
        const { data } = await client.rest.repos.getPages({ owner, repo })
        if (data.html_url) {
          record.deployedUrl = data.html_url
          record.urlSource = 'pages-api'
        }
      } catch (error) {
        const issue = failure('Pages ' + record.fullName, error)
        failures.push(issue)
        if (issue.reason === 'Rate limited' || issue.status === 401) break
      }
    }
  }

  const enabled = repositories.filter(repo => repo.hasPages)
  return {
    schemaVersion: 1,
    sourceAccount,
    discoveredAt: new Date().toISOString(),
    listingComplete,
    summary: {
      totalRepositories: repositories.length,
      pagesEnabled: enabled.length,
      pagesUnknown: repositories.filter(repo => repo.hasPages === null).length,
      unresolvedUrls: enabled.filter(repo => !repo.deployedUrl).length,
      failedRequests: failures.length,
    },
    failures,
    repositories,
  }
}
