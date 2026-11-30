import type { MetalBadgeCore, TextInnerShadow } from './types';

/**
 * Figma inner shadow on metal text (1471:40930): white 90 %, offset 0/1,
 * blur 0.5 — a hairline of light along the top inside edge of every glyph.
 */
export const FIGMA_INNER_SHADOW: Readonly<TextInnerShadow> = Object.freeze({
  offsetY: 1,
  blur: 0.5,
  alpha: 0.9,
});

/** Tuned on the upstream demo's "Plan Pro" card. */
export const METAL_TEXT_DEFAULTS = Object.freeze({
  metalOpacity: 0.62,
  shaderScale: 2.8,
  glowGain: 2.5,
  innerShadow: FIGMA_INNER_SHADOW,
});

/** Tuned on the upstream demo's "Live mode · New" card. */
export const METAL_BADGE_DEFAULTS = Object.freeze({
  metalOpacity: 0.8,
  shaderScale: 1.6,
  /** White core under the label: solid radius (% of ellipse), ramp width, opacity, ellipse size (% of box). */
  core: Object.freeze({ r: 46, blur: 100, a: 0.94, size: 49 }) as Readonly<MetalBadgeCore>,
  gradient: 0,
  glow: 0.41,
});
