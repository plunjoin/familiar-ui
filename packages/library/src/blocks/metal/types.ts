import type { Ref, StyleValue } from 'vue';
import type { MaskFn } from './engine/renderer/core';

/**
 * Variant for the metal effect.
 * - `button` (default): pill-shaped baseline, shader scale 1.6, 1 px ring.
 * - `circle`: compact circle baseline, shader scale 1.3, 2 px ring.
 *
 * The wrapped child's measured dimensions drive the visible size — the
 * variant only controls the shader sampling scale and ring thickness.
 */
export type MetalFxVariant = 'button' | 'circle';

/**
 * Theme mode for the metal effect.
 *
 * - `auto` (default): follows `prefers-color-scheme` live.
 * - `dark`: pin the dark-mode tunings.
 * - `light`: pin the light-mode tunings.
 */
export type MetalFxTheme = 'dark' | 'light' | 'auto';

/** The concrete theme after `auto` has been resolved. */
export type MetalFxThemeResolved = 'dark' | 'light';

/** Bundled preset names. Each preset ships both a dark and light mode block. */
export type MetalFxPreset = 'chromatic' | 'silver' | 'gold';

/** Tuning for the light rim along the ring's top inside edge. */
export interface MetalFxInnerShadow {
  /** Shadow offset in CSS px (positive = light from above). */
  offsetY?: number;
  /** Blur in CSS px. */
  blur?: number;
  /** Peak opacity of the rim (0..1). */
  alpha?: number;
  /** Rim colour, `#rrggbb`. */
  color?: string;
}

/**
 * A reflection target accepted by `reflectionTargets`.
 *
 * Vue consumers can pass:
 *   • a template ref (`Ref<HTMLElement | null>`),
 *   • a raw DOM element,
 *   • `{ ref, strength }` to weight a single target,
 *   • `{ el, strength }` when passing a raw element.
 */
export type MetalFxReflectionTarget =
  | Ref<HTMLElement | null>
  | HTMLElement
  | { ref: Ref<HTMLElement | null>; strength?: number }
  | { el: HTMLElement; strength?: number };

/**
 * Public props for `MetalFx.vue`. Vue's normal attribute fallthrough covers
 * `class`, `style`, `id`, `aria-*` and `data-*`; `className` is accepted as a
 * parity alias for the upstream React API.
 */
export interface MetalFxProps {
  /**
   * Variant — controls the shader sampling scale + ring width.
   * @default 'button'
   */
  variant?: MetalFxVariant;

  /**
   * Colour preset. All three ship dark and light tunings.
   * @default 'chromatic'
   */
  preset?: MetalFxPreset;

  /**
   * Theme mode. `'auto'` follows `prefers-color-scheme` live.
   * @default 'auto'
   */
  theme?: MetalFxTheme;

  /**
   * Effect strength (0..1), applied to the metal bitmap and the glow.
   * @default 1
   */
  strength?: number;

  /**
   * Multiplier on the glow only (halo + catch-light), on top of `strength`.
   * @default 1
   */
  glowGain?: number;

  /**
   * Freeze this instance's shader frame while keeping the metal visible.
   * @default false
   */
  paused?: boolean;

  /**
   * Explicit border radius in CSS px. When omitted, the computed radius of
   * the wrapped child is read on every measure.
   */
  borderRadius?: number;

  /**
   * Neighbour elements that receive a soft proximity reflection of the
   * metal. Reflections render in dark mode only.
   */
  reflectionTargets?: ReadonlyArray<MetalFxReflectionTarget>;

  /**
   * Normalize the host child's outer chrome (border/outline/box-shadow) so
   * consumer button styles don't fight the metal ring.
   * @default true
   */
  normalizeHostStyles?: boolean;

  /**
   * Disable the wandering halo overlay. The shader ring still renders.
   * @default false
   */
  disableGlow?: boolean;

  /**
   * Light rim along the ring's top inside edge. `true` uses the design
   * defaults; pass an object to tune it.
   */
  innerShadow?: boolean | MetalFxInnerShadow;

  /** Override the shader sampling scale. */
  shaderScale?: number;

  /** Override the ring thickness in CSS pixels. */
  ringCssPx?: number;

  /**
   * Master multiplier for every absolute-pixel constant used internally
   * (shader sampling, ring width, glow stroke widths, reflection band).
   * @default 1
   */
  scale?: number;

  /**
   * Custom alpha mask painter. Replaces the ring punch — for metal-filled
   * text or glyphs. Pair with `disableGlow`.
   */
  mask?: MaskFn | null;

  /**
   * How the glow is placed when `mask` is set. `'mask'` samples points inside
   * the mask; `'ring'` keeps the rounded-rect perimeter behaviour.
   * @default 'mask'
   */
  glowMode?: 'mask' | 'ring';

  /** Parity alias for the wrapper class. Vue `class` also works. */
  className?: string;

  /** Inline styles for the wrapper. Vue `style` also works. */
  style?: StyleValue;
}

/** Tuning for the text inner shadow (top-edge light inside glyphs). */
export interface TextInnerShadow {
  offsetY: number;
  blur: number;
  alpha: number;
}

/** Shape used by the badge's white core under the label. */
export interface MetalBadgeCore {
  /** Solid radius as a percentage of the ellipse. */
  r: number;
  /** Ramp width as a percentage. */
  blur: number;
  /** Opacity of the core. */
  a: number;
  /** Ellipse size as a percentage of the box. */
  size: number;
}
