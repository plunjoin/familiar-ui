<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import {
  createCycle,
  createInstance,
  createReveal,
  destroyInstance,
  renderInstanceOnce,
  samplePaletteFromCanvas,
  setInstanceCardBg,
  setInstanceColors,
  setInstancePaused,
  setInstancePixelScale,
  setInstancePreset,
  setInstanceSpeed,
  setInstanceStrength,
  setInstanceVisible,
  setSharedFragmentShader,
  updateInstanceSize,
  type Cycle,
  type Instance,
  type RevealState,
  type SampledPalette
} from './engine';
import { PRESETS } from './presets';
import { ensureStylesInjected } from './styles';
import type {
  ImageGenerationCycleEvent,
  ImageGenerationHandle,
  ImageGenerationPreset,
  ImageGenerationProps,
  ImageGenerationRegenerateOptions,
  ImageGenerationRevealOptions
} from './types';

const props = withDefaults(defineProps<ImageGenerationProps>(), {
  preset: 'pixels-organic',
  theme: 'auto',
  strength: 1,
  speed: 1,
  pixelScale: 1,
  autoReveal: false,
  revealDelayRange: () => [2, 4] as [number, number],
  revealHoldMs: 2000,
  revealFadeOutMs: 300,
  paused: false
});

const emit = defineEmits<{
  (e: 'cycle', event: ImageGenerationCycleEvent): void;
}>();

ensureStylesInjected();

const rootEl = ref<HTMLDivElement | null>(null);
const shaderCanvasEl = ref<HTMLCanvasElement | null>(null);
const overlayCanvasEl = ref<HTMLCanvasElement | null>(null);
const contentEl = ref<HTMLDivElement | null>(null);

/** Concrete instance handles (non-reactive; owned by this component). */
let instance: Instance | null = null;
let reveal: RevealState | null = null;
let cycle: Cycle | null = null;

/** Transient image-derived recolor for the regenerate churn. While set, it
 *  overrides the palette + card surface (shader uniforms AND the wrapper's
 *  CSS background) so the effect wears the outgoing image's colors; cleared
 *  automatically when the next image reaches `visible`. */
const regenTint = shallowRef<SampledPalette | null>(null);

/** Transient preset override for the regenerate churn. The churn must always
 *  run on a pixel-mosaic preset (`pixels-mechanic` / `pixels-organic`): when
 *  the active preset is not one of those (e.g. `sweep-gradient`), a random
 *  pixel preset is swapped onto the instance for the churn's duration and
 *  the authored preset is restored once the next image is fully visible. */
const regenPresetName = ref<ImageGenerationPreset | null>(null);

/* ============================================================ */
/* Theme resolution                                             */
/* ============================================================ */

/**
 * Resolve `'auto'` to a concrete `'dark' | 'light'` value, checking sources in
 * priority order so the component plays nicely with the most common app-side
 * theme conventions (not just the OS-level media query):
 *
 *   1. `<html data-theme="dark|light">`          — shadcn / many SSR apps
 *   2. `<html class="dark">` / `class="light">`  — Tailwind v3 darkMode: class
 *   3. `<html style="color-scheme: dark">`       — CSS-only theme toggles
 *   4. `matchMedia('(prefers-color-scheme: dark)')` — OS / browser preference
 *   5. Default `'dark'`                          — SSR-safe fallback
 */
function detectTheme(): 'dark' | 'light' {
  if (typeof document === 'undefined') return 'dark';
  const html = document.documentElement;

  const dataTheme = html.getAttribute('data-theme');
  if (dataTheme === 'dark' || dataTheme === 'light') return dataTheme;

  if (html.classList.contains('dark')) return 'dark';
  if (html.classList.contains('light')) return 'light';

  const colorScheme = html.style.colorScheme || getComputedStyle(html).colorScheme;
  if (colorScheme === 'dark') return 'dark';
  if (colorScheme === 'light') return 'light';

  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'dark';
}

const resolvedTheme = ref<'dark' | 'light'>(
  props.theme === 'auto' ? detectTheme() : (props.theme as 'dark' | 'light')
);

let stopThemeListeners: (() => void) | null = null;

