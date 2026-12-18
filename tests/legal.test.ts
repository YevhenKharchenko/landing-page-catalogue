import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isCatalogue, legalAnalysisVersion, needsLegalAnalysis, type Project } from '../core/catalogue.ts'
import { inspectHtml, inspectTree, legalFormat } from '../core/evidence.ts'
import { documents, landingLinks, privacyNavigation } from '../scripts/legal-html.ts'
import { inspectLegal } from '../scripts/legal.ts'

const url = 'https://fixture.github.io/demo/'
const privacy = url + 'privacy.html'
const project: Project = {
  fullName: 'fixture/demo', deployedUrl: url, repositoryUrl: 'https://github.com/fixture/demo',
  createdAt: null, indexingStatus: 'indexed', lastIndexedRevision: 'abc',
}
const page = inspectHtml('<a href="privacy.html">Privacy</a><a href="terms-of-use.html">Terms</a>')
const tree = inspectTree(['src/privacy.html', 'src/terms.html', 'src/public/policies.pdf'], 'abc')

test('matched inspection reuses deployed HTML links and only reads Privacy', async () => {
  const reads: string[] = []
  const result = await inspectLegal(project, { page, tree, url }, async target => {
    reads.push(target)
    return '<header><nav><a href="./#about">About</a><a href="index.html#faq">FAQ</a></nav></header>'
  })
  assert.deepEqual(reads, [privacy])
  assert.deepEqual(result, {
    version: legalAnalysisVersion, url, revision: 'abc', privacyNavigation: 'full',
    privacy: { url: privacy, format: 'HTML' }, terms: { url: url + 'terms-of-use.html', format: 'HTML' },
  })
})

test('shared PDF labels preserve fragments and override mixed source evidence', async () => {
  const html = '<a href="policies.pdf#page=3">Terms &amp; Conditions</a>' +
    '<a href="policies.pdf#page=1"><span>Privacy Policy</span></a><a href="policies.pdf#page=4">Cookies</a>'
  const evidence = { url, tree, page: inspectHtml(html), errors: [] }
  assert.equal(legalFormat(evidence), 'Mixed')
  const result = await inspectLegal({ ...project, legalFormat: 'Mixed' }, evidence, async target => {
    assert.equal(target, url)
    return html
  })
  assert.deepEqual(result.privacy, { url: url + 'policies.pdf#page=1', format: 'PDF' })
  assert.deepEqual(result.terms, { url: url + 'policies.pdf#page=3', format: 'PDF' })
  assert.equal(result.privacyNavigation, 'not-applicable')
})

test('stale and absent evidence refresh deployed links without publishing source paths', async () => {
  for (const cache of [undefined, { tree, page, url: url + 'old/' }, { tree: { ...tree, revision: 'old' }, page, url }]) {
    const result = await inspectLegal(project, cache, async target => {
      assert.equal(target, url)
      return '<a href="terms.html">Termini e Condizioni</a>'
    })
    assert.equal(result.privacy, null)
    assert.equal(result.privacyNavigation, 'unknown')
    assert.equal(result.terms?.url, url + 'terms.html')
  }
})

test('duplicate links coalesce, conflicting candidates and unlabeled fragments stay unresolved', () => {
  const html = '<a href="./privacy-policy.html?v=2#data">Privacy</a><a href="policies.pdf#page=7"></a>'
  const links = landingLinks(html + html)
  assert.deepEqual(documents(url, links), {
    privacy: { url: url + 'privacy-policy.html?v=2#data', format: 'HTML' }, terms: null,
  })
  assert.equal(documents(url, [...links, { href: 'privacy.htm' }]).privacy, null)
})

test('standalone text and icon links ignore footer, content, article headers and scripts', () => {
  for (const inner of ['Back to Home', '<svg><use href="icons.svg#close"></use></svg>']) {
    const html = '<header><a href="./index.html">' + inner + '</a></header>' +
      '<article><header><a href="./#news">News</a></header></article>' +
      '<script>"<header>"</script><footer><nav><a href="./#about">About</a></nav></footer>'
    assert.equal(privacyNavigation(html, privacy, url), 'return-only')
  }
})

test('distinct internal destinations matter, ambiguous headers stay unknown', () => {
  const link = '<a href="./">Home</a>'
  const nav = (body: string) => privacyNavigation('<header role="banner">' + body + '</header>', privacy, url)
  assert.equal(nav('<nav>' + link + '<a href="reviews.html">Reviews</a></nav>'), 'full')
  assert.equal(nav(link.repeat(6)), 'return-only')
  assert.equal(nav(link + '<button>Open</button>'), 'unknown')
  assert.equal(nav('<a href="#top">Top</a>'), 'unknown')
  assert.equal(nav('<a href="https://other.example/">Elsewhere</a>'), 'unknown')
  assert.equal(privacyNavigation(link, privacy, url), 'unknown')
})

test('catalogue validates optional legal analysis and consistent navigation', () => {
  const data = { version: 1, revision: 'abc', url, privacy: { url: privacy, format: 'HTML' },
    terms: null, privacyNavigation: 'unknown' }
  const valid = (legalAnalysis: unknown) => isCatalogue({ schemaVersion: 1, projects: [{ ...project, legalAnalysis }] })
  assert.ok(valid(undefined))
  assert.ok(valid(data))
  for (const fields of [{ version: 0 }, { url: 'file:///demo' }, { revision: '' },
    { privacyNavigation: 'not-applicable' }, { privacyNavigation: 'back' },
    { terms: { url: privacy, format: 'PDF' } }, { privacy: null, privacyNavigation: 'full' }]) {
    assert.equal(valid({ ...data, ...fields }), false)
  }
})

test('only a matching landing menu with actual section targets confirms copied bare fragments', async () => {
  const menu = '<header><nav><a href="#home">Home</a><a href="#play">Play</a></nav></header>'
  const sections = '<section id="home"></section><section id="play"></section>'
  const check = async (landing: string, legal = menu) =>
    (await inspectLegal(project, { page, tree, url }, async target => target === url ? landing : legal)).privacyNavigation
  assert.equal(await check(menu + sections), 'full')
  assert.equal(await check(menu), 'unknown')
  assert.equal(await check(sections), 'unknown')
  assert.equal(await check(menu + sections, menu + sections), 'unknown')
})

test('legal freshness is independent of desktop state and retries only pending or stale analysis', async () => {
  const legalAnalysis = await inspectLegal(project, { page, tree, url }, async () => '<main>Policy</main>')
  const current = { ...project, legalAnalysis }
  assert.equal(needsLegalAnalysis(project), true)
  assert.equal(needsLegalAnalysis({ ...current, analysisPending: true }), false)
  assert.equal(needsLegalAnalysis({ ...current, legalAnalysisPending: true }), true)
  assert.equal(needsLegalAnalysis({ ...current, lastIndexedRevision: 'new' }), true)
  assert.equal(needsLegalAnalysis({ ...current, deployedUrl: url + 'new/' }), true)
  assert.equal(needsLegalAnalysis({ ...current, legalAnalysis: { ...legalAnalysis, version: 2 } }), true)
  assert.equal(isCatalogue({ schemaVersion: 1, projects: [{ ...current, legalAnalysisPending: false }] }), false)
})
