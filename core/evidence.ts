export function legalDocument(path: string, label = '') {
  const clean = path.split(/[?#]/)[0]
  if (!clean || !/\.(?:html?|pdf)$/i.test(clean)) return false
  const name = (clean + ' ' + label).toLowerCase().replace(/[^a-z]/g, '')
  return /privacy|polic(?:y|ies)|terms|conditions|cookies?|legal|disclaimer|agreement|dataprotection/.test(name)
}

export function inspectHtml(html: string) {
  const markup = html.replace(/<!--.*?-->|<script\b[^>]*>.*?<\/script>/gis, '')
  const links = new Set<string>()
  for (const anchor of markup.matchAll(/<a\b([^>]*)>(.*?)<\/a\s*>/gis)) {
    const path = anchor[1].match(/\shref\s*=\s*["']([^"']+)["']/i)?.[1]?.trim()
    if (path && !/^(?:[a-z]+:|\/\/)/i.test(path) && legalDocument(path, anchor[2].replace(/<[^>]+>/g, ''))) {
      links.add(path)
    }
  }
  return {
    title: markup.match(/<title\b[^>]*>(.*?)<\/title>/is)?.[1].trim() ?? null,
    sections: markup.match(/<section\b/gi)?.length ?? 0,
    footer: /<footer\b/i.test(markup),
    links: [...links],
  }
}

export function inspectTree(paths: string[], revision: string) {
  return {
    revision,
    vite: paths.some(path => /^vite\.config\.[cm]?[jt]s$/.test(path)),
    vitePromo: paths.includes('src/partials/vite-promo.html'),
    entries: paths.filter(path => /(^|\/)index\.html?$/i.test(path)),
    legalFiles: paths.filter(path => legalDocument(path)),
    partials: paths.filter(path => /(^|\/)partials\/.*\.html?$/i.test(path)).length,
  }
}

export interface Evidence {
  page?: ReturnType<typeof inspectHtml>
  tree?: ReturnType<typeof inspectTree>
  errors: string[]
}

export function legalFormat({ page, tree }: Evidence) {
  const paths = [...(page?.links ?? []), ...(tree?.legalFiles ?? [])]
    .map(path => path.split(/[?#]/)[0])
  const html = paths.some(path => /\.html?$/i.test(path))
  const pdf = paths.some(path => /\.pdf$/i.test(path))
  if (html && pdf) return 'Mixed'
  if (html) return 'HTML'
  if (pdf) return 'PDF'
  return 'Unknown'
}
