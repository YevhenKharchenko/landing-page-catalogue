import { readFile, rename, writeFile } from 'node:fs/promises'
import { isCatalogue, isConfig, type Catalogue } from '../core/catalogue.ts'
import type { discover } from './discovery.ts'

export const configPath = 'catalogue.config.json'
export const cataloguePath = 'public/data/catalogue.json'

export async function settings() {
  const config: unknown = JSON.parse(await readFile(configPath, 'utf8'))
  const catalogue: unknown = JSON.parse(await readFile(cataloguePath, 'utf8'))
  if (!isConfig(config) || !config.sourceAccount || !isCatalogue(catalogue)) {
    throw new Error('Invalid config, source account or catalogue.')
  }
  return { config, catalogue, account: config.sourceAccount }
}

export async function inputs() {
  const { config, catalogue } = await settings()
  const data: Awaited<ReturnType<typeof discover>> =
    JSON.parse(await readFile('discovery/repositories.json', 'utf8'))
  if (data.schemaVersion !== 1 || data.sourceAccount !== config.sourceAccount || !data.listingComplete ||
    data.repositories.length !== data.summary.totalRepositories || data.failures.length ||
    data.repositories.some(repo => repo.fullName.split('/')[0].toLowerCase() !== data.sourceAccount.toLowerCase())) {
    throw new Error('Run discovery for the configured account first.')
  }
  return { config, catalogue, repos: data.repositories }
}

export async function readOptional(path: string) {
  return readFile(path).catch(error => {
    if (error.code !== 'ENOENT') throw error
    return undefined
  })
}

export async function replaceChanged(path: string, bytes: Buffer | string) {
  const previous = await readOptional(path)
  if (typeof bytes === 'string' ? previous?.toString().replaceAll('\r\n', '\n') === bytes : previous?.equals(bytes)) return
  const temp = path + '.' + process.pid + '.tmp'
  await writeFile(temp, bytes)
  await rename(temp, path)
}

export async function save(path: string, data: unknown) {
  await replaceChanged(path, JSON.stringify(data, null, 2) + '\n')
}

export async function saveCatalogue(catalogue: Catalogue) {
  if (!isCatalogue(catalogue)) throw new Error('Refusing to write invalid catalogue.')
  catalogue.projects.sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? '')
    || a.fullName.localeCompare(b.fullName))
  await save(cataloguePath, catalogue)
}
