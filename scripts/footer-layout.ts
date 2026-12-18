import type { FooterView } from '../core/footer.ts'

export type Box = Pick<DOMRect, 'top' | 'bottom' | 'left' | 'right'>
export interface FooterGroups {
  logo: Box[]
  legal: Box[]
  navigation: Box[]
  contact: Box[]
  social: Box[]
  actions: Box[]
  copyright: Box[]
}

function bounds(items: Box[]) {
  return {
    left: Math.min(...items.map(b => b.left)), right: Math.max(...items.map(b => b.right)),
    top: Math.min(...items.map(b => b.top)), bottom: Math.max(...items.map(b => b.bottom)),
  }
}

// Ignore slight font overhang between consecutive lines.
function sameRow(a: Box, b: Box) {
  return Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > .25 * Math.min(a.bottom - a.top, b.bottom - b.top)
}

function direction(items: Box[]): FooterView['navigation'] {
  if (!items.length) return 'none'
  if (items.length === 1) return null
  if (items.every(a => items.every(b => sameRow(a, b)))) return 'horizontal'
  return items.some(a => items.some(b => a !== b && sameRow(a, b))) ? 'wrapped' : 'vertical'
}

export function footerLayout(g: FooterGroups, width: number, spread = false) {
  function position(b: Box) {
    const center = (b.left + b.right) / 2 / width
    return center < .4 ? 'left' : center > .6 ? 'right' : 'center'
  }
  const legalLayout = direction(g.legal)
  const navigation = direction(g.navigation)
  const ordered = [...g.legal].sort((a, b) => a.left - b.left)
  const minSpan = spread && ordered.length >= 3 ? .75 : .8
  const distributed = legalLayout === 'horizontal' && bounds(ordered).right - bounds(ordered).left >= width * minSpan
    && ordered.slice(1).every((b, i) => b.left - ordered[i].right >= width * .1)
  const groups = [g.logo, g.legal, g.navigation, g.contact, g.social, g.actions].filter(items => items.length)
  const others = groups.map(bounds)
  const copy = g.copyright.length === 1 ? g.copyright[0] : undefined
  const copyrightPlacement: FooterView['copyrightPlacement'] = !g.copyright.length ? 'none'
    : !copy || !others.length ? null : others.some(b => sameRow(copy, b)) ? 'inline'
    : others.every(b => b.top > copy.top) ? 'top' : others.every(b => b.top < copy.top) ? 'bottom' : 'middle'

  // Two simultaneous vertical groups outrank any additional top or bottom band.
  // A logo over contact details can form a column, but they stay separate for row detection.
  const columns = [...groups]
  if (g.logo.some(logo => g.contact.some(contact => logo.bottom <= contact.top
    && logo.left < contact.right && contact.left < logo.right))) columns.push([...g.logo, ...g.contact])
  const vertical = columns.filter(items => direction(items) === 'vertical').map(bounds)
  const parallel = vertical.some(a => vertical.some(b => a.right <= b.left && sameRow(a, b)))
  const bands = copy ? [...others, copy] : others
  // A change of alignment alone does not turn a vertical sequence into a grid.
  // A separate spread-out legal row or offset legal/copyright pair does form two bands.
  const offsetPair = groups.length === 1 && legalLayout === 'horizontal' && copy
    && position(copy) !== position(others[0])
  let composition: FooterView['composition'] = null
  if (parallel) composition = 'multi-column'
  else if (bands.length > 1) {
    if (bands.every(a => bands.every(b => sameRow(a, b)))) composition = 'single-row'
    else if (distributed || offsetPair || bands.some(a => bands.some(b => a !== b && sameRow(a, b)))) {
      composition = 'multi-row'
    } else composition = 'stacked'
  } else if (groups[0]?.length > 1) {
    composition = direction(groups[0]) === 'horizontal' ? 'single-row' : 'stacked'
  }

  return {
    composition, navigation, legalLayout, legalLinkCount: g.legal.length,
    legalAlignment: !g.legal.length ? null : distributed ? 'distributed' : position(bounds(g.legal)),
    logoPosition: g.logo.length > 1 ? null : g.logo.length ? position(g.logo[0]) : 'none',
    copyrightPlacement, copyrightAlignment: copy ? position(copy) : null,
  } satisfies Partial<FooterView>
}
