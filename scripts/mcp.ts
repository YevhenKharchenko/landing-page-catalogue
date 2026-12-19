import { readFile } from 'node:fs/promises'
import { currentHeaderAnalysis } from '../core/header.ts'
import { carouselData } from '../core/carousel-filter.ts'
import { carouselFields, headerFields, footerFields } from '../core/search-input.ts'
import { currentFooterAnalysis } from '../core/footer.ts'
import { McpServer } from '@modelcontextprotocol/server'
import { StdioServerTransport } from '@modelcontextprotocol/server/stdio'
import { z } from 'zod'
import { backdropStatus, backdropStatuses, components, currentAnalysis, detected, directions, layouts, menuFacts, mobileMenuTypes, placements, sectionKinds, sections } from '../core/analysis.ts'
import { filterProjects } from '../core/browse.ts'
import { checkSectionRange, legalFields, requiredComponents, structuralFields } from '../core/search-input.ts'
import { currentPrivacyShot, isCatalogue, legalFacts, shotKinds, type Project } from '../core/catalogue.ts'
import { rankProjects } from '../core/match.ts'
import { parseProfile } from '../core/profile.ts'
import { resolveProject, searchMetadata, summary } from '../core/search.ts'

async function loadCatalogue() {
  const remote = process.env.CATALOGUE_URL
  const url = remote ? new URL(remote) : new URL('../public/data/catalogue.json', import.meta.url)
  let data: unknown
  if (remote) {
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) {
      throw new Error('CATALOGUE_URL must be a public HTTP(S) URL without credentials')
    }
    const response = await fetch(url, { signal: AbortSignal.timeout(10000), redirect: 'error' })
    if (!response.ok) throw new Error('Catalogue request failed with HTTP ' + response.status)
    data = await response.json()
  } else {
    data = JSON.parse(await readFile(url, 'utf8'))
  }
  if (!isCatalogue(data)) throw new Error('Invalid catalogue')
  return { projects: data.projects, base: new URL('../', url) }
}

const name = z.string().trim().min(1).max(150).regex(/^(?:[\w-]+\/)?[\w.-]+$/)
const limit = z.int().min(1).max(10).default(10)
const backdrop = z.union([z.boolean(), z.enum(backdropStatuses)])
const profile = z.strictObject({
  ...headerFields,
  ...footerFields,
  ...carouselFields,
  schemaVersion: z.literal(1),
  sourceProject: name.optional().describe('Full owner/name to exclude'),
  mobileMenuType: z.enum(mobileMenuTypes).nullish(),
  mobileMenuDirection: z.enum(directions).nullish(),
  mobileMenuBackdrop: backdrop.nullish(),
  mobileMenuHeaderVisible: z.boolean().nullish(),
  heroLayout: z.enum(layouts).nullish(),
  legalFormat: legalFields.legalFormat.nullable(),
  privacyFormat: legalFields.privacyFormat.nullable(),
  privacyNavigation: legalFields.privacyNavigation.nullable(),
  components: z.array(z.enum(components)).max(components.length).optional(),
  sections: z.array(z.strictObject({
    purpose: z.enum(sections).nullish(),
    layout: z.enum(sectionKinds).nullish(),
    columns: z.int().positive().nullish(),
    imagePlacement: z.enum(placements).nullish(),
  })).max(50).optional(),
})
const annotations = { readOnlyHint: true, destructiveHint: false, openWorldHint: false }

function result(structuredContent: Record<string, unknown>) {
  return { structuredContent, content: [{ type: 'text' as const, text: JSON.stringify(structuredContent) }] }
}

