import { z } from 'zod'
import { headerChoices as choicesByKey } from './header.ts'
import { components, placements, sectionKinds, sections } from './analysis.ts'
import type { StructuralFilters } from './browse.ts'
import { legalFormats, privacyFormats, privacyNavigations } from './catalogue.ts'

export const headerCriteria = z.strictObject({
  composition: z.enum(choicesByKey.composition).optional(),
  logoPosition: z.enum(choicesByKey.logoPosition).optional(),
  navigation: z.enum(choicesByKey.navigation).optional(),
  navigationAlignment: z.enum(choicesByKey.navigationAlignment).optional(),
  cta: z.boolean().optional(),
  background: z.enum(choicesByKey.background).optional(),
  backdropBlur: z.boolean().optional(),
  floating: z.boolean().optional(),
  backgroundChanged: z.boolean().optional(),
})
export const headerFields = { desktopHeader: headerCriteria.optional(), mobileHeader: headerCriteria.optional() }

export const legalFields = {
  legalFormat: z.enum(legalFormats).optional(),
  privacyFormat: z.enum(privacyFormats).optional(),
  privacyNavigation: z.enum(privacyNavigations).optional(),
}

function choices<T extends z.ZodType>(item: T) {
  return z.array(item).min(1).refine(values => new Set(values).size === values.length,
    'Choose each value only once')
}

const section = z.strictObject({
  layouts: choices(z.enum(sectionKinds)).optional(),
  gridColumns: choices(z.int().positive()).optional(),
  imagePlacements: choices(z.enum(placements)).optional(),
  purposes: choices(z.enum(sections).exclude(['footer'])).optional(),
}).refine(row => Object.values(row).some(Boolean), 'Specify at least one section attribute')
  .refine(row => !row.gridColumns || !row.layouts || row.layouts.includes('card-grid'),
    'gridColumns requires card-grid in layouts or omit layouts')

export const structuralFields = {
  sectionConstraints: z.array(section).min(1).optional()
    .describe('Each object requires a distinct non-footer section. Match all attributes, any value per attribute.'),
  minSectionCount: z.int().nonnegative().optional().describe('Inclusive project minimum, excluding footer'),
  maxSectionCount: z.int().nonnegative().optional().describe('Inclusive project maximum, excluding footer'),
}

export const requiredComponents = choices(z.enum(components)).optional()
  .describe('Require all listed components in addition to component')

export function checkSectionRange({ minSectionCount, maxSectionCount }: StructuralFilters) {
  if (minSectionCount !== undefined && maxSectionCount !== undefined && minSectionCount > maxSectionCount) {
    throw new Error('minSectionCount must be less than or equal to maxSectionCount')
  }
}
