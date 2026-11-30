import type { CycleEvent } from './engine';
import type { PresetName } from './presets';

/**
 * Theme mode for the img-fx effect.
 *
 * - `auto` (default): walks a small priority chain and updates live on any
 *   change:
 *     1. `<html data-theme="dark|light">`             — shadcn / SSR apps
 *     2. `<html class="dark">` / `class="light">`     — Tailwind v3 darkMode
 *     3. `<html style="color-scheme: dark|light">`    — CSS-only toggles
 *     4. `matchMedia('(prefers-color-scheme: dark)')` — OS preference
 *     5. `'dark'` fallback (SSR-safe; re-resolves on hydration)
 *   A MutationObserver on `<html>` re-resolves whenever class / style /
 *   data-theme changes, so JS theme toggles propagate without a remount.
 * - `dark` / `light`: pin to a specific mode regardless of system / app
 *   preference.
 */
export type ImageGenerationTheme = 'auto' | 'dark' | 'light';

/** Bundled preset names. Each preset ships both a dark and light tunings block. */
export type ImageGenerationPreset = PresetName;

/** Phase event emitted by the auto-reveal scheduler (`@cycle`). */
export type ImageGenerationCycleEvent = CycleEvent;

/** Options for `triggerReveal()`. */
export interface ImageGenerationRevealOptions {
  /**
   * `auto` (default) — runs reveal -> hold (`revealHoldMs`) -> hide
   * automatically, mirroring the auto-loop's pass.
   * `manual` — runs reveal then stays visible until `triggerHide()` is called.
   */
  hold?: 'auto' | 'manual';
}

/** Options for `triggerRegenerate()`. */
export interface ImageGenerationRegenerateOptions {
  /** Churn length before the next image auto-reveals. @default 4000 */
  durationMs?: number;
  /** Recolor the effect from the outgoing image. @default true */
  tintFromImage?: boolean;
  /** `false` churns indefinitely; end it with `triggerReveal()` / `triggerHide()`. @default true */
  autoReveal?: boolean;
}

/**
 * Methods exposed on the component instance via a template ref. Lets callers
 * trigger a reveal from a button click or other user action without enabling
 * `autoReveal`.
 *
 * The wrapper element itself is also reachable via `handle.element`.
 */
export interface ImageGenerationHandle {
  /** The wrapper `<div>` element. */
  readonly element: HTMLDivElement | null;
  /**
   * Run a reveal pass now.
   *
   * - No-op if a reveal is already in progress (currently revealing, holding
   *   the image visible, or fading back to the shader).
   * - Requires a non-empty `images` prop; otherwise it's a silent no-op.
   */
  triggerReveal: (opts?: ImageGenerationRevealOptions) => void;
  /** Fade back to the shader if an image is currently revealed. No-op otherwise. */
  triggerHide: () => void;
  /**
   * Regenerate the currently revealed image in place: the image breaks into
   * the effect's pixel-cell grid, the cells churn while the shader plays
   * through the gaps, and after `durationMs` the next image from the pool
   * dissolves in over the churn (held `manual`).
   *
   * By default the effect is recolored from the outgoing image and restored
   * once the new image is fully visible. The churn always runs on a
   * pixel-mosaic preset; `sweep-gradient` temporarily switches to one.
   *
   * No-op unless an image is currently revealed (`reveal` or `visible` phase).
   * Emits an `idle` cycle event when the churn starts.
   */
  triggerRegenerate: (opts?: ImageGenerationRegenerateOptions) => void;
  /**
   * True while an image is showing on top of the shader (`reveal`, `visible`
   * or `hide` phase). Useful for driving the label of a toggle button.
   */
  isImageActive: () => boolean;
}

/**
 * Component props for `<ImageGeneration>`.
 *
 * The default slot is the single host element to wrap; the wrapper sizes
 * itself to the child and clips the shader to the child's border-radius.
 * Standard HTML attributes (`class`, `style`, `data-*`, …) fall through to
 * the wrapper element automatically.
 */