function setupThemeListeners(): void {
  stopThemeListeners?.();
  stopThemeListeners = null;

  if (props.theme !== 'auto') {
    resolvedTheme.value = props.theme as 'dark' | 'light';
    return;
  }
  if (typeof window === 'undefined') {
    resolvedTheme.value = 'dark';
    return;
  }

  const update = (): void => {
    resolvedTheme.value = detectTheme();
  };
  update();

  const mql = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  mql?.addEventListener('change', update);

  let mo: MutationObserver | null = null;
  if (typeof document !== 'undefined' && typeof MutationObserver !== 'undefined') {
    mo = new MutationObserver(update);
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'style', 'data-theme']
    });
  }

  stopThemeListeners = () => {
    mql?.removeEventListener('change', update);
    mo?.disconnect();
  };
}

// Resolve immediately during setup so SSR/hydration-safe fallbacks apply, and
// re-resolve whenever the `theme` prop changes.
setupThemeListeners();
watch(() => props.theme, setupThemeListeners);

/* ============================================================ */
/* Derived values                                               */
/* ============================================================ */

const presetMode = computed(() => PRESETS[props.preset].modes[resolvedTheme.value]);
// Effective background colour (override > preset). Drives both the wrapper's
// CSS background and the shader's `u_cardBg` uniform so contrast logic in the
// shader stays in sync with the actual host card surface.
const cardBg = computed(() => props.cardBg ?? presetMode.value.cardBg);
const imagesArr = computed(() => normaliseImages(props.images));

const rootStyle = computed(() => ({
  // During a regenerate churn the card surface wears the outgoing image's
  // average color so the dropped cells read as image pixels.
  background: regenTint.value?.cardBg ?? cardBg.value
}));

function normaliseImages(input: string | string[] | undefined): string[] {
  if (!input) return [];
  if (typeof input === 'string') return [input];
  return input.slice();
}

/** The regenerate churn always runs on one of these pixel-mosaic presets. */
const PIXEL_CHURN_PRESETS = ['pixels-mechanic', 'pixels-organic'] as const;
type PixelChurnPreset = (typeof PIXEL_CHURN_PRESETS)[number];

function isPixelChurnPreset(name: ImageGenerationPreset): name is PixelChurnPreset {
  return (PIXEL_CHURN_PRESETS as readonly string[]).includes(name);
}

/* ============================================================ */
/* Measuring + resize pipeline                                  */
/* ============================================================ */

let lastW = -1;
let lastH = -1;
let lastR = -1;
let resizeRaf = 0;

/**
 * Dynamic measure: size from the root's bounding box and corner radius from
 * the wrapped child's computed style (falls back to the root if the child has
 * none). The shader can only render a single uniform corner radius, so we
 * sample `borderTopLeftRadius` and apply it on all four corners — matches how
 * the canvases inherit border-radius from the root.
 */
function measure(): { w: number; h: number; r: number } {
  const root = rootEl.value;
  if (!root) return { w: 1, h: 1, r: 0 };
  const rect = root.getBoundingClientRect();
  const w = Math.max(1, Math.round(rect.width));
  const h = Math.max(1, Math.round(rect.height));
  let r = 0;
  if (typeof props.borderRadius === 'number') {
    r = props.borderRadius;
  } else {
    const childEl = contentEl.value?.firstElementChild as HTMLElement | null;
    if (childEl) {
      const parsed = parseFloat(getComputedStyle(childEl).borderTopLeftRadius);
      if (Number.isFinite(parsed) && parsed > 0) r = parsed;
    }
    if (r === 0) {
      const parsed = parseFloat(getComputedStyle(root).borderTopLeftRadius);
      if (Number.isFinite(parsed) && parsed > 0) r = parsed;
    }
  }
  return { w, h, r };
}

function applyMeasure(): void {
  resizeRaf = 0;
  const i = instance;
  if (!i) return;
  const next = measure();
  // Skip GL resize if dimensions didn't actually change; still re-apply
  // border-radius because that's the cheap part and may have moved.
  if (next.w !== lastW || next.h !== lastH) {
    updateInstanceSize(i, next.w, next.h);
    lastW = next.w;
    lastH = next.h;
  }
  if (next.r !== lastR) {
    const root = rootEl.value;
    if (root) {
      root.style.setProperty('--image-gen-radius', `${next.r}px`);
      root.style.borderRadius = `${next.r}px`;
    }
    lastR = next.r;
  }
}

