/** Pure helpers for the goo filter chain. The SVG primitives themselves are
 *  rendered declaratively by `Liquid.vue` (so the Vue compiler keeps them in
 *  the SVG namespace), but the ordering/chain rules live here, ported
 *  verbatim from the React filter implementation. */
import type { ShadowLayer } from './shadow'

/** Alpha-binarize matrix used before spread dilation: the goo alpha has a soft
 *  fringe past the opaque edge — dilating it directly pushes a spread ring a
 *  pixel out and the fringe reads as a second hairline. */
export const BINARIZE = '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 60 -29.5'

/** Intercept that tracks the slope so the alpha threshold stays near the same
 *  crossing as the classic 18/-7 goo pairing. */
export function gooIntercept(contrast: number): number {
  return Math.round((0.5 - contrast * (5 / 12)) * 100) / 100
}

/** Inset pass: `bin` (erode by spread) -> (offset) -> (blur) -> band. */
export function insetOffsetIn(i: number, s: ShadowLayer): string {
  return s.spread !== 0 ? `s${i}-er` : 'bin'
}

export function insetBlurIn(i: number, s: ShadowLayer): string {
  if (s.x !== 0 || s.y !== 0) return `s${i}-o`
  if (s.spread !== 0) return `s${i}-er`
  return 'bin'
}

export function insetBandIn(i: number, s: ShadowLayer): string {
  if (s.blur > 0) return `s${i}-b`
  if (s.x !== 0 || s.y !== 0) return `s${i}-o`
  if (s.spread !== 0) return `s${i}-er`
  return 'bin'
}

/** Outer pass: `shape` (or binarized `bin`) -> spread -> blur -> offset. */
export function outerBlurIn(i: number, s: ShadowLayer): string {
  return s.spread !== 0 ? `s${i}-sp` : 'shape'
}

export function outerOffsetIn(i: number, s: ShadowLayer): string {
  if (s.blur > 0) return `s${i}-b`
  if (s.spread !== 0) return `s${i}-sp`
  return 'shape'
}

export function outerFinalIn(i: number, s: ShadowLayer): string {
  if (s.x !== 0 || s.y !== 0) return `s${i}-o`
  if (s.blur > 0) return `s${i}-b`
  if (s.spread !== 0) return `s${i}-sp`
  return 'shape'
}
