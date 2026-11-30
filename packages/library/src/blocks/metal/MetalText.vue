<script setup lang="ts">
/**
 * Bare metal-filled text — the Pro badge's glyph treatment without the pill.
 *
 * MetalFx's `mask` paints the word with the same font and metrics as the live
 * span, so layout and hit-testing stay DOM. The metal is composited over the
 * live text, so `color` is the tone the shader blends onto — the design's own
 * colour, not white. The canvas is lifted above the content layer and the
 * glyph-clipped glow above that.
 */
import { computed, onBeforeUnmount, onMounted, ref, watch, type CSSProperties } from 'vue';
import MetalFx from './MetalFx.vue';
import type { MetalFxReflectionTarget, MetalFxTheme, TextInnerShadow } from './types';
import type { MaskFn } from './engine/renderer/core';
import { gaussBlur } from './engine/glow/bake';
import { paintTextRun } from './engine/textMask';
import { FIGMA_INNER_SHADOW, METAL_TEXT_DEFAULTS } from './defaults';

const props = withDefaults(
  defineProps<{
    /** CSS `font` shorthand for the live span, e.g. `500 24px/1 Inter, sans-serif`. */
    font: string;
    /** Base text colour from the design; the metal composites over it. */
    color: string;
    /** Optional plain-text content (the default slot wins when present). */
    text?: string;
    strength?: number;
    theme?: MetalFxTheme;
    reflectionTargets?: ReadonlyArray<MetalFxReflectionTarget>;
    className?: string;
    /** Top-edge light rim inside the glyphs. Pass null to disable. */
    innerShadow?: TextInnerShadow | null;
    /** Halo on the glyphs. Off by default — the design has none. */
    glow?: boolean;
    /** Glow multiplier when `glow` is on. */
    glowGain?: number;
    /** How much metal shows over the base colour (0..1), multiplied with `strength`. */
    metalOpacity?: number;
    /** Zoom of the metal inside the glyphs. */
    shaderScale?: number;
  }>(),
  {
    strength: 1,
    glow: false,
    glowGain: METAL_TEXT_DEFAULTS.glowGain,
    metalOpacity: METAL_TEXT_DEFAULTS.metalOpacity,
    shaderScale: METAL_TEXT_DEFAULTS.shaderScale,
  }
);

const metalRef = ref<InstanceType<typeof MetalFx> | null>(null);
const textEl = ref<HTMLSpanElement | null>(null);

const resolvedInnerShadow = computed<TextInnerShadow | null>(() => {
  if (props.innerShadow === undefined) return { ...FIGMA_INNER_SHADOW };
  return props.innerShadow;
});

const textStyle = computed<CSSProperties>(() => ({
  font: props.font,
  color: props.color,
  letterSpacing: 0,
  whiteSpace: 'nowrap',
}));

/** Paints the glyph mask using the live span's font and metrics. */
const mask: MaskFn = (ctx, _w, _h, dpr) => {
  const root = metalRef.value?.getElement();
  if (root && textEl.value) paintTextRun(ctx, root, textEl.value, dpr);
};

// ─── Inner-shadow overlay ─────────────────────────────────────────────────

function drawInnerShadow(
  cv: HTMLCanvasElement,
  root: HTMLElement,
  textEl: HTMLElement,
  shadow: TextInnerShadow
): void {
  const dpr = window.devicePixelRatio || 1;
  const rr = root.getBoundingClientRect();
  const w = Math.max(1, Math.round(rr.width * dpr));
  const h = Math.max(1, Math.round(rr.height * dpr));
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const og = off.getContext('2d', { willReadFrequently: true });
  const g = cv.getContext('2d');
  if (!og || !g) return;
  og.fillStyle = '#fff';
  paintTextRun(og, root, textEl, dpr);
  const d = og.getImageData(0, 0, w, h).data;
  const n = w * h;
  const a = new Float32Array(n);
  for (let i = 0, j = 3; i < n; i++, j += 4) a[i] = d[j] / 255;
  const shift = Math.max(1, Math.round(shadow.offsetY * dpr)) * w;
  const rim = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const above = i >= shift ? a[i - shift] : 0;
    // Coverage the shifted glyph doesn't cover — the strip along the top
    // edge. A difference, not a product: on anti-aliased side edges both
    // values are partial and a product lit every edge of every glyph.
    rim[i] = Math.max(0, a[i] - above);
  }
  const blurred = gaussBlur(rim, w, h, shadow.blur * dpr);
  cv.width = w;
  cv.height = h;
  cv.style.width = `${rr.width}px`;
  cv.style.height = `${rr.height}px`;
  const img = g.createImageData(w, h);
  const o = img.data;
  for (let i = 0, j = 0; i < n; i++, j += 4) {
    o[j] = 255;
    o[j + 1] = 255;
    o[j + 2] = 255;
    // Inner shadow: clipped to the glyph, so the blur never leaks outside
    // the letterform.
    o[j + 3] = Math.round(Math.min(1, blurred[i] * a[i] * shadow.alpha) * 255);
  }
  g.putImageData(img, 0, 0);
}

