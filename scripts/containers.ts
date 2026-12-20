import type { Page } from 'playwright'
import { correctDesktopGrids } from '../core/responsive-grid.ts'
import { currentAnalysis, type Analysis } from '../core/analysis.ts'
import { currentCarouselAnalysis } from '../core/carousel.ts'
import type { Catalogue, Project } from '../core/catalogue.ts'
import { containerVersion, isContainerView, needsContainerAnalysis,
  type ContainerView, type Layer, type Region } from '../core/container.ts'
import { resolveProject } from '../core/search.ts'
import { mobileOptions } from './capture.ts'
import { saveCatalogue, settings } from './files.ts'
import { measureLandingViews } from './landing-views.ts'
import { detectSections } from './measure.ts'

function inspect({ all, visible, blocks, sections, footer }: ReturnType<typeof detectSections>): ContainerView {
  const width = document.documentElement.clientWidth
  const round = (n: number) => Math.round(n * 100) / 100
  function layer(el: Element): Layer {
    const rect = el.getBoundingClientRect()
    const css = getComputedStyle(el)
    const padding = { top: parseFloat(css.paddingTop), right: parseFloat(css.paddingRight),
      bottom: parseFloat(css.paddingBottom), left: parseFloat(css.paddingLeft) }
    const left = rect.left + parseFloat(css.borderLeftWidth) + padding.left
    const right = width - rect.right + parseFloat(css.borderRightWidth) + padding.right
    const size = width - left - right
    const fullWidth = Math.abs(rect.left) <= .5 && Math.abs(rect.right - width) <= .5
    let reliable = true
    for (let node: Element | null = el; node; node = node.parentElement) {
      const s = getComputedStyle(node)
      if (s.transform !== 'none' || s.scale !== 'none' || s.rotate !== 'none' || Number(s.zoom) !== 1) reliable = false
    }
    return {
      element: el.localName + (el.id ? '#' + el.id : '') + [...el.classList].map(c => '.' + c).join(''),
      borderWidth: round(rect.width), fullWidth,
      background: css.backgroundImage !== 'none' || css.backgroundColor !== 'rgba(0, 0, 0, 0)',
      computedPadding: reliable ? padding : null,
      content: reliable && left >= 0 && right >= 0 && size > 0 ? {
        width: round(size), left: round(left), right: round(right),
        alignment: left <= .5 && right <= .5 ? 'full-width'
          : Math.abs(left - right) <= 1 ? 'center' : left < right ? 'left' : 'right',
      } : null,
    }
  }

  function region(root: Element, kind: Region['kind']): Region {
    // Prefer explicit structural containers. Preserve parallel title/body
    // paths and descend through nested containers, never through slide tracks.
    const candidates = all('.container,[data-container],[class$="-container"],[class*="-container "]', root)
      .filter(el => visible(el) && !el.closest('.swiper,.swiper-wrapper,article,li,nav')
        && !/swiper|slider|carousel|text-container/.test(el.className)
        && !['absolute', 'fixed'].includes(getComputedStyle(el).position))
    const containers = candidates.filter(el => !candidates.some(other => el !== other && other.contains(el)))
    if (!containers.length) containers.push(root)
    const paths = containers.map(el => {
      // A wrapper may supply the actual inset inside a zero-padding
      // container. Stop at branching content, including title + body.
      while (true) {
        const flow = [...el.children].filter(child => visible(child)
          && !['absolute', 'fixed'].includes(getComputedStyle(child).position))
        // A spanning picture alongside a dedicated content wrapper is
        // separate media. Keep the outer box in the path.
        const children = flow.some(child => child.matches('[class$="-content-wrapper"]'))
          ? flow.filter(child => !child.matches('picture') ||
            Math.abs(child.getBoundingClientRect().width - el.getBoundingClientRect().width) > 1)
          : flow
        if (children.length !== 1 || !children[0].matches('div,main,[role=group]')
          || /swiper|carousel|slider/.test(children[0].className) || [...el.childNodes].some(n =>
            n.nodeType === Node.TEXT_NODE && n.textContent?.trim())) break
        el = children[0]
      }
      const path = [layer(el)]
      while (el !== root) {
        el = el.parentElement!
        path.unshift(layer(el))
      }
      return path
    })
    const first = paths[0].at(-1)!.content
    const agreed = (root.textContent?.trim() || root.querySelector('img,svg,video,button,input,canvas')) && paths.every(path => {
      const c = path.at(-1)!.content
      return c && first && c.left === first.left && c.right === first.right
    })
    return { kind, id: root.id || null, sectionIndex: null, height: round(root.getBoundingClientRect().height),
      content: agreed ? first : null, paths }
  }

  const headers = all('header,[role=banner]').filter(el => visible(el) && !el.closest('section,article,dialog'))
  return {
    viewport: { width, height: innerHeight },
    header: headers.length === 1 ? region(headers[0], 'header') : null,
    sections: blocks.filter(el => el !== footer).map((el, i) => region(el, sections[i])),
    footer: footer ? region(footer, 'footer') : null,
  }
}

