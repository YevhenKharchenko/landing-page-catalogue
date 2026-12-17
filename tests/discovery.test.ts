import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Octokit } from '@octokit/rest'
import { discover } from '../scripts/discovery.ts'

function mockClient(...responses: Response[]) {
  const urls: string[] = []
  const client = new Octokit({
    request: {
      fetch: async (url: string) => {
        urls.push(url)
        return responses.shift() ?? Response.json({}, { status: 500 })
      },
    },
    log: { debug() {}, info() {}, warn() {}, error() {} },
  })
  return { client, urls }
}

const repo = {
  full_name: 'fixture/old', html_url: 'https://github.com/fixture/old',
  homepage: 'https://fixture.github.io/old/', has_pages: true,
  created_at: '2011-02-03T00:00:00Z', private: false, fork: false, description: null,
}

const next = { headers: { link: '<https://api.github.com/users/fixture/repos?page=2>; rel="next"' } }

test('follows pagination, retains old and non-Pages repositories and sorts newest first', async () => {
  const { client, urls } = mockClient(
    Response.json([repo], next),
    Response.json([
      { ...repo, full_name: 'fixture/private', private: true },
      { ...repo, full_name: 'fixture/new', created_at: '2025-01-01T00:00:00Z', has_pages: false },
    ]),
  )
  const report = await discover(client, 'fixture')
  assert.equal(urls.length, 2)
  assert.match(urls[0], /users\/fixture\/repos\?.*per_page=100/)
  assert.match(urls[1], /page=2/)
  assert.equal(report.listingComplete, true)
  assert.deepEqual(report.repositories.map(r => [r.fullName, r.deployedUrl]), [
    ['fixture/new', null], ['fixture/old', repo.homepage],
  ])
  assert.equal(report.summary.pagesEnabled, 1)
  assert.equal(report.summary.failedRequests, 0)
})

test('uses Pages metadata for custom domains and preserves enabled status on lookup failure', async () => {
  const { client, urls } = mockClient(
    Response.json([{ ...repo, homepage: null }, { ...repo, full_name: 'fixture/other' }]),
    Response.json({ html_url: 'https://example.org/' }),
    Response.json({ message: 'Not Found' }, { status: 404 }),
  )
  const report = await discover(client, 'fixture')
  assert.match(urls[1], /repos\/fixture\/old\/pages$/)
  assert.equal(report.repositories[0].deployedUrl, 'https://example.org/')
  assert.equal(report.repositories[1].deployedUrl, null)
  assert.equal(report.summary.pagesEnabled, 2)
  assert.equal(report.summary.unresolvedUrls, 1)
  assert.equal(report.summary.failedRequests, 1)
})

test('rate limits preserve previous pages and report the reset time without leaking request details', async () => {
  const { client, urls } = mockClient(
    Response.json([{ ...repo, homepage: null }], next),
    Response.json({ message: 'sensitive detail' }, {
      status: 403, headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1800000000' },
    }),
  )
  const report = await discover(client, 'fixture')
  assert.equal(urls.length, 2)
  assert.equal(report.listingComplete, false)
  assert.equal(report.summary.totalRepositories, 1)
  assert.equal(report.failures[0].reason, 'Rate limited')
  assert.equal(report.failures[0].retryAt, new Date(1800000000000).toISOString())
  assert.doesNotMatch(JSON.stringify(report), /sensitive detail/)
})

test('invalid authentication is reported separately from an empty account', async () => {
  const { client } = mockClient(Response.json({ message: 'Bad credentials' }, { status: 401 }))
  const report = await discover(client, 'fixture')
  assert.equal(report.listingComplete, false)
  assert.equal(report.summary.failedRequests, 1)
  assert.equal(report.failures[0].status, 401)
})
