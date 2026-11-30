/**
 * Vue 3 port of `metal-fx` 2.0.11 — liquid-metal WebGL rings, metal text and
 * badges. MIT © Jakub Antalik; liquidMetal shader from @paper-design/shaders
 * (Apache-2.0). See LICENSE / NOTICE in this folder.
 */

export { default as MetalFx } from './MetalFx.vue';
export { default as MetalText } from './MetalText.vue';
export { default as MetalBadge } from './MetalBadge.vue';

export { FIGMA_INNER_SHADOW, METAL_TEXT_DEFAULTS, METAL_BADGE_DEFAULTS } from './defaults';

export type {
  MetalFxProps,
  MetalFxVariant,
  MetalFxTheme,
  MetalFxThemeResolved,
  MetalFxPreset,
  MetalFxReflectionTarget,
  MetalFxInnerShadow,
  TextInnerShadow,
  MetalBadgeCore,
} from './types';

// ─── Power-user surface: the same engine primitives the upstream package
// exposes, for consumers building non-Vue integrations.

export {
  PRESETS,
  SHAPE_NONE,
  SHAPE_CIRCLE,
  SHAPE_DAISY,
  SHAPE_DIAMOND,
  SHAPE_METABALLS,
  FIT_NONE,
  FIT_CONTAIN,
  FIT_COVER,
  hexToRgb,
  hexToRgba,
  type Preset,
  type PresetMode,
  type PresetName,
  type PresetTheme,
} from './engine/presets';

export {
  createInstance,
  destroyInstance,
  updateInstance,
  setSharedPreset,
  setSharedPresetMode,
  getSharedPreset,
  setInstanceDeform,
  redrawInstance,
  pauseShared,
  resumeShared,
} from './engine/renderer/loop';

export type { MetalFxInstance, DeformFn, DeformLayers, MaskFn } from './engine/renderer/core';
export { isMetalFxSupported } from './engine/renderer/core';
export { RIM_DEFAULTS, type RimOptions } from './engine/rim';

// Live glow tuning — mutable singleton read by the glow engine every frame.
export {
  GLOW,
  GLOW_DEFAULTS,
  GLOW_MARKUP_KEYS,
  setGlowConfig,
  resetGlowConfig,
  subscribeGlowConfig,
  type GlowConfig,
} from './engine/glow/config';

// Cursor light: glint under the pointer + catch-light facing it.
export {
  CURSOR_LIGHT,
  CURSOR_LIGHT_DEFAULTS,
  setCursorLightConfig,
  resetCursorLightConfig,
  setCursorSprite,
  type CursorLightConfig,
  type CursorSprite,
} from './engine/cursor/light';

// Cursor-as-occluder for proximity reflections.
export {
  REFLECTION_OCCLUDER,
  REFLECTION_OCCLUDER_DEFAULTS,
  setReflectionOccluderConfig,
  resetReflectionOccluderConfig,
  type ReflectionOccluderConfig,
} from './engine/reflection/paint';

// Cursor-driven bend tuning. Drive the engine directly with
// `setInstanceDeform` if you build your own pointer composable.
export {
  BEND,
  BEND_DEFAULTS,
  setBendConfig,
  resetBendConfig,
  type BendConfig,
} from './engine/bend/config';

export { paintTextRun, textMaskDataUrl } from './engine/textMask';
