/** One image component, five forms of it.
 *
 *  - `shimmer`    — a placeholder with a quiet prism of light crossing its face.
 *  - `generate`   — a picture that forms under a liquid surface, broad shapes
 *                   first and grain last, while a count climbs in the corner.
 *  - `compare`    — one picture, two states of it, and a line to drag across.
 *  - `melt`       — two pictures whose surfaces run molten where they touch.
 *  - `generation` — the WebGL shader that generates a mosaic and reveals.
 *
 *  They were separate blocks on the wall. They share one root, one palette and
 *  one corner setting here; pick a form with `variant`.
 */

import type { ImageMeltOptions } from '../../../internal/melt/engine'

/** Which of the five forms to render. */
export type ImageStudioVariant = 'shimmer' | 'generate' | 'compare' | 'melt' | 'generation'

/** The generate form's lifecycle. Emitted by `@phase` when it changes. */
export type ImageStudioPhase = 'idle' | 'generating' | 'ready'

/** Theme mode. `auto` follows the page's theme conventions through CSS. */
export type ImageStudioTheme = 'auto' | 'light' | 'dark'

/** Appearance tokens. Any CSS color works; `var()` is welcome. */
export interface ImageStudioPalette {
  /** Text, the Generate pill and the progress count. Default `#17181a`. */
  ink?: string
  /** The card / placeholder surface. Default `#fff`. */
  slab?: string
  /** Keyboard focus rings. Default `#2231dd`. */
  accent?: string
}

/** Payload of `@change`, emitted when a compare gesture settles. */
export interface ImageStudioChange {
  /** Compare line position, 0..100. */
  value: number
}

/** Payload of `@complete`, emitted when a generation run lands. */
export interface ImageStudioComplete {
  /** Actual run length in milliseconds. */
  elapsedMs: number
}

import type {
  ImageGenerationCycleEvent,
  ImageGenerationProps,
  ImageGenerationRegenerateOptions,
  ImageGenerationRevealOptions,
} from './generation/types'

/** The WebGL form's knobs: every ImageGeneration prop except the ones
 *  ImageStudio already owns (`theme` and `borderRadius`). */
export type ImageStudioGenerationProps = Omit<ImageGenerationProps, 'theme' | 'borderRadius'>

/** Public props for `<ImageStudio>`. */
export interface ImageStudioProps {
  /** Which form to render. Default 'shimmer'. */
  variant?: ImageStudioVariant

  /* ── shared ─────────────────────────────────────────────────────────── */

  /** Corner radius in px: the tile, the card or the compare frame. Default 20. */
  corner?: number
  /** Width in px or any CSS length. Default depends on the variant:
   *  shimmer 300, generate 270, compare 270, melt 320, generation 336. */
  width?: number | string
  /** Height in px or any CSS length. Default depends on the variant:
   *  shimmer 300, generate 330, compare 360, melt 240, generation 240. */
  height?: number | string
  /** Light, dark, or follow the page. Default 'auto'. */
  theme?: ImageStudioTheme
  /** Ink, slab and accent colors. Defaults to the library's light/dark pair. */
  palette?: ImageStudioPalette
  /** Accessible name. Defaults to 'Image loading' / 'Image generation'. */
  ariaLabel?: string

  /* ── shimmer ────────────────────────────────────────────────────────── */

  /** How fast the light crosses the placeholder, 0..100. Default 50. */
  speed?: number

  /* ── generate ───────────────────────────────────────────────────────── */

  /** The finished picture. Without one the generate card never runs. In
   *  compare and melt it is the right-hand picture. */
  src?: string
  /** Alt text for the finished picture. Default 'Generated image'. */
  alt?: string
  /** Seconds from the press to the picture (minimum 2). Default 5. */
  pace?: number
  /** How liquid the surface is while the picture forms, 0..100. Default 50. */
  ripple?: number
  /** Run one generation when the card mounts. Default false. */
  autoplay?: boolean
  /** Text on the middle pill. Default 'Generate'. */
  generateLabel?: string

  /* ── compare ────────────────────────────────────────────────────────── */

  /** The raw picture. Left of the compare line and the left card in melt;
   *  `src` is the edit on the right. Falls back to `src` in melt. */
  beforeSrc?: string
  /** Show the Before / After tags. Default true. */
  labels?: boolean
  /** Compare line position, 0..100. Use with `v-model:compare`. Default 50. */
  compare?: number
  /** Left tag. Default 'Before'. */
  beforeLabel?: string
  /** Right tag. Default 'After'. */
  afterLabel?: string
  /** Accessible name of the compare slider. Default 'Image compare'. */
  compareLabel?: string

  /* ── melt ───────────────────────────────────────────────────────────── */

  /** melt: rest overlap of the two cards in px. Negative leaves a gap. Drag
   *  the pair (or use the keyboard) to change it; `v-model:overlap` stays in
   *  sync. Default 24. */
  overlap?: number
  /** melt: goo and marble tuning — `blur`, `contrast`, `reach`, `fade`,
   *  `warp`, `mix`, `mixBlur`, `gravity`, `waviness`. */
  melt?: ImageMeltOptions

  /* ── generation (WebGL) ─────────────────────────────────────────────── */

  /** Options forwarded to the wrapped ImageGeneration component: `preset`,
   *  `images`, `autoReveal`, `speed`, `pixelScale`, `revealDelayRange`, … */
  generation?: ImageStudioGenerationProps
}

/** Methods exposed on the component instance via a template ref. */
export interface ImageStudioHandle {
  /** The root element. */
  readonly element: HTMLElement | null
  /** generate: run one generation now, as the middle pill does. */
  start: () => void
  /** generate: go back to the blank card. */
  reset: () => void
  /** generate: true while a run is in flight. */
  isBusy: () => boolean
  /** generation: run a reveal pass now. */
  triggerReveal: (opts?: ImageGenerationRevealOptions) => void
  /** generation: fade back to the shader. */
  triggerHide: () => void
  /** generation: regenerate the revealed image in place. */
  triggerRegenerate: (opts?: ImageGenerationRegenerateOptions) => void
  /** generation: true while an image is on top of the shader. */
  isImageActive: () => boolean
}

export type { ImageGenerationCycleEvent }
