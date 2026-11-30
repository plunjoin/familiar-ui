/**
 * Image Studio — five forms of one image component.
 *
 *   • `shimmer`    — a placeholder with a quiet prism of light crossing it.
 *   • `generate`   — a picture that forms under a liquid surface.
 *   • `compare`    — one picture, two states, with a draggable line.
 *   • `melt`       — two pictures whose surfaces run molten where they touch.
 *   • `generation` — the WebGL shader that generates a mosaic, dissolves an
 *                    image out of the cells, holds it and fades back.
 *
 * The WebGL implementation lives under `studio/generation/` and is loaded only
 * when the `generation` form mounts, so DOM-only consumers never pull in
 * three.js. It is not a separate public component: every knob is reachable
 * through Image Studio's `generation` prop, its `@cycle` event and its handle.
 */
export { default as ImageStudio } from './studio/ImageStudio.vue';

export type {
  ImageStudioChange,
  ImageStudioComplete,
  ImageStudioGenerationProps,
  ImageStudioHandle,
  ImageStudioPalette,
  ImageStudioPhase,
  ImageStudioProps,
  ImageStudioTheme,
  ImageStudioVariant,
} from './studio/studio-types';

export { ensureImageStudioStyles } from './studio/studio-styles';

/** The melt form's tuning (`blur`, `contrast`, `reach`, `fade`, `warp`,
 *  `mix`, `mixBlur`, `gravity`, `waviness`), shared with Liquid Gooey. */
export type { ImageMeltOptions } from '../../internal/melt/engine';

/** Types of the WebGL form's options, public because they describe the
 *  `generation` prop, its `@cycle` payload and the handle's reveal methods. */
export type {
  ImageGenerationCycleEvent,
  ImageGenerationPreset,
  ImageGenerationProps,
  ImageGenerationRegenerateOptions,
  ImageGenerationRevealOptions,
  ImageGenerationTheme
} from './studio/generation/types';
