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
import { rankSections, sectionCriteria } from '../core/section-match.ts'
import { rankSource } from './implementation-index.ts'
import { loadSectionSources } from './section-source-index.ts'
import { visualRanking } from './similarity.ts'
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
const shortlist = z.int().min(1).max(10).default(5)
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

  server.registerTool('match_sections', {
    description: 'Rank individual sections by desktop structure, CSS pixel geometry and linked carousels. Includes optional source paths and mapping state. Supply at least one criterion. Index is zero-based. Multiple sections may come from one project.',
    annotations, inputSchema: z.strictObject({ criteria: sectionCriteria, limit: shortlist }),
  }, async ({ criteria, limit }) => {
    const ranked = rankSections(projects, criteria, limit)
    const sources = await loadSectionSources(projects)
    const sections = ranked.map(row => {
      const { repositoryUrl, deployedUrl, screenshots } = links(resolveProject(projects, row.fullName))
      const source = sources.get(row.fullName)?.get(row.sectionIndex)
      return { ...row, repositoryUrl, deployedUrl, screenshots, ...(source && { source }) }
    })
    return result({ sections })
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

  server.registerTool('match_visual_family', {
    description: 'Find visually similar bases from a v1 design profile. Prefer known mobile menu, header and footer details. Omit uncertain fields. Sparse profiles can miss close bases. Scores describe structure, not styling or code reuse.',
    annotations, inputSchema: z.strictObject({ profile, limit: shortlist }),
  }, ({ profile, limit }) => {
    const ranked = visualRanking(projects, parseProfile(profile))
    return result({ projects: ranked.slice(0, limit).map(({ fullName, score, coverage, signals }) => {
      const matches = signals.filter(s => s.similarity === 1)
      const differences = signals.filter(s => s.similarity !== null && s.similarity < 1)
      const unknown = signals.filter(s => s.similarity === null)
      return {
        ...links(resolveProject(projects, fullName)), score, coverage,
        matches: matches.slice(0, 8).map(s => s.field),
        differences: differences.slice(0, 5).map(({ field, expected, actual }) => ({ field, expected, actual })),
        unknown: unknown.slice(0, 5).map(s => s.field),
        counts: { matches: matches.length, differences: differences.length, unknown: unknown.length },
      }
    }) })
  })

  server.registerTool('match_implementation', {
    description: 'Find source-compatible alternatives to an indexed project by owner/name or unique short name. Requires a current local fingerprint index. Compares component evidence, excluding the source. Shared scripts or markup alone cannot establish drop-in compatibility.',
    annotations, inputSchema: z.strictObject({ name, limit: shortlist }),
  }, async ({ name, limit }) => {
    const { ranked, ...scope } = await rankSource(projects, name)
    return result({ ...scope, projects: ranked.slice(0, limit).map(({ fullName, score, coverage, components }) => ({
      ...links(resolveProject(projects, fullName)), score, coverage,
      components: components.map(({ signals, ...component }) => {
        // Summarize each kind of evidence once, even for repeated carousel instances.
        const matches = new Set<string>()
        const differences = new Set<string>()
        const unknown = new Set<string>()
        for (const { field, similarity } of signals) {
          const label = field.includes(':') ? field.split(':').at(-1)! : 'instance'
          const kind = field.includes('.js:') ? 'JS ' : field.includes('.html:') ? 'HTML '
            : field.includes('.scss:') ? 'CSS ' : ''
          const bucket = similarity === null ? unknown : similarity === 1 ? matches : differences
          bucket.add(kind + label)
        }
        return { ...component, matches: [...matches], differences: [...differences], unknown: [...unknown] }
      }),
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
