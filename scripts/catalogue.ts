import { project, setOverride } from '../core/classification.ts'
import { cataloguePath, configPath, inputs, save, saveCatalogue } from './files.ts'
import { readFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { currentHeaderAnalysis } from '../core/header.ts'
import { carouselData } from '../core/carousel-filter.ts'
import { carouselFields, headerFields, footerFields } from '../core/search-input.ts'
import { currentFooterAnalysis } from '../core/footer.ts'
import { z } from 'zod'
import { checkSectionRange, legalFields, structuralFields } from '../core/search-input.ts'
import { currentPrivacyShot, isCatalogue, legalFacts } from '../core/catalogue.ts'
import { filterProjects } from '../core/browse.ts'
import { backdropStatuses, currentAnalysis, directions, mobileMenuTypes } from '../core/analysis.ts'
import { parseProfile } from '../core/profile.ts'
import { rankProjects } from '../core/match.ts'
import { resolveProject, searchMetadata, summary } from '../core/search.ts'

function integer(value: string, flag: string) {
  if (!/^\d+$/.test(value)) throw new Error('Expected a nonnegative integer for ' + flag)
  return Number(value)
}

function section(value: string) {
  const row: Record<string, unknown> = Object.create(null)
  for (const part of value.trim().split(/\s+/)) {
    const [key, list, ...extra] = part.split('=')
    if (!key || !list || extra.length) throw new Error('Expected --section "purposes=features gridColumns=3,4"')
    if (key in row) throw new Error('Repeated --section field ' + key + '. Separate alternatives with commas.')
    const values = list.split(',')
    row[key] = key === 'gridColumns' ? values.map(v => integer(v, 'gridColumns')) : values
  }
  return row
}

function criteria(value?: string) {
  if (value === undefined) return
  const fields: Record<string, string | boolean | number> = Object.create(null)
  for (const part of value.trim().split(/\s+/)) {
    const [key, raw, ...extra] = part.split('=')
    if (!key || !raw || extra.length || key in fields) throw new Error('Invalid or repeated criterion: ' + part)
    fields[key] = key === 'legalLinkCount' ? integer(raw, key)
      : raw === 'true' || raw === 'false' ? raw === 'true' : raw
  }
  return fields
}

function carousel(value: string) {
  const row: Record<string, unknown> = Object.create(null)
  for (const [path, raw] of Object.entries(criteria(value)!)) {
    const [width, field, ...rest] = path.split('.')
    if (path === 'role' || path === 'content') row[path] = raw
    else {
      if (!field || rest.length || !['desktop', 'mobile'].includes(width)) throw Error('Invalid carousel field ' + path)
      const view = (row[width] ??= Object.create(null)) as Record<string, unknown>
      view[field] = ['visibleSlides', 'indicatorCount'].includes(field) ? integer(String(raw), path) : raw
    }
  }
  return row
}

function searchArgs(args: string[]) {
  const string = { type: 'string' } as const
  const { values, positionals, tokens } = parseArgs({ args, allowPositionals: true, tokens: true, options: {
    carousel: { ...string, multiple: true }, 'carousel-count': string,
    section: { ...string, multiple: true }, 'min-sections': string, 'max-sections': string,
    'legal-format': string, 'privacy-format': string, 'privacy-navigation': string,
    'desktop-header': string, 'mobile-header': string,
    'desktop-footer': string, 'mobile-footer': string,
    'mobile-menu-type': string, 'mobile-menu-direction': string,
    'mobile-menu-backdrop': string, 'mobile-menu-header-visible': string,
  } })
  const seen = new Set<string>()
  for (const token of tokens) {
    if (token.kind !== 'option' || token.name === 'section' || token.name === 'carousel') continue
    if (seen.has(token.name)) throw new Error('Use --' + token.name + ' only once')
    seen.add(token.name)
  }
  const result = z.strictObject({
    ...structuralFields,
    ...legalFields,
    ...headerFields,
    ...footerFields,
    ...carouselFields,
    mobileMenuType: z.enum(mobileMenuTypes).optional(),
    mobileMenuDirection: z.enum(directions).optional(),
    mobileMenuBackdrop: z.enum([...backdropStatuses, 'true', 'false']).optional(),
    mobileMenuHeaderVisible: z.enum(['true', 'false']).optional(),
  }).safeParse({
    carousels: values.carousel?.map(carousel),
    carouselCount: values['carousel-count'] === undefined ? undefined : integer(values['carousel-count'], '--carousel-count'),
    sectionConstraints: values.section?.map(section),
    desktopHeader: criteria(values['desktop-header']), mobileHeader: criteria(values['mobile-header']),
    desktopFooter: criteria(values['desktop-footer']), mobileFooter: criteria(values['mobile-footer']),
    legalFormat: values['legal-format'], privacyFormat: values['privacy-format'], privacyNavigation: values['privacy-navigation'],
    minSectionCount: values['min-sections'] === undefined ? undefined : integer(values['min-sections'], '--min-sections'),
    maxSectionCount: values['max-sections'] === undefined ? undefined : integer(values['max-sections'], '--max-sections'),
    mobileMenuType: values['mobile-menu-type'], mobileMenuDirection: values['mobile-menu-direction'],
    mobileMenuBackdrop: values['mobile-menu-backdrop'], mobileMenuHeaderVisible: values['mobile-menu-header-visible'],
  })
  if (!result.success) throw new Error(z.prettifyError(result.error))
  checkSectionRange(result.data)
  const { mobileMenuBackdrop, mobileMenuHeaderVisible, legalFormat, ...rest } = result.data
  return { names: positionals, filters: {
    ...rest,
    legal: legalFormat,
    mobileMenuBackdrop: mobileMenuBackdrop === 'true' ? true : mobileMenuBackdrop === 'false' ? false : mobileMenuBackdrop,
    mobileMenuHeaderVisible: mobileMenuHeaderVisible === undefined ? undefined : mobileMenuHeaderVisible === 'true',
  } }
}

async function query(action: string, args: string[]) {
  const json = args.includes('--json')
  const input = args.filter(arg => arg !== '--json')
  const { names, filters } = action === 'search' ? searchArgs(input) : { names: input, filters: {} }
  if ((!names.length && Object.values(filters).every(v => v === undefined)) || (['inspect', 'match'].includes(action) && names.length !== 1)
    || (action === 'compare' && (names.length < 2 || names.length > 3))) {
    throw new Error('Usage: match profile.json | search "terms" | inspect name | compare name name [name] [--json]')
  }
  const data: unknown = JSON.parse(await readFile(cataloguePath, 'utf8'))
  if (!isCatalogue(data)) throw new Error('Invalid catalogue')
  if (action === 'match') {
    const profile = parseProfile(JSON.parse(await readFile(names[0], 'utf8')))
    const results = rankProjects(data.projects, profile)
    if (json) console.log(JSON.stringify(results, null, 2))
    else for (const r of results) {
      console.log(r.fullName, r.score + '% similarity', r.coverage + '% coverage')
      for (const group of ['matches', 'differences', 'unknown'] as const) {
        console.log(' ', group, r[group].map(e => e.field + '=' + e.expected
          + (group === 'differences' ? ' (found ' + e.actual + ')' : '')).join(', ') || '-')
      }
    }
    return
  }
  const projects = action === 'search'
    ? filterProjects(names.length ? searchMetadata(data.projects, names.join(' ')) : data.projects, filters)
    : names.map(name => resolveProject(data.projects, name))
  if (json) {
    const records = projects.map(p => ({
      ...p, analysis: currentAnalysis(p) ?? null, ...(p.legalAnalysis ? legalFacts(p) : {}),
      headerAnalysis: currentHeaderAnalysis(p),
      carouselAnalysis: carouselData(p), footerAnalysis: currentFooterAnalysis(p),
      privacyScreenshots: currentPrivacyShot(p) ? p.privacyScreenshots : undefined,
    }))
    console.log(JSON.stringify(action === 'inspect' ? records[0] : records, null, 2))
  } else if (action === 'search') {
    for (const p of projects) {
      const row = summary(p)
      console.log(p.fullName, '—', row.Layout, '· Menu', row.Menu,
        '· Legal', row.Legal, '· Privacy', row.Privacy, '· Terms', row.Terms, '· Headers', row.Headers, '· Footers', row.Footers)
    }
    console.log(projects.length, 'matches')
  } else {
    const rows = projects.map(summary)
    for (const key of Object.keys(rows[0]) as (keyof typeof rows[number])[]) {
      console.log(key.padEnd(10), rows.map(row => row[key]).join('  |  '))
    }
  }
}

async function main() {
  const [action, name, ...extra] = process.argv.slice(2)
  if (['search', 'inspect', 'compare', 'match'].includes(action)) return query(action, process.argv.slice(3))
  if ((action !== 'add' && action !== 'remove') || !name || extra.length) {
    throw new Error('Usage: npm run catalogue -- add|remove repo-name')
  }
  const { config, catalogue, repos } = await inputs()
  const fullName = (name.includes('/') ? name : config.sourceAccount + '/' + name).toLowerCase()
  const repo = repos.find(r => r.fullName.toLowerCase() === fullName)
  if (!repo) throw new Error('Unknown repository. Check discovery results.')
  if (action === 'add' && (!repo.hasPages || !repo.deployedUrl)) {
    throw new Error('A known Pages deployment is required.')
  }
  const existing = catalogue.projects.find(p => p.fullName.toLowerCase() === fullName)
  const projects = catalogue.projects.filter(p => p !== existing)
  if (action === 'add') projects.push(existing ?? project(repo, null))
  await save(configPath, setOverride(config, repo.fullName, action))
  await saveCatalogue({ schemaVersion: 1, projects })
  console.log(JSON.stringify({ action, fullName: repo.fullName, projects: projects.length }))
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : 'Catalogue update failed')
  process.exitCode = 1
})