let textRimCleanup: (() => void) | null = null;
let mounted = false;

function setupTextRim(): void {
  textRimCleanup?.();
  textRimCleanup = null;
  const root = metalRef.value?.getElement();
  const t = textEl.value;
  const shadow = resolvedInnerShadow.value;
  if (!root || !t || !shadow) return;

  const cv = document.createElement('canvas');
  cv.className = 'metal-fx-text-rim';
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;z-index:8';
  root.appendChild(cv);

  const draw = () => drawInnerShadow(cv, root, t, shadow);
  draw();
  let alive = true;
  document.fonts?.ready.then(() => {
    if (alive) draw();
  });
  const ro = new ResizeObserver(draw);
  ro.observe(root);

  // Browser zoom changes the DPR without changing the CSS box, so the
  // ResizeObserver stays quiet; re-rasterise from a resolution query.
  let mql: MediaQueryList | null = null;
  function onDpr(): void {
    if (!alive) return;
    draw();
    watchDpr();
  }
  function watchDpr(): void {
    mql?.removeEventListener('change', onDpr);
    mql = typeof window.matchMedia === 'function'
      ? window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`)
      : null;
    mql?.addEventListener('change', onDpr);
  }
  watchDpr();

  textRimCleanup = () => {
    alive = false;
    ro.disconnect();
    mql?.removeEventListener('change', onDpr);
    cv.remove();
  };
}

// ─── Bare chrome ──────────────────────────────────────────────────────────

// MetalFx dresses its root as a button: fill, inset rims and the inner
// hairline. Bare text wants none of that — only the glyphs.
const BARE_STYLE_ID = 'mfx-bare-style';
const BARE_CSS =
  '.metal-fx-root[data-mfx-bare]{background:transparent!important}' +
  '.metal-fx-root[data-mfx-bare]::before,.metal-fx-root[data-mfx-bare]::after{box-shadow:none!important}' +
  '.metal-fx-root[data-mfx-bare] .metal-fx-inner{display:none!important}';

function ensureBareStyleInjected(): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById(BARE_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = BARE_STYLE_ID;
  style.textContent = BARE_CSS;
  document.head.appendChild(style);
}

onMounted(() => {
  mounted = true;
  ensureBareStyleInjected();
  const root = metalRef.value?.getElement();
  if (root) {
    root.setAttribute('data-mfx-bare', '');
    // `!important` so unrelated reactive style patches from MetalFx cannot
    // drop these back below the text content.
    const canvas = root.querySelector<HTMLCanvasElement>('canvas.metal-fx-canvas');
    if (canvas) canvas.style.setProperty('z-index', '6', 'important');
    const glowHost = root.querySelector<HTMLElement>('.metal-fx-glow-svg')?.parentElement;
    if (glowHost) glowHost.style.setProperty('z-index', '7', 'important');
  }
  setupTextRim();
});

onBeforeUnmount(() => {
  mounted = false;
  textRimCleanup?.();
  textRimCleanup = null;
});

watch(
  resolvedInnerShadow,
  () => {
    if (mounted) setupTextRim();
  },
  { flush: 'post' }
);
</script>

<template>
  <MetalFx
    ref="metalRef"
    preset="chromatic"
    :theme="theme"
    :strength="strength * metalOpacity"
    :glow-gain="glowGain"
    :disable-glow="!glow"
    :mask="mask"
    :reflection-targets="reflectionTargets"
    :shader-scale="shaderScale"
    :border-radius="4"
    :style="{ background: 'transparent', borderRadius: '4px' }"
  >
    <span ref="textEl" :class="className" :style="textStyle"><slot>{{ text }}</slot></span>
  </MetalFx>
</template>
