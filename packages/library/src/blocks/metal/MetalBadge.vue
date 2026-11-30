<script setup lang="ts">
/**
 * "New" badge — Figma: Portfolio › tab 3 (1458:40880), applied verbatim.
 *
 *   45×25, pill r 55.556. Layers bottom→top:
 *     1. white fill
 *     2. metal texture (the live shader, via a full-pill mask)
 *     3. gradient rgba(255,255,255,.6) → 0, top→bottom
 *     3b. clean white core under the label
 *     4. text: Inter Semi Bold 12.222/1.4 #323232
 *     5. inset shadows: white glow + hairline rims
 *
 * MetalFx normalises the direct child's background/box-shadow to
 * transparent/none, so the gradient and inset shadows are nested one level
 * down under a plain wrapper to keep them.
 */
import { computed, type CSSProperties } from 'vue';
import MetalFx from './MetalFx.vue';
import type { MetalBadgeCore, MetalFxReflectionTarget, MetalFxTheme } from './types';
import type { MaskFn } from './engine/renderer/core';
import { METAL_BADGE_DEFAULTS } from './defaults';

const RADIUS = 55.556;
const W = 45;
const H = 25;
const TEXT_W = 26.667;
const TEXT_H = 13.333;
const PAD_X = (W - TEXT_W) / 2;

const props = withDefaults(
  defineProps<{
    strength?: number;
    theme?: MetalFxTheme;
    /** Size multiplier on the Figma metrics (45×25, 12.222px). */
    scale?: number;
    reflectionTargets?: ReadonlyArray<MetalFxReflectionTarget>;
    /** How much metal shows over the white fill (0..1), multiplied with `strength`. */
    metalOpacity?: number;
    shaderScale?: number;
    core?: Partial<MetalBadgeCore>;
    /** Top→bottom white wash strength (0..1). */
    gradient?: number;
    /** Inner white glow strength (0..1). */
    glow?: number;
    textColor?: string;
    /** Optional plain-text content (the default slot wins when present). */
    text?: string;
  }>(),
  {
    strength: 1,
    scale: 1,
    metalOpacity: METAL_BADGE_DEFAULTS.metalOpacity,
    shaderScale: METAL_BADGE_DEFAULTS.shaderScale,
    gradient: METAL_BADGE_DEFAULTS.gradient,
    glow: METAL_BADGE_DEFAULTS.glow,
    textColor: '#323232',
  }
);

const core = computed<MetalBadgeCore>(() => ({
  ...METAL_BADGE_DEFAULTS.core,
  ...props.core,
}));

const LAYER: CSSProperties = { position: 'absolute', inset: 0, pointerEvents: 'none' };

/** `glow` scales the two soft inner glows; the hairline rims stay as designed. */
function shadowFor(k: number, glow: number): string {
  return (
    `inset 0px 0px ${8.333 * k}px 0px rgba(255,255,255,${glow}), ` +
    `inset 0px 0px ${8.333 * k}px 0px rgba(255,255,255,${glow}), ` +
    `inset 0px 0px 0px ${0.833 * k}px rgba(255,255,255,0.5), ` +
    `inset 0px ${0.833 * k}px 0px 0px rgba(255,255,255,0.78)`
  );
}

// Full-fill mask: the pill itself.
const mask: MaskFn = (ctx, w, h, dpr) => {
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, RADIUS * dpr);
  ctx.fill();
};

const rootStyle = computed<CSSProperties>(() => ({
  background: '#ffffff',
  borderRadius: `${RADIUS * props.scale}px`,
}));

const boxStyle = computed<CSSProperties>(() => ({
  position: 'relative',
  width: `${W * props.scale}px`,
  height: `${H * props.scale}px`,
  borderRadius: `${RADIUS * props.scale}px`,
}));

const coreStyle = computed<CSSProperties>(() => ({
  ...LAYER,
  borderRadius: `${RADIUS * props.scale}px`,
  // Stops are relative to the ellipse radius, so 100% = its edge.
  background: `radial-gradient(ellipse ${core.value.size}% ${core.value.size}% at 50% 50%, rgba(255,255,255,1) ${core.value.r}%, rgba(255,255,255,0) ${Math.min(100, core.value.r + core.value.blur)}%)`,
  opacity: core.value.a,
}));

const washStyle = computed<CSSProperties>(() => ({
  ...LAYER,
  borderRadius: `${RADIUS * props.scale}px`,
  background: `linear-gradient(to bottom, rgba(255,255,255,${props.gradient}), rgba(255,255,255,0))`,
  boxShadow: shadowFor(props.scale, props.glow),
}));

const textStyle = computed<CSSProperties>(() => ({
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  boxSizing: 'border-box',
  width: `${W * props.scale}px`,
  height: `${H * props.scale}px`,
  paddingLeft: `${PAD_X * props.scale}px`,
  paddingRight: `${PAD_X * props.scale}px`,
  font: `600 ${12.222 * props.scale}px/1.4 Inter, sans-serif`,
  color: props.textColor,
  letterSpacing: 0,
  whiteSpace: 'nowrap',
}));
</script>

<template>
  <MetalFx
    preset="chromatic"
    :theme="theme"
    :strength="strength * metalOpacity"
    :shader-scale="shaderScale"
    :mask="mask"
    glow-mode="ring"
    :reflection-targets="reflectionTargets"
    :border-radius="RADIUS * scale"
    :style="rootStyle"
  >
    <!-- Inline layout only — no utility classes, so the badge renders the
         same with or without a CSS framework on the host page. -->
    <div :style="boxStyle">
      <!-- layer 3b — clean white core under the label (rim-only metal) -->
      <div aria-hidden="true" :style="coreStyle" />
      <!-- layers 3 + 5 — white gradient and inset rims, over the metal -->
      <div aria-hidden="true" :style="washStyle" />
      <span :style="textStyle"><slot>{{ text ?? 'New' }}</slot></span>
    </div>
  </MetalFx>
</template>
