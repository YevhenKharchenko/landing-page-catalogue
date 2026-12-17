import { readFile } from 'node:fs/promises'
import { isCatalogue, isConfig } from '../core/catalogue.ts'
import { override } from '../core/classification.ts'
import { configPath, save } from './files.ts'

// A config-only push can reach Pages before the scheduled sync.
const path = 'dist/data/catalogue.json'
const config = JSON.parse(await readFile(configPath, 'utf8'))
const data = JSON.parse(await readFile(path, 'utf8'))
if (!isConfig(config) || !isCatalogue(data)) throw new Error('Invalid config or built catalogue')
const projects = data.projects.filter(p => override(config, p.fullName) !== 'rejected')
if (projects.length !== data.projects.length) await save(path, { ...data, projects })