export interface ImageGenerationProps {
  /**
   * Selects which bundled preset to render.
   *
   * - `pixels-organic` - Chromium Flow rendered as a pixel mosaic.
   * - `pixels-mechanic`- Nebula rendered as a pixel mosaic.
   * - `sweep-gradient` - Gradient Sweep rendered as a pixel mosaic.
   *
   * @default 'pixels-organic'
   */
  preset?: ImageGenerationPreset;

  /**
   * Theme mode. `'auto'` resolves via `<html>` theme conventions and
   * `matchMedia('(prefers-color-scheme: dark)')`, and switches live.
   * @default 'auto'
   */
  theme?: ImageGenerationTheme;

  /**
   * Effect strength (0..2). In 0..1 it multiplies the shader canvas opacity;
   * above 1 the canvas stays fully opaque and the shader's palette intensity
   * is boosted instead.
   * @default 1
   */
  strength?: number;

  /**
   * Animation speed multiplier on top of the preset's baked tempo. Scales the
   * effect's whole clock — drift, churn and flicker together.
   * @default 1
   */
  speed?: number;

  /**
   * Pixel-cell size multiplier for the mosaic effect. `0.5` = finer grid,
   * `2` = chunkier. The reveal dissolve stays in lockstep with the shader.
   * @default 1
   */
  pixelScale?: number;

  /**
   * Card background colour. Accepts any CSS colour string; applied verbatim
   * as the wrapper's CSS background (alpha preserved) and parsed to opaque RGB
   * for the shader's `u_cardBg` uniform. Defaults to the preset's `cardBg`.
   */
  cardBg?: string;

  /**
   * Optional palette override for the running effect (up to 7 CSS colors, one
   * per shader palette slot). A slot with a value replaces the preset color
   * verbatim; `null` / `undefined` slots keep the preset color.
   */
  colors?: (string | null | undefined)[];

  /**
   * Image pool used by the reveal animation. Pass a single string to reveal
   * the same image every cycle, or an array for random pick (never repeating
   * the previous index).
   * @default []
   */
  images?: string | string[];

  /**
   * When true, runs the auto-reveal scheduler:
   * shader (random delay) -> reveal -> hold -> hide -> repeat.
   * @default false
   */
  autoReveal?: boolean;

  /**
   * Random shader-only delay range in seconds between reveals.
   * @default [2, 4]
   */
  revealDelayRange?: [number, number];

  /**
   * One-time delay applied before the very first reveal (after `autoReveal`
   * is enabled or `triggerReveal` runs the first cycle). Subsequent reveals
   * follow `revealDelayRange`. A number is exact seconds; a tuple is a
   * randomised seconds range; omitted means a small 0-1.5 s jitter so
   * multiple instances don't tick in lockstep.
   */
  revealInitialDelay?: number | [number, number];

  /**
   * Time the image stays fully visible after the reveal animation completes.
   * A number is fixed milliseconds; a tuple is randomised per cycle.
   * @default 2000
   */
  revealHoldMs?: number | [number, number];

  /** ms cross-fade back to the shader. @default 300 */
  revealFadeOutMs?: number;

  /**
   * Optional explicit corner radius (CSS px). When omitted, reads the
   * computed `border-radius` of the wrapped child each resize.
   */
  borderRadius?: number;

  /** Freezes the shader and the auto-reveal scheduler. @default false */
  paused?: boolean;

  /**
   * Escape hatch: a replacement fragment shader (GLSL 1.00 syntax, as the
   * bundled one — `gl_FragColor`, `texture2D`). Every uniform the engine
   * uploads keeps its name; the shader is free to interpret them however it
   * likes. The material is shared, so this applies page-wide while set.
   */
  fragmentShader?: string;

  /**
   * Optional callback invoked just before each image pick that returns a list
   * of src strings the cycle MUST avoid this round. Use this to coordinate
   * multiple instances that share an image pool so they never display the
   * same image at the same time.
   */
  excludeSrcs?: () => string[] | Set<string> | null | undefined;
}
