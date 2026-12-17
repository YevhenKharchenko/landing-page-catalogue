import { chromium } from 'playwright'

const version = process.env.VERSION!
const page = '<section>Sample</section><section>Project</section><footer><a href="terms.pdf">Terms</a></footer>'
globalThis.fetch = async input => {
  const url = new URL(String(input))
  console.log('request', url.pathname)
  if (url.hostname === 'fixture.github.io') return new Response(page)
  if (url.pathname === '/users/fixture/repos') {
    if (version === 'offline') return Response.json({}, { status: 503 })
    return Response.json([{
      full_name: 'fixture/sample', html_url: 'https://github.com/fixture/sample',
      homepage: 'https://fixture.github.io/sample/', has_pages: true,
      pushed_at: version, default_branch: 'main', private: false,
    }])
  }
  if (url.pathname === '/repos/fixture/sample/git/trees/main') {
    if (process.env.FAIL_TREE) return Response.json({}, { status: 429 })
    return Response.json({ sha: version, truncated: false, tree: [] })
  }
  throw new Error('Unexpected request: ' + url.pathname)
}

// Use real Chromium and WebP encoding, with all site requests fulfilled offline.
const launch = chromium.launch.bind(chromium)
chromium.launch = async options => {
  const browser = await launch(options)
  const newPage = browser.newPage.bind(browser)
  browser.newPage = async options => {
    const tab = await newPage(options)
    await tab.route('**/*', route => route.fulfill({
      status: process.env.FAIL_CAPTURE ? 503 : 200, contentType: 'text/html', body: page,
    }))
    return tab
  }
  return browser
}
