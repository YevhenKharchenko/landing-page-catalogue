import { currentAnalysis } from './analysis.ts'
import { currentCarouselAnalysis } from './carousel.ts'
import type { Project } from './catalogue.ts'
import { currentContainerAnalysis, type ContainerView } from './container.ts'

type Track = NonNullable<ContainerView['staticTracks']>[number]
type Slide = Track['slides'][number]

// Allow subpixel rounding and small differences from vertically centered cards.
export function gridColumns(slides: Slide[]): number | null {
  if (slides.length < 2) return null
  const rows: Slide[][] = []
  const width = slides[0].width
  for (const slide of [...slides].sort((a, b) => a.y - b.y)) {
    if (Math.abs(slide.width - width) > width * .05) return null
    const row = rows.at(-1)
    if (!row || slide.y >= Math.max(...row.map(s => s.y + s.height)) - 1) {
      rows.push([slide])
    } else {
      const first = row[0]
      if (slide.y - first.y > 2 && Math.abs(slide.y + slide.height / 2 - first.y - first.height / 2) > 2) return null
      row.push(slide)
    }
  }
  for (const row of rows) row.sort((a, b) => a.x - b.x)
  const base = rows[0]
  if (base.length < 2) return null
  const pitch = base[1].x - base[0].x
  for (const row of rows) {
    // Permit an incomplete last row aligned left, centered or right.
    const extra = base.length - row.length
    if (extra < 0 || (extra && row !== rows.at(-1))) return null
    const offset = row[0].x - base[0].x
    if (![0, .5, 1].some(f => Math.abs(offset - f * extra * pitch) <= 2)) return null
    for (let j = 1; j < row.length; j++) {
      const step = row[j].x - row[j - 1].x
      if (step < row[j - 1].width - 1 || Math.abs(step - pitch) > 2) return null
    }
  }
  return base.length
}

export function correctDesktopGrids(p: Project) {
  const analysis = currentAnalysis(p)
  const geometry = currentContainerAnalysis(p)
  const carousel = currentCarouselAnalysis(p)
  if (!analysis?.sectionLayouts || !geometry || !carousel || p.analysisPending
    || p.containerAnalysisPending || p.carouselAnalysisPending) return

  for (const c of carousel.carousels) {
    const i = c.sectionIndex
    if (i === null || c.desktop?.state !== 'static' || c.mobile?.state !== 'interactive'
      || c.desktop.partialSlides !== 'none' || c.desktop.visibleSlides !== c.slideCount) continue
    const layout = analysis.sectionLayouts[i]
    if (layout?.layout !== 'carousel' || carousel.carousels.filter(other => other.sectionIndex === i).length !== 1) continue
    const desktop = geometry.desktop.sections[i]
    const mobile = geometry.mobile.sections.filter(s => s.sectionIndex === i)
    if (!desktop || desktop.sectionIndex !== i || desktop.kind !== analysis.sections[i]
      || mobile.length !== 1 || mobile[0].kind !== desktop.kind || mobile[0].id !== desktop.id) continue
    const tracks = geometry.desktop.staticTracks?.filter(t => t.id === c.id)
    if (tracks?.length !== 1 || tracks[0].sectionIndex !== i || tracks[0].slides.length !== c.slideCount) continue
    const columns = gridColumns(tracks[0].slides)
    if (columns !== null) analysis.sectionLayouts[i] = { ...layout, layout: 'card-grid', columns }
  }
}
