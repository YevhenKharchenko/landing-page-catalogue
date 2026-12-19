import * as z from 'zod/mini'
import type { Project } from './catalogue.ts'

export const carouselSourceVersion = 1
export const carouselVersion = 2
const text = z.string().check(z.minLength(1), z.regex(/\S/))
const count = z.int().check(z.nonnegative())
const positive = z.int().check(z.positive())
const flag = z.nullable(z.boolean())
const placement = z.nullable(z.enum(['above', 'below', 'overlay']))
const alignment = z.nullable(z.enum(['left', 'center', 'right', 'distributed']))

// Only explicitly declared options. Omission means inherited/unspecified, null means unresolved.
const options = z.strictObject({
  slidesPerView: z.optional(z.nullable(z.union([z.literal('auto'), z.number().check(z.positive())]))),
  slidesPerGroup: z.optional(z.nullable(positive)),
  spaceBetween: z.optional(z.nullable(z.union([z.number(), text]))),
  initialSlide: z.optional(z.nullable(count)),
  speed: z.optional(z.nullable(count)),
  direction: z.optional(z.nullable(z.enum(['horizontal', 'vertical']))),
  centeredSlides: z.optional(flag),
  loop: z.optional(flag),
  allowTouchMove: z.optional(flag),
  simulateTouch: z.optional(flag),
  grabCursor: z.optional(flag),
  watchOverflow: z.optional(flag),
  autoplay: z.optional(z.nullable(z.union([z.boolean(), z.strictObject({
    delay: z.optional(z.nullable(count)), disableOnInteraction: z.optional(flag),
  })]))),
  navigation: z.optional(z.nullable(z.union([z.boolean(), z.strictObject({
    prevEl: z.optional(z.nullable(text)), nextEl: z.optional(z.nullable(text)),
  })]))),
  pagination: z.optional(z.nullable(z.union([z.boolean(), z.strictObject({
    el: z.optional(z.nullable(text)), type: z.optional(z.nullable(text)), clickable: z.optional(flag),
  })]))),
})
export type SwiperOptions = z.infer<typeof options>
export const swiperFields = options.shape

const view = z.nullable(z.strictObject({
  state: z.nullable(z.enum(['interactive', 'static', 'hidden'])),
  visibleSlides: z.nullable(count),
  partialSlides: z.nullable(z.enum(['none', 'left', 'right', 'both'])),
  centered: flag,
  arrows: z.nullable(z.strictObject({
    functional: z.optional(flag),
    present: flag, position: z.nullable(z.enum(['above', 'middle', 'below'])),
    arrangement: z.nullable(z.enum(['opposite-sides', 'grouped-left', 'grouped-center', 'grouped-right'])),
    surroundPagination: flag,
  })),
  pagination: z.nullable(z.strictObject({
    type: z.nullable(z.enum(['none', 'dots', 'bars', 'numeric', 'thumbnails', 'custom'])),
    position: placement, alignment, indicatorCount: z.nullable(count),
    activeStyle: z.nullable(z.array(z.enum(['color', 'scale', 'size', 'fill', 'opacity', 'custom']))),
    clickable: flag, represents: z.nullable(z.enum(['slide', 'group', 'progress'])), windowed: flag,
  })),
  loop: flag, autoplay: flag, swipe: flag, drag: flag,
}))

const instance = z.strictObject({
  id: text, selector: text, sectionIndex: z.nullable(count),
  library: z.literal('swiper'), role: z.nullable(text),
  content: z.nullable(z.enum(['images', 'text', 'mixed'])), slideCount: z.nullable(count),
  declared: z.strictObject({
    base: options,
    breakpoints: z.record(z.string().check(z.regex(/^@?\d+(?:\.\d+)?$/)), options),
    breakpointsBase: z.nullable(z.enum(['window', 'container'])),
  }),
  candidates: z.strictObject({
    arrows: z.array(text), pagination: z.array(text),
    indicatorCount: z.nullable(count), surroundsInMarkup: flag,
  }),
  mobile: view, desktop: view,
})
export type Carousel = z.infer<typeof instance>

const schema = z.strictObject({
  version: positive, revision: text,
  url: z.httpUrl().check(z.refine(value => {
    const url = URL.parse(value)
    return !!url && !url.username && !url.password
  })),
  status: z.enum(['complete', 'partial', 'failed']),
  carousels: z.array(instance), issues: z.array(text),
}).check(z.refine(a => new Set(a.carousels.map(c => c.id)).size === a.carousels.length
  && (a.status === 'complete' ? !a.issues.length : !!a.issues.length)
  && (a.status !== 'failed' || !a.carousels.length)
  && (a.version !== carouselVersion || a.carousels.every(c => c.desktop && c.mobile))))

export type CarouselAnalysis = z.infer<typeof schema>

export function isCarouselAnalysis(value: unknown): value is CarouselAnalysis {
  return schema.safeParse(value).success
}

export function currentCarouselAnalysis(p: Project, version = carouselVersion) {
  const a = p.carouselAnalysis
  return a && a.version === version && a.revision === p.lastIndexedRevision
    && a.url === p.deployedUrl && a.status !== 'failed' ? a : undefined
}

export function needsCarouselAnalysis(p: Project) {
  return p.carouselAnalysisPending === true || !currentCarouselAnalysis(p)
}

// A partial scan can establish presence but cannot establish absence.
export function carouselPresence(p: Project) {
  const a = currentCarouselAnalysis(p)
  if (!a || p.carouselAnalysisPending) return null
  return a.carousels.length ? true : a.status === 'complete' ? false : null
}