function scheduleMeasure(): void {
  if (resizeRaf !== 0) return;
  resizeRaf = requestAnimationFrame(applyMeasure);
}

/* ============================================================ */
/* Imperative handle                                            */
/* ============================================================ */

function triggerReveal(opts?: ImageGenerationRevealOptions): void {
  cycle?.triggerOnce(opts);
}

function triggerHide(): void {
  cycle?.triggerHide();
}

function triggerRegenerate(opts?: ImageGenerationRegenerateOptions): void {
  const c = cycle;
  if (!c || props.paused) return;
  const phase = c.getPhase();
  if (phase !== 'reveal' && phase !== 'visible') return;

  // The churn always runs on a pixel-mosaic preset: keep the active preset
  // when it's already one, otherwise (e.g. sweep-gradient) temporarily switch
  // the instance to a random pixel preset. The authored preset is restored
  // when the next image reaches `visible`.
  const activePreset = props.preset;
  const churnName = isPixelChurnPreset(activePreset)
    ? null
    : PIXEL_CHURN_PRESETS[Math.floor(Math.random() * PIXEL_CHURN_PRESETS.length)];

  // Recolor the effect from the visible image (overlay canvas) so the churn
  // showing through the dropped cells reads as pixelation born from that
  // image rather than the preset's stock palette. The sample maps onto the
  // CHURN preset's palette slots (the preset actually rendering during the
  // churn), not the outgoing preset's.
  if (opts?.tintFromImage ?? true) {
    const overlay = overlayCanvasEl.value;
    if (overlay) {
      const churnColors = churnName
        ? PRESETS[churnName].modes[resolvedTheme.value].colors
        : presetMode.value.colors;
      const sampled = samplePaletteFromCanvas(overlay, churnColors);
      if (sampled) regenTint.value = sampled;
    }
  }
  if (churnName) regenPresetName.value = churnName;

  const autoReveal = opts?.autoReveal ?? true;
  c.triggerBoil(autoReveal ? { autoRevealAfterMs: opts?.durationMs ?? 4000 } : undefined);
}

function isImageActive(): boolean {
  const phase = cycle?.getPhase() ?? 'idle';
  return phase === 'reveal' || phase === 'visible' || phase === 'hide';
}

defineExpose<ImageGenerationHandle>({
  get element() {
    return rootEl.value;
  },
  triggerReveal,
  triggerHide,
  triggerRegenerate,
  isImageActive
});

/* ============================================================ */
/* Lifecycle: instance + reveal + cycle                         */
/* ============================================================ */

/** Resolve `revealInitialDelay` into a stable ms value at mount time.
 *  Range tuples randomise ONCE here so re-renders never reseed the value. */
function resolveInitialDelay(): number | undefined {
  const value = props.revealInitialDelay;
  if (value == null) return undefined;
  if (typeof value === 'number') return Math.max(0, value) * 1000;
  const [min, max] = value;
  const lo = Math.max(0, Math.min(min, max));
  const hi = Math.max(0, Math.max(min, max));
  return (lo + Math.random() * (hi - lo)) * 1000;
}

let ro: ResizeObserver | null = null;
let childMo: MutationObserver | null = null;
let io: IntersectionObserver | null = null;
let customFragmentShaderApplied = false;

