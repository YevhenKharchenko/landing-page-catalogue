import { readFile } from 'node:fs/promises'
import { z } from 'zod'
import type { Project } from '../core/catalogue.ts'
import { resolveProject } from '../core/search.ts'
import { implementationRanking } from './similarity.ts'

const digest = z.string().regex(/^[a-f0-9]{64}$/)
const state = z.enum(['present', 'partial', 'unknown', 'failed', 'absent'])
const file = z.object({
  path: z.string(), state, raw: digest.optional(), normalized: digest.optional(),
  links: z.array(z.string()).optional(), rules: z.array(z.string()).optional(),
  organization: digest.optional(),
}).refine(f => f.state !== 'present' || !!f.raw)
const component = z.object({ state, files: z.array(file) })
const instance = component.extend({
  path: z.string(), index: z.int().nonnegative(), declared: z.record(z.string(), z.unknown()),
})
const index = z.object({
  schemaVersion: z.literal(1),
  projects: z.array(z.object({
    fullName: z.string(), revision: z.string().nullable(), state,
    implementation: z.object({
      header: component, menu: component, footer: component, faq: component, privacy: component,
      carousels: z.object({ state, instances: z.array(instance) }),
    }).nullable(),
  })),
})

// Both CLI and stdio resolve the same private index independently of the launch directory.
export async function rankSource(projects: Project[], name: string) {
  const target = resolveProject(projects, name)
  const path = process.env.CATALOGUE_FINGERPRINTS || new URL('../discovery/component-fingerprints.json', import.meta.url)
  const text = await readFile(path, 'utf8').catch(() => {
    throw Error('Cannot read local fingerprint index. Generate it or set CATALOGUE_FINGERPRINTS.')
  })
  let parsed: unknown
  try { parsed = JSON.parse(text) }
  catch { throw Error('Invalid fingerprint index JSON. Regenerate the local index.') }
  const data = index.safeParse(parsed)
  if (!data.success || new Set(data.data.projects.map(p => p.fullName)).size !== data.data.projects.length) {
    throw Error('Invalid or incompatible fingerprint index. Expected unique v1 records.')
  }
  const revisions = new Map(projects.map(p => [p.fullName, p.lastIndexedRevision]))
  const current = data.data.projects.filter(p => p.state === 'present' && p.revision
    && revisions.get(p.fullName) === p.revision && p.implementation)
    .map(p => ({ ...p, revision: p.revision! }))
  const source = current.find(p => p.fullName === target.fullName)
  if (!source) throw Error('Missing or stale source fingerprints for ' + target.fullName + '. Refresh the local index.')
  const ranked = implementationRanking(current, source)
  if (!ranked.length) throw Error('No comparable current fingerprints. Include the source and compatible candidates in the index.')
  return { source: target.fullName, indexed: current.length, excluded: data.data.projects.length - current.length,
    catalogueSize: projects.length, ranked }
}
