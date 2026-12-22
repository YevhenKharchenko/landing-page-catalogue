import { chromium } from 'playwright'

const version = process.env.VERSION!
const page = `<meta name="viewport" content="width=device-width">
  <button class="burger" onclick="document.querySelector('nav').hidden=false">Menu</button>
  <nav hidden style="position:fixed;inset:0;background:white">
    <a href="#one">One</a> <a href="#two">Two</a>
  </nav>
  <section>Sample</section><section>Project</section><footer>
    ${process.env.HTML_PRIVACY
      ? '<a href="privacy.html">Privacy Policy</a><a href="terms.html">Terms</a>'
      : '<a href="policies.pdf#page=1">Privacy Policy</a><a href="policies.pdf#page=3">Terms</a>'}</footer>`
const privacy = '<header><a href="./">Back</a></header><h1>Privacy Policy</h1><main style="height:35000px">Long document</main>'
globalThis.fetch = async input => {
  const url = new URL(String(input))
  console.log('request', url.pathname)
  if (process.env.FAIL_CAROUSEL && url.pathname.endsWith('/missing.js')) return new Response('', { status: 503 })
  if (process.env.FAIL_CAROUSEL && url.pathname === '/sample/') {
    return new Response(page + '<script src="missing.js"></script>', { headers: { 'Content-Type': 'text/html' } })
  }
  if (url.hostname === 'fixture.github.io') return new Response(url.pathname.endsWith('/privacy.html') ? privacy : page, {
    status: process.env.FAIL_LEGAL ? 503 : 200, headers: { 'Content-Type': 'text/html' },
  })
  if (url.pathname === '/users/fixture/repos') {
    if (version === 'offline') return Response.json({}, { status: 503 })
    return Response.json([{
      full_name: 'fixture/sample', html_url: 'https://github.com/fixture/sample',
      homepage: 'https://fixture.github.io/sample' + (process.env.NEW_URL ? '' : '/'), has_pages: true,
      pushed_at: version, default_branch: 'main', private: false,
    }])
  }
  if (url.pathname === '/repos/fixture/sample/git/trees/main') {
    if (process.env.FAIL_TREE) return Response.json({}, { status: 429 })
    const tree = ['src/index.html', 'src/partials/header.html', 'vite.config.ts'].map(path => ({ type: 'blob', path }))
    return Response.json({ sha: version, truncated: false, tree })
  }
  throw new Error('Unexpected request: ' + url.pathname)
}

// Use real Chromium and WebP encoding, with all site requests fulfilled offline.
const launch = chromium.launch.bind(chromium)
chromium.launch = async options => {
  if (/[\\/]sync\.ts$/.test(process.argv[1]) && 'GITHUB_TOKEN' in process.env) {
    throw new Error('Sync must clear GITHUB_TOKEN before browser launch')
  }
  console.log('browser launch')
  const browser = await launch(options)
  const newPage = browser.newPage.bind(browser)
  browser.newPage = async options => {
    const tab = await newPage(options)
    await tab.route('**/*', route => {
      const policy = route.request().url().endsWith('/privacy.html')
      const fail = process.env.FAIL_CAPTURE || (options?.isMobile && process.env.FAIL_MOBILE)
        || (policy && process.env.FAIL_PRIVACY_CAPTURE)
      return route.fulfill({ status: fail ? 503 : 200, contentType: 'text/html', body: policy ? privacy : page })
    })
    return tab
  }
  return browser
}
