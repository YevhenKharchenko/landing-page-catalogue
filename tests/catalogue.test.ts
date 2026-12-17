import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { isCatalogue, isConfig, searchProjects, type Project } from '../core/catalogue.ts'

const project: Project = {
  fullName: 'fixture/Alpha',
  repositoryUrl: 'https://github.com/fixture/Alpha',
  deployedUrl: null,
  createdAt: null,
  lastIndexedRevision: null,
  indexingStatus: 'unknown',
}

test('the checked-in JSON files conform to their schemas', () => {
  assert.ok(isConfig(JSON.parse(readFileSync('catalogue.config.json', 'utf8'))))
  assert.ok(isCatalogue(JSON.parse(readFileSync('public/data/catalogue.json', 'utf8'))))
})

test('version 1 accepts unavailable facts and rejects invalid or duplicate records', () => {
  const data = { schemaVersion: 1, projects: [project] }
  assert.ok(isCatalogue(data))
  assert.ok(!isCatalogue({ ...data, schemaVersion: 2 }))
  assert.ok(!isCatalogue({ ...data, projects: [project, project] }))
  for (const fields of [
    { fullName: 'Alpha' }, { repositoryUrl: 'https://example.org' },
    { deployedUrl: 'javascript:void(0)' }, { createdAt: 'yesterday' },
    { indexingStatus: 'done' }, { lastIndexedRevision: undefined },
  ]) {
    assert.ok(!isCatalogue({ ...data, projects: [{ ...project, ...fields }] }))
  }
})

test('config requires full names and disallows conflicting overrides', () => {
  const config = { schemaVersion: 1, sourceAccount: 'fixture', include: [project.fullName], exclude: [] }
  assert.ok(isConfig(config))
  assert.ok(!isConfig({ ...config, exclude: ['fixture/alpha'] }))
  assert.ok(!isConfig({ ...config, include: ['Alpha'] }))
  assert.ok(!isConfig({ ...config, sourceAccount: '' }))
})

test('search trims and ignores case, matching owner or repository', () => {
  const projects = [project, { ...project, fullName: 'other/beta', repositoryUrl: 'https://github.com/other/beta' }]
  assert.deepEqual(searchProjects(projects, ' ALp '), [project])
  assert.deepEqual(searchProjects(projects, 'fixture/'), [project])
  assert.deepEqual(searchProjects(projects, ' '), projects)
  assert.deepEqual(searchProjects(projects, 'missing'), [])
})