async function main() {
  const { projects, base } = await loadCatalogue()
  const server = new McpServer({ name: 'landing-page-catalogue', version: '1.0.0' })
  function links(p: Project) {
    const screenshots: Record<string, string> = {}
    for (const kind of shotKinds) {
      const shot = p.screenshots?.[kind]
      if (shot?.status === 'success' && shot.path) screenshots[kind] = new URL(shot.path, base).href
    }
    const privacy = currentPrivacyShot(p)
    if (privacy?.path) screenshots.privacy = new URL(privacy.path, base).href
    return { mobileMenuBackdropStatus: backdropStatus(currentAnalysis(p)?.mobileMenu), fullName: p.fullName, repositoryUrl: p.repositoryUrl, deployedUrl: p.deployedUrl, screenshots }
  }

  server.registerTool('search_projects', {
    description: 'Search metadata terms such as "card grid 3 columns" and combine optional filters.',
    annotations,
    inputSchema: z.strictObject({
      query: z.string().trim().min(1).max(300).optional(),
      ...legalFields,
      ...headerFields,
      ...footerFields,
      ...carouselFields,
      year: z.string().regex(/^(\d{4}|Unknown)$/).optional(),
      heroLayout: z.enum([...layouts, 'unanalysed']).optional(),
      mobileMenuType: z.enum(mobileMenuTypes).optional(),
      mobileMenuDirection: z.enum(directions).optional(),
      mobileMenuBackdrop: backdrop.optional(),
      mobileMenuHeaderVisible: z.boolean().optional(),
      component: z.enum(components).optional(),
      components: requiredComponents,
      ...structuralFields,
      sort: z.enum(['newest', 'oldest', 'az', 'za']).optional(),
      offset: z.int().nonnegative().default(0), limit,
    }),
  }, ({ query, legalFormat, heroLayout, offset, limit, component, components = [], ...filters }) => {
    checkSectionRange(filters)
    const matches = filterProjects(query ? searchMetadata(projects, query) : projects,
      { legal: legalFormat, layout: heroLayout, component: component ? [component, ...components] : components, ...filters })
    return result({ total: matches.length, offset, projects: matches.slice(offset, offset + limit).map(p => {
      const a = currentAnalysis(p)
      return { ...links(p), createdAt: p.createdAt, legalFormat: p.legalFormat ?? null, ...legalFacts(p),
        headerAnalysis: currentHeaderAnalysis(p) ?? null,
        carouselAnalysis: carouselData(p) ?? null, footerAnalysis: currentFooterAnalysis(p) ?? null,
        ...menuFacts(a?.mobileMenu), mobileMenu: a?.mobileMenu ?? null,
        heroLayout: a?.heroLayout ?? null, components: a ? detected(a) : null }
    }) })
  })

  server.registerTool('get_project', {
    description: 'Inspect current analysis and indexing metadata by owner/name or unique short name.',
    annotations, inputSchema: z.strictObject({ name }),
  }, ({ name }) => {
    const p = resolveProject(projects, name)
    return result({ ...p, ...links(p), ...legalFacts(p), analysis: currentAnalysis(p) ?? null,
      headerAnalysis: currentHeaderAnalysis(p) ?? null,
      carouselAnalysis: carouselData(p) ?? null, footerAnalysis: currentFooterAnalysis(p) ?? null,
      privacyScreenshots: currentPrivacyShot(p) ? p.privacyScreenshots : undefined })
  })

  server.registerTool('compare_projects', {
    description: 'Compare layouts, sections, legal documents, components and stack for two or three projects in input order.',
    annotations, inputSchema: z.strictObject({ names: z.array(name).min(2).max(3) }),
  }, ({ names }) => {
    const selected = names.map(n => resolveProject(projects, n))
    if (new Set(selected).size !== selected.length) throw new Error('Select distinct projects')
    return result({ projects: selected.map(p => {
      const { Layout, Menu, Visual, CTAs, Blocks, Sections, Stack, Structure, Legal } = summary(p)
      return { ...links(p), ...menuFacts(currentAnalysis(p)?.mobileMenu), ...legalFacts(p), legalFormat: p.legalFormat ?? null,
        headerAnalysis: currentHeaderAnalysis(p) ?? null, carouselAnalysis: carouselData(p) ?? null, footerAnalysis: currentFooterAnalysis(p) ?? null,
        Layout, Menu, Visual, CTAs, Blocks, Sections, Stack, Structure, Legal }
    }) })
  })

  server.registerTool('match_design', {
    description: 'Rank by ordered desktop blocks and reusable features. Omit unknown design facts.',
    annotations, inputSchema: z.strictObject({ profile, limit }),
  }, ({ profile, limit }) => {
    const ranked = rankProjects(projects, parseProfile(profile)).slice(0, limit)
    return result({ projects: ranked.map(r => ({
      ...links(resolveProject(projects, r.fullName)), score: r.score, coverage: r.coverage,
      matches: r.matches.map(e => e.field), unknown: r.unknown.map(e => e.field),
      differences: r.differences.map(({ field, expected, actual }) => ({ field, expected, actual })),
    })) })
  })

  server.registerTool('get_screenshots', {
    description: 'List landing and current Privacy Policy screenshot URLs by project name without fetching images.',
    annotations, inputSchema: z.strictObject({ name }),
  }, ({ name }) => result(links(resolveProject(projects, name))))

  await server.connect(new StdioServerTransport())
}

main().catch(error => {
  console.error('Catalogue MCP startup failed:', error instanceof Error ? error.message : 'Unknown error')
  process.exitCode = 1
})