onMounted(() => {
  ensureStylesInjected();

  const root = rootEl.value;
  const shader = shaderCanvasEl.value;
  const overlay = overlayCanvasEl.value;
  if (!root || !shader || !overlay) return;

  const initial = measure();
  const inst = createInstance({
    canvas: shader,
    cssWidth: initial.w,
    cssHeight: initial.h,
    preset: presetMode.value,
    strength: props.strength,
    speed: props.speed,
    cardBg: props.cardBg ?? null,
    pixelScale: props.pixelScale
  });
  instance = inst;
  inst.canvas.style.opacity = String(Math.max(0, Math.min(1, props.strength)));
  if (props.paused) setInstancePaused(inst, true);

  const rev = createReveal({
    canvas: overlay,
    cssWidth: initial.w,
    cssHeight: initial.h,
    shaderCanvas: shader
  });
  inst.reveal = rev;
  reveal = rev;

  // Cycle is created up-front (independent of `autoReveal`) so that the
  // imperative `triggerReveal()` works for manual user-driven reveals too.
  // `start()` is only called when `autoReveal` is true (below / watcher).
  const cyc = createCycle({
    reveal: rev,
    images: imagesArr.value,
    delayRange: props.revealDelayRange,
    holdMs: props.revealHoldMs,
    fadeOutMs: props.revealFadeOutMs,
    initialDelayMs: resolveInitialDelay(),
    onPhase: (event) => {
      // A fully-visible image ends any regenerate churn — restore the preset
      // palette / consumer-provided colors and the authored preset.
      if (event.phase === 'visible') {
        regenTint.value = null;
        regenPresetName.value = null;
      }
      emit('cycle', event);
    },
    excludeSrcs: () => props.excludeSrcs?.() ?? null
  });
  cycle = cyc;
  if (props.paused) cyc.setPaused(true);

  // Apply an initial custom fragment stage. Subsequent changes are handled by
  // the watcher below; the unmount path restores the bundled shader.
  if (props.fragmentShader) {
    setSharedFragmentShader(props.fragmentShader);
    customFragmentShaderApplied = true;
  }

  root.style.setProperty('--image-gen-radius', `${initial.r}px`);
  root.style.borderRadius = `${initial.r}px`;

  // Sync the wrapper's dimensions + corner radius to the host card.
  //
  // Three observers handle the three change vectors:
  //   1. ResizeObserver on root  -> wrapper resized (window resize, parent
  //      flex/grid change, container query, etc.)
  //   2. ResizeObserver on child -> child intrinsic size changed (text
  //      reflow, image load), which can also imply a CSS recalc that
  //      affects radius.
  //   3. MutationObserver on child -> class / style attribute changes that
  //      may swap border-radius without touching size.
  //
  // All three coalesce through a single rAF so the canvas isn't resized more
  // than once per frame.
  ro = new ResizeObserver(scheduleMeasure);
  ro.observe(root);
  const childEl = contentEl.value?.firstElementChild as HTMLElement | null;
  if (childEl) ro.observe(childEl);

  if (childEl && typeof MutationObserver !== 'undefined') {
    childMo = new MutationObserver(scheduleMeasure);
    childMo.observe(childEl, {
      attributes: true,
      attributeFilter: ['class', 'style']
    });
  }

  // Initialise cached dimensions from the first measure so the guard above
  // doesn't spuriously re-apply identical values on the next tick.
  lastW = initial.w;
  lastH = initial.h;
  lastR = initial.r;

  if (typeof IntersectionObserver !== 'undefined') {
    io = new IntersectionObserver(
      (entries) => {
        const current = instance;
        if (!current) return;
        for (const entry of entries) setInstanceVisible(current, entry.isIntersecting);
      },
      { rootMargin: '64px' }
    );
    io.observe(root);
  }

  // Start the auto-loop only once the cycle exists. `start()` clears its
  // paused flag, so re-assert the paused prop afterwards (paused wins).
  if (props.autoReveal) {
    cyc.start();
    if (props.paused) cyc.setPaused(true);
  }
});

onBeforeUnmount(() => {
  ro?.disconnect();
  ro = null;
  childMo?.disconnect();
  childMo = null;
  io?.disconnect();
  io = null;
  if (resizeRaf !== 0) {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = 0;
  }
  cycle?.dispose();
  cycle = null;
  reveal?.dispose();
  reveal = null;
  // Restore the bundled shader while the shared renderer still exists — after
  // the last `destroyInstance()` it would be recreated by `ensureShared()`.
  if (customFragmentShaderApplied) {
    setSharedFragmentShader(null);
    customFragmentShaderApplied = false;
  }
  if (instance) {
    destroyInstance(instance);
    instance = null;
  }
  stopThemeListeners?.();
  stopThemeListeners = null;
});

/* ============================================================ */
/* Prop sync                                                    */
/* ============================================================ */