export async function measureContainers(page: Page) {
  const detected = await page.evaluateHandle(detectSections)
  try {
    return await detected.evaluate(inspect)
  } finally {
    await detected.dispose()
  }
}

export function linkSections(desktop: ContainerView, mobile: ContainerView, indexed?: Analysis['sections']) {
  const ordered = (view: ContainerView) => view.footer ? [...view.sections, view.footer] : view.sections
  const source = ordered(desktop)
  const targets = ordered(mobile)
  if (!indexed || indexed.length !== source.length || source.some((s, i) => s.kind !== indexed[i])) return
  source.forEach((s, i) => {
    s.sectionIndex = i
    const same = (r: Region) => s.id ? r.id === s.id : !r.id && r.kind === s.kind && s.kind !== 'unknown'
    const matches = targets.filter(same)
    if (matches.length === 1 && matches[0].kind === s.kind && source.filter(same).length === 1) {
      matches[0].sectionIndex = i
    }
  })
}

// Preserve raw slide boxes in track coordinates. The existing carousel
// analysis determines eligibility, without changing state or moving slides.
export function staticSlideBoxes(tracks: { id: string, selector: string, sectionIndex: number | null }[]) {
  return tracks.flatMap(({ id, selector, sectionIndex }) => {
    const root = document.querySelector(id)
    const track = root?.querySelector(':scope > .swiper-wrapper')
    if (!root?.matches(selector) || !track) return []
    const origin = track.getBoundingClientRect()
    const slides = [...track.querySelectorAll(':scope > .swiper-slide')].flatMap(el => {
      const r = el.getBoundingClientRect()
      if (!r.width || !r.height || !el.checkVisibility({ checkVisibilityCSS: true, checkOpacity: true })) return []
      return [{ x: r.x - origin.x, y: r.y - origin.y, width: r.width, height: r.height }]
    })
    return slides.length ? [{ id, sectionIndex, slides }] : []
  })
}

async function measureProject(page: Page, p: Project) {
  const view = await measureContainers(page)
  if (!view.header && !view.sections.length && !view.footer) throw Error('No landing regions detected')
  const key = page.viewportSize()?.width === mobileOptions.viewport.width ? 'mobile' : 'desktop'
  const analysis = !p.carouselAnalysisPending && currentCarouselAnalysis(p)
  if (analysis) {
    const tracks = analysis.carousels.filter(c => c[key]?.state === 'static')
      .map(({ id, selector, sectionIndex }) => ({ id, selector, sectionIndex }))
    view.staticTracks = tracks.length ? await page.evaluate(staticSlideBoxes, tracks) : []
  }
  return view
}

export async function analyseContainers(catalogue: Catalogue, selected: Project[], force = false, dryRun = false) {
  const jobs = selected.filter(p => p.indexingStatus === 'indexed' && (force || needsContainerAnalysis(p)))
  console.log('Container projects queued:', jobs.length)
  if (!jobs.length || dryRun) return 0
  const failures = await measureLandingViews(jobs, measureProject, (p, pair) => {
    if (!p.analysisPending) linkSections(pair.desktop, pair.mobile, currentAnalysis(p)?.sections)
    if (!isContainerView(pair.desktop) || !isContainerView(pair.mobile)) throw Error('Invalid container geometry')
    p.containerAnalysis = { version: containerVersion, ...pair }
    delete p.containerAnalysisPending
    correctDesktopGrids(p)
  }, p => { p.containerAnalysisPending = true }, 'prepare')
  await saveCatalogue(catalogue)
  return failures
}

async function main() {
  const args = process.argv.slice(2)
  const names = args.filter(n => !n.startsWith('--'))
  const all = args.includes('--all')
  const force = args.includes('--force')
  if (args.some(n => n.startsWith('--') && !['--all', '--force', '--dry-run'].includes(n))
    || (all ? names.length || force : !names.length || names.length > 20)) {
    throw Error('Specify 1-20 project names [--force] or --all, optionally with --dry-run')
  }
  const { catalogue } = await settings()
  const selected = all ? catalogue.projects : [...new Set(names.map(n => resolveProject(catalogue.projects, n)))]
  const start = performance.now()
  const failures = await analyseContainers(catalogue, selected, force, args.includes('--dry-run'))
  console.log('Container failures:', failures, 'elapsed seconds:', ((performance.now() - start) / 1000).toFixed(1))
  if (failures) process.exitCode = 2
}

if (import.meta.main) main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
