import { backdropStatus, currentAnalysis, describe, detected, layouts, placements, sectionKinds, sections } from './analysis.ts'
import { legalFacts, type Project } from './catalogue.ts'
import { currentHeaderAnalysis } from './header.ts'
import { describeCarousels } from './carousel-filter.ts'
import { currentFooterAnalysis, describeFooter } from './footer.ts'

export function resolveProject(projects: Project[], name: string) {
  const matches = projects.filter(p => [p.fullName, p.fullName.split('/')[1]]
    .some(id => id.toLowerCase() === name.toLowerCase()))
  if (matches.length !== 1) throw new Error('Unknown or ambiguous project: ' + name)
  return matches[0]
}

function words(text: string): string[] {
  return text.toLowerCase().match(/[a-z0-9]+/g) ?? []
}

export function searchMetadata(projects: Project[], query: string) {
  const counts = ['', 'one', 'two', 'three', 'four', 'five', 'six']
  const terms = words(query.toLowerCase().replace(/\bgrids\b/g, 'grid')
    .replace(/\b(one|two|three|four|five|six|\d+)[ -]+columns?\b/g,
      (_, n) => (counts.includes(n) ? counts.indexOf(n) : n) + ' columns'))
  if (!terms.length) throw new Error('Enter search terms')
  // A split in a later content block must not satisfy "split hero".
  const phrase = ' ' + terms.join(' ') + ' '
  const has = (value: string) => phrase.includes(' ' + words(value).join(' ') + ' ')
  const hero = layouts.find(l => l !== 'unknown' && (has(l + ' hero') || has('hero ' + l)))
  const columns = phrase.match(/ (\d+) columns /)?.[1]
  const layout = sectionKinds.find(k => k !== 'unknown' && k !== 'accordion' && k !== 'carousel' && has(k))
    ?? (has('grid') ? 'card-grid' : undefined)
  const placement = placements.find(p => has(p) && !(p === 'full-width' && (hero === p || layout === 'full-width-image')))
  const purpose = sections.find(s => s !== 'unknown' && has(s) && !(s === 'hero' && hero))
  const block = layout ?? ((columns || placement) && sectionKinds.find(k =>
    (k === 'accordion' || k === 'carousel') && has(k)))
  return projects.filter(p => {
    const a = currentAnalysis(p)
    if (hero && a?.heroLayout !== hero) return false
    if ((layout || placement || columns) && !a?.sectionLayouts?.some((row, i) =>
      (!block || row.layout === block) && (!placement || row.imagePlacement === placement)
      && (!columns || row.columns === Number(columns)) && (!purpose || a.sections[i] === purpose))) return false
    const fields = [p.fullName, p.legalFormat]
    if (a) {
      if (a.mobileMenu) fields.push('mobile menu', a.mobileMenu.type)
      fields.push(...a.sections, a.heroLayout, ...detected(a), ...a.technologies)
      for (const row of a.sectionLayouts ?? []) {
        fields.push(row.layout)
        if (row.imagePlacement) fields.push(row.imagePlacement)
        if (row.columns) fields.push(row.columns + ' columns')
      }
      if (a.components.cta) fields.push('buttons')
      if (a.structure?.partials) fields.push('partials')
    }
    const tokens = new Set(words(fields.join(' ')))
    return terms.every(term => tokens.has(term))
  })
}

export function summary(p: Project) {
  const headers = currentHeaderAnalysis(p)
  const footers = currentFooterAnalysis(p)
  const a = currentAnalysis(p)
  const legal = legalFacts(p)
  return {
    Project: p.fullName,
    Carousels: describeCarousels(p).join(' / '),
    Footers: footers ? 'desktop ' + describeFooter(footers.desktop) + ' / mobile ' + describeFooter(footers.mobile) : 'Unknown',
    Headers: headers ? (['desktop', 'mobile'] as const).map(width => {
      const h = headers[width]
      return [width, h.composition, 'logo ' + h.logoPosition, h.navigation, h.navigationAlignment,
        'CTA ' + h.ctaPosition, h.background, 'blur ' + (h.backdropBlur ?? 'unknown'),
        'floating ' + (h.floating ?? 'unknown'), 'changes ' + (h.backgroundChanged ?? 'unknown')].filter(Boolean).join(', ')
    }).join(' / ') : 'Unknown',
    Layout: a ? describe(a) : 'Unknown',
    Menu: a?.mobileMenu ? [a.mobileMenu.type, a.mobileMenu.direction && 'from ' + a.mobileMenu.direction,
      'backdrop ' + backdropStatus(a.mobileMenu),
      a.mobileMenu.headerVisible == null ? null : a.mobileMenu.headerVisible ? 'header visible' : 'header hidden'].filter(Boolean).join(', ') : 'Unknown',
    Visual: a?.heroVisualLayout ?? 'unknown',
    CTAs: a?.ctaCount?.toString() ?? 'Unknown',
    Blocks: a?.sectionLayouts?.map(row => [row.layout, row.imagePlacement,
      row.columns && row.columns + ' col'].filter(Boolean).join(' ')).join(' → ') ?? 'Unknown',
    Sections: a?.sections.join(' → ') || 'Unknown',
    Stack: a?.technologies.join(', ') || 'Unknown',
    Structure: a?.structure ? a.structure.entries.join(', ') + ' / ' + a.structure.partials + ' partials' : 'Unknown',
    Legal: p.legalFormat ?? 'Unknown',
    Privacy: [legal.privacyFormat ?? 'Unknown', legal.privacyNavigation ?? 'unknown', legal.privacyUrl].filter(Boolean).join(' · '),
    Terms: [legal.termsFormat ?? 'Unknown', legal.termsUrl].filter(Boolean).join(' · '),
    Website: p.deployedUrl ?? 'Unknown',
    GitHub: p.repositoryUrl,
  }
}
