import { readFile } from 'node:fs/promises'
import { z } from 'zod'
import { currentAnalysis, sections } from '../core/analysis.ts'
import type { Project } from '../core/catalogue.ts'
import { currentContainerAnalysis } from '../core/container.ts'

// Only repository-relative paths may cross the stdio boundary. Never resolve
// these strings on the host or pass through arbitrary index fields.
const path = z.string().max(512).regex(/^(src|public)\/[\w.@ -]+(?:\/[\w.@ -]+)*$/)
  .refine(value => value.split('/').every(part => !/^[. ]+$/.test(part) && part === part.trim()))
const location = z.strictObject({
  path: path.endsWith('.html'), line: z.int().positive(), endLine: z.int().positive(),
}).refine(h => h.line <= h.endLine)
const strings = z.array(z.string())
const mapping = z.strictObject({
  sectionIndex: z.int().nonnegative(), purpose: z.enum(sections), id: z.string().min(1).nullable(),
  state: z.enum(['confirmed', 'partial', 'ambiguous', 'unknown']),
  classes: strings.optional(), issues: strings.optional(), candidates: z.array(location).optional(),
  html: z.array(location),
  styles: z.array(z.strictObject({ path: path.regex(/\.s?css$/), selector: z.string().min(1) })),
  scripts: z.array(z.strictObject({
    path: path.regex(/\.[cm]?js$/), selectors: strings, carouselIds: strings, accordionClick: z.boolean(),
  })),
  assets: z.array(path),
}).refine(s => {
  if (s.state === 'ambiguous' || s.state === 'unknown') {
    return !s.html.length && !s.styles.length && !s.scripts.length && !s.assets.length
      && (s.state === 'ambiguous' ? !!s.candidates?.length : !s.candidates?.length)
  }
  return !!s.html.length && !s.candidates?.length && (s.state === 'partial'
    || (!!s.id && !!s.styles.length && !s.issues?.length))
})
const index = z.strictObject({
  schemaVersion: z.literal(1), failed: strings,
  projects: z.array(z.strictObject({
    fullName: z.string().min(1), revision: z.string().min(1), url: z.string().min(1),
    issues: strings, sections: z.array(mapping),
  })),
})

function compact(s: z.infer<typeof mapping>) {
  const { state, html, styles, scripts, assets } = s
  if (state === 'ambiguous' || state === 'unknown') return { state }
  return {
    state, html, styles: styles.map(f => f.path), scripts: scripts.map(f => f.path),
    assets: assets.slice(0, 3), assetCount: assets.length,
  }
}

type SectionRows = Map<number, ReturnType<typeof compact>>
type SourceIndex = Map<string, SectionRows>

export function currentSectionSources(input: unknown, projects: Project[]): SourceIndex {
  const result: SourceIndex = new Map()
  const parsed = index.safeParse(input)
  if (!parsed.success) return result
  const { projects: records, failed } = parsed.data
  const names = [...failed, ...records.map(p => p.fullName)]
  if (new Set(names).size !== names.length) return result
  const catalogue = new Map(projects.map(p => [p.fullName, p]))
  for (const record of records) {
    const p = catalogue.get(record.fullName)
    if (!p || p.indexingStatus !== 'indexed' || p.analysisPending || record.revision !== p.lastIndexedRevision
      || record.url !== p.deployedUrl) continue
    const a = currentAnalysis(p)
    if (!a || new Set(record.sections.map(s => s.sectionIndex)).size !== record.sections.length) continue
    const view = p.containerAnalysisPending ? undefined : currentContainerAnalysis(p)?.desktop
    const rows: SectionRows = new Map()
    for (const s of record.sections) {
      if (a.sections[s.sectionIndex] !== s.purpose) continue
      const region = s.purpose === 'footer' ? view?.footer : view?.sections.find(r => r.sectionIndex === s.sectionIndex)
      if ((region?.id ?? null) !== s.id || (region && region.kind !== s.purpose)) continue
      if (s.state === 'confirmed' && record.issues.length) continue
      rows.set(s.sectionIndex, compact(s))
    }
    if (rows.size) result.set(p.fullName, rows)
  }
  return result
}

export async function loadSectionSources(projects: Project[]): Promise<SourceIndex> {
  const file = process.env.CATALOGUE_SECTION_SOURCES || new URL('../discovery/section-sources-all.json', import.meta.url)
  try {
    return currentSectionSources(JSON.parse(await readFile(file, 'utf8')), projects)
  } catch {
    return new Map()
  }
}