// Sync preset/theme to the instance + force a one-shot repaint so paused
// instances reflect the prop change live (the rAF tick is gated on `paused`).
// An active regenerate churn preset override takes precedence over the prop.
watch([presetMode, regenPresetName], () => {
  const i = instance;
  if (!i) return;
  const effectiveMode = regenPresetName.value
    ? PRESETS[regenPresetName.value].modes[resolvedTheme.value]
    : presetMode.value;
  setInstancePreset(i, effectiveMode);
  renderInstanceOnce(i);
});

// Sync cardBg override to the instance (shader uniform + reveal helper), then
// repaint once so the change shows immediately even while paused. An active
// regenerate tint takes precedence over the prop.
watch([() => props.cardBg, regenTint], () => {
  const i = instance;
  if (!i) return;
  setInstanceCardBg(i, regenTint.value?.cardBg ?? props.cardBg ?? null);
  renderInstanceOnce(i);
});

// Sync the palette override (per-slot colors, e.g. sampled from an image).
// An active regenerate tint takes precedence over the prop.
watch([() => props.colors, regenTint], () => {
  const i = instance;
  if (!i) return;
  setInstanceColors(i, regenTint.value?.colors ?? props.colors ?? null);
  renderInstanceOnce(i);
});

// Sync strength via the visible canvas opacity (no shader recompile). The
// `opacity` style change is purely DOM and applies even while paused.
watch(
  () => props.strength,
  (value) => {
    const i = instance;
    if (!i) return;
    setInstanceStrength(i, value);
    if (i.canvas) {
      i.canvas.style.opacity = String(Math.max(0, Math.min(1, value)));
    }
  }
);

// Sync speed — scales the instance's animation clock, no repaint needed.
watch(
  () => props.speed,
  (value) => {
    const i = instance;
    if (i) setInstanceSpeed(i, value);
  }
);

// Sync pixelScale (recomputes the mosaic grid density) and repaint once so
// the change is visible immediately even while paused.
watch(
  () => props.pixelScale,
  (value) => {
    const i = instance;
    if (!i) return;
    setInstancePixelScale(i, value);
    renderInstanceOnce(i);
  }
);

// Sync paused.
watch(
  () => props.paused,
  (value) => {
    const i = instance;
    if (i) setInstancePaused(i, value);
    cycle?.setPaused(value);
  }
);

// Custom fragment stage: page-wide while set, back to the bundled one when
// this instance drops it or unmounts.
watch(
  () => props.fragmentShader,
  (src) => {
    if (src) {
      setSharedFragmentShader(src);
      customFragmentShaderApplied = true;
    } else if (customFragmentShaderApplied) {
      setSharedFragmentShader(null);
      customFragmentShaderApplied = false;
    }
  }
);

// Patch live updates to the always-on cycle (avoid recreating per prop change).
watch(imagesArr, (next) => {
  cycle?.setImages(next);
});

watch(
  [() => props.revealDelayRange, () => props.revealHoldMs, () => props.revealFadeOutMs],
  () => {
    cycle?.setOptions({
      delayRange: props.revealDelayRange,
      holdMs: props.revealHoldMs,
      fadeOutMs: props.revealFadeOutMs
    });
  }
);

// Start/stop the auto-loop in response to the `autoReveal` flag. The cycle
// itself is created up-front so manual `triggerReveal()` works even when
// `autoReveal` is false.
watch(
  () => props.autoReveal,
  (enabled) => {
    const c = cycle;
    if (!c) return;
    if (enabled) {
      c.start();
      if (props.paused) c.setPaused(true);
    } else {
      c.stop();
    }
  }
);

// Explicit `borderRadius` changes should take effect without waiting for a
// resize event.
watch(() => props.borderRadius, scheduleMeasure);
</script>

<template>
  <div
    ref="rootEl"
    class="image-gen-root"
    :style="rootStyle"
    :data-preset="preset"
    :data-theme="resolvedTheme"
    :data-paused="paused ? 'true' : undefined"
  >
    <canvas ref="shaderCanvasEl" class="image-gen-shader" aria-hidden="true"></canvas>
    <canvas ref="overlayCanvasEl" class="image-gen-overlay" aria-hidden="true"></canvas>
    <div ref="contentEl" class="image-gen-child">
      <slot />
    </div>
  </div>
</template>
