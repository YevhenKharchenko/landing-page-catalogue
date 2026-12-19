import type { Project } from './catalogue.ts'
import { currentCarouselAnalysis, type Carousel } from './carousel.ts'
import type { CarouselRequirement } from './search-input.ts'

export interface CarouselFilters {
  carouselCount?: number
  carousels?: CarouselRequirement[]
}

export function carouselData(p: Project) {
  return p.carouselAnalysisPending ? undefined : currentCarouselAnalysis(p)
}

export function attributes(v: Carousel['mobile']) {
  const a = v?.arrows
  const g = v?.pagination
  return {
    state: v?.state, visibleSlides: v?.visibleSlides, partialSlides: v?.partialSlides,
    centered: v?.centered, arrows: a?.present, pagination: g?.type,
    arrowPosition: a?.position, arrangement: a?.arrangement, surroundPagination: a?.surroundPagination,
    functional: a?.functional, position: g?.position, alignment: g?.alignment,
    indicatorCount: g?.indicatorCount, activeStyle: g?.activeStyle, clickable: g?.clickable,
    represents: g?.represents, windowed: g?.windowed,
    loop: v?.loop, autoplay: v?.autoplay, swipe: v?.swipe, drag: v?.drag,
  }
}

function compare(c: Carousel, q: CarouselRequirement) {
  let unknown = false
  for (const k of ['role', 'content'] as const) {
    if (q[k] == null) continue
    if (c[k] == null) unknown = true
    else if (c[k] !== q[k]) return false
  }
  for (const width of ['desktop', 'mobile'] as const) {
    if (!q[width]) continue
    const values = attributes(c[width])
    for (const [key, expected] of Object.entries(q[width])) {
      const actual = values[key as keyof typeof values]
      if (actual == null) unknown = true
      else if (Array.isArray(actual) ? !actual.some(s => s === expected) : actual !== expected) return false
    }
  }
  return unknown ? null : true
}

// Reassign broad requests before rejecting a narrower one. Confirmed matches
// have priority over tentative assignments for design coverage.
export function carouselEvidence(p: Project, { carouselCount, carousels = [] }: CarouselFilters) {
  const data = carouselData(p)
  const rows = data?.carousels ?? []
  const complete = data?.status === 'complete'
  const result: { field: string, expected: number | boolean, actual: number | boolean | null }[] = []
  if (carouselCount != null) result.push({
    field: 'carouselCount', expected: carouselCount,
    actual: complete || rows.length > carouselCount ? rows.length : null,
  })
  const matrix = carousels.map(q => rows.map(c => compare(c, q)))
  const owners = new Map<number, number>()
  const confirmed = new Set<number>()
  function assign(i: number, seen: Set<number>, tentative: boolean): boolean {
    for (const [j, match] of matrix[i].entries()) {
      if (seen.has(j) || match === false || (!match && (!tentative || confirmed.has(i)))) continue
      seen.add(j)
      const previous = owners.get(j)
      if (previous === undefined || assign(previous, seen, tentative)) {
        owners.set(j, i)
        return true
      }
    }
    return false
  }
  for (const i of matrix.keys()) if (assign(i, new Set(), false)) confirmed.add(i)
  for (const [i, request] of carousels.entries()) {
    const actual = confirmed.has(i) ? true : !complete || assign(i, new Set(), true) ? null : false
    result.push({ field: 'carousels[' + i + '] ' + JSON.stringify(request), expected: true, actual })
  }
  return result
}

export function describeCarousels(p: Project) {
  const data = carouselData(p)
  if (!data) return ['Unknown']
  return [data.carousels.length + (data.status === 'partial' ? ' detected (partial)' : ' detected'),
    ...data.carousels.map((c, i) => {
      const views = (['desktop', 'mobile'] as const).map(width => width + ' · ' +
        Object.entries(attributes(c[width])).filter(([, v]) => v != null)
          .map(([key, v]) => key.replace(/[A-Z]/g, s => ' ' + s.toLowerCase()) + ' ' + (typeof v === 'boolean' ? v ? 'yes' : 'no' : v)).join(', '))
      const title = [String(i + 1), c.role ?? c.selector, c.content, c.slideCount == null ? null : c.slideCount + ' slides']
        .filter(Boolean).join(' · ')
      return [title, ...views].join('\n')
    })]
}
