<script setup lang="ts">
/**
 * MetalFx — Vue 3 port of metal-fx 2.0.11 (MIT, Jakub Antalik).
 *
 * Wraps one default-slot element with a WebGL liquid-metal ring. All visible
 * MetalFx instances on the page share one offscreen GL canvas; each instance
 * composites a cropped/scaled copy onto its own 2D canvas with a rounded hole
 * punched through the centre.
 *
 * The child stays fully interactive: every overlay is `pointer-events: none`
 * and the child sits on z-index 5.
 */
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
  watchEffect,
  type CSSProperties,
  type Ref,
  type StyleValue,
} from 'vue';

import type { MetalFxInstance } from './engine/renderer/core';
import {
  createInstance,
  destroyInstance,
  refreshInstanceDpr,
  registerGlowInstance,
  setInstanceVisible,
  setSharedPreset,
  unregisterGlowInstance,
  updateInstance,
} from './engine/renderer/loop';
import {
  carryGlowState,
  injectGlow,
  updateGlowMask,
  type GlowHandles,
  type GlowOptions,
} from './engine/glow/glow';
import { attachCursorLight, detachCursorLight } from './engine/cursor/light';
import { RIM_DEFAULTS, injectRim, removeRim, updateRim, type RimHandles, type RimOptions } from './engine/rim';
import { subscribeGlowConfig } from './engine/glow/config';
import { addReflectionTarget, removeReflectionTarget } from './engine/reflection/paint';
import { isMetalFxSupported, type MaskFn } from './engine/renderer/core';
import { scheduleReflectionPaint } from './engine/reflection/reflectionScheduler';
import { exposeGlowDebug, glowHandlesMap } from './bridge';
import type {
  MetalFxInnerShadow,
  MetalFxPreset,
  MetalFxReflectionTarget,
  MetalFxTheme,
  MetalFxThemeResolved,
  MetalFxVariant,
} from './types';

const props = withDefaults(
  defineProps<{
    variant?: MetalFxVariant;
    preset?: MetalFxPreset;
    theme?: MetalFxTheme;
    strength?: number;
    glowGain?: number;
    paused?: boolean;
    borderRadius?: number;
    reflectionTargets?: ReadonlyArray<MetalFxReflectionTarget>;
    normalizeHostStyles?: boolean;
    disableGlow?: boolean;
    innerShadow?: boolean | MetalFxInnerShadow;
    shaderScale?: number;
    ringCssPx?: number;
    scale?: number;
    mask?: MaskFn | null;
    glowMode?: 'mask' | 'ring';
    className?: string;
    style?: StyleValue;
  }>(),
  {
    variant: 'button',
    preset: 'chromatic',
    theme: 'auto',
    strength: 1,
    glowGain: 1,
    paused: false,
    normalizeHostStyles: true,
    disableGlow: false,
    scale: 1,
    glowMode: 'mask',
  }
);

// Hoisted to avoid allocating new objects on every render. The canvas's
// geometry comes from `.metal-fx-canvas` in styles.ts — the engine mutates
// its inline left/top/width/height while a vector deform is active, so Vue
// must not re-patch those on unrelated renders.
const INNER_STYLE: CSSProperties = { position: 'absolute', inset: 3 };
// Rim sits above the metal and the glow, below the content.
const RIM_HOST_STYLE: CSSProperties = { position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 4 };

const rootEl = ref<HTMLDivElement | null>(null);
const canvasEl = ref<HTMLCanvasElement | null>(null);
const glowHostEl = ref<HTMLDivElement | null>(null);
const rimHostEl = ref<HTMLDivElement | null>(null);
const contentEl = ref<HTMLDivElement | null>(null);

const instance = shallowRef<MetalFxInstance | null>(null);
const ready = ref(false);

defineExpose({
  rootEl,
  getElement: () => rootEl.value,
  getInstance: () => instance.value,
});

// No WebGL2 → no engine. The template falls through to the plain child so
// the wrapped control is never lost.
const supported = isMetalFxSupported();

const shape = computed<'pill' | 'circle'>(() => (props.variant === 'circle' ? 'circle' : 'pill'));

// ─── Theme ────────────────────────────────────────────────────────────────

function initialSystemDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

const systemDark = ref(initialSystemDark());
const resolvedTheme = computed<MetalFxThemeResolved>(() =>
  props.theme === 'auto' ? (systemDark.value ? 'dark' : 'light') : props.theme
);
// Mutable cell read by the shared glow callback without a reactive closure.
const themeRef: { current: MetalFxThemeResolved } = { current: resolvedTheme.value };
watchEffect(() => {
  themeRef.current = resolvedTheme.value;
});

let themeMql: MediaQueryList | null = null;
function onThemeMqlChange(event: MediaQueryListEvent): void {
  systemDark.value = event.matches;
}
function syncThemeSubscription(): void {
  themeMql?.removeEventListener('change', onThemeMqlChange);
  themeMql = null;
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
  if (props.theme !== 'auto') return;
  const mql = window.matchMedia('(prefers-color-scheme: dark)');
  systemDark.value = mql.matches;
  themeMql = mql;
  mql.addEventListener('change', onThemeMqlChange);
}

// ─── Style bindings ───────────────────────────────────────────────────────

const glowHostStyle = computed<CSSProperties>(() => ({
  position: 'absolute',
  inset: 0,
  pointerEvents: 'none',
  zIndex: 3,
  borderRadius: 'inherit',
  display: props.disableGlow ? 'none' : undefined,
}));

const wrapperStyle = computed<StyleValue>(() => [
  props.style,
  {
    '--mfx-strength': String(Math.min(1, Math.max(0, props.strength))),
    opacity: ready.value ? 1 : 0,
    visibility: ready.value ? 'visible' : 'hidden',
    transition: ready.value ? 'opacity 0.15s ease-out' : 'none',
  } as CSSProperties,
]);

const fallbackStyle = computed<StyleValue>(() => [{ display: 'inline-flex' }, props.style]);

// ─── Engine state (non-reactive: engine objects must survive renders) ─────

let started = false;
let initialWrapperRadius = 0;
let glowHandles: GlowHandles | null = null;
let rimHandles: RimHandles | null = null;

let resizeObserver: ResizeObserver | null = null;
let intersectionObserver: IntersectionObserver | null = null;
let resizeRaf = 0;
let builtW = 0;
let builtH = 0;
let builtR = 0;
let dprCleanup: (() => void) | null = null;
let glowConfigUnsubscribe: (() => void) | null = null;

let activeReflectionTargets: Array<{ el: HTMLElement; strength: number }> = [];

const clamp01 = (n: number): number => Math.max(0, Math.min(1, n));

// ─── Measurement ──────────────────────────────────────────────────────────

function resolveRadius(w: number, h: number): number {
  // variant='circle' is the user's explicit promise that the wrapped element
  // should render as a circle, so always pick min(w,h)/2.
  if (shape.value === 'circle') return Math.min(w, h) / 2;

  let raw: number;
  if (typeof props.borderRadius === 'number') {
    raw = props.borderRadius;
  } else {
    const childEl = contentEl.value?.firstElementChild as HTMLElement | null;
    let parsed = Number.NaN;
    if (childEl) parsed = parseFloat(getComputedStyle(childEl).borderTopLeftRadius);
    raw = Number.isFinite(parsed) && parsed > 0 ? parsed : initialWrapperRadius;
  }
  return Math.min(raw, Math.min(w, h) / 2);
}

function measure(): { cssWidth: number; cssHeight: number; cornerRadius: number } {
  const root = rootEl.value;
  if (!root) return { cssWidth: 1, cssHeight: 1, cornerRadius: 0 };
  const rect = root.getBoundingClientRect();
  const cssWidth = Math.max(1, Math.round(rect.width));
  const cssHeight = Math.max(1, Math.round(rect.height));
  return { cssWidth, cssHeight, cornerRadius: resolveRadius(cssWidth, cssHeight) };
}

// ─── Glow / rim helpers ───────────────────────────────────────────────────

function glowMaskData(w: number, h: number): Pick<GlowOptions, 'samplePoints' | 'maskDataUrl'> {
  const mask = props.mask;
  if (!mask || props.glowMode === 'ring') return {};
  const dpr = window.devicePixelRatio || 1;
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * dpr));
  c.height = Math.max(1, Math.round(h * dpr));
  const g = c.getContext('2d');
  if (!g) return {};
  g.fillStyle = '#fff';
  mask(g, c.width, c.height, dpr);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  const pts: Array<{ x: number; y: number }> = [];
  const step = Math.max(1, Math.round(2 * dpr)); // ~2 CSS px grid
  for (let y = step >> 1; y < c.height; y += step) {
    for (let x = step >> 1; x < c.width; x += step) {
      if (d[(y * c.width + x) * 4 + 3] > 128) pts.push({ x: x / dpr, y: y / dpr });
    }
  }
  return { samplePoints: pts, maskDataUrl: c.toDataURL('image/png') };
}

function rimOptions(): RimOptions | null {
  if (!props.innerShadow) return null;
  return props.innerShadow === true ? RIM_DEFAULTS : { ...RIM_DEFAULTS, ...props.innerShadow };
}

function rebuildGlow(dims: { cssWidth: number; cssHeight: number; cornerRadius: number }): void {
  const glowHost = glowHostEl.value;
  if (!glowHost) return;
  const prev = glowHandles;
  glowHost.innerHTML = '';
  glowHandles = injectGlow(glowHost, {
    width: dims.cssWidth,
    height: dims.cssHeight,
    cornerRadius: dims.cornerRadius,
    kind: shape.value,
    scale: props.scale,
    ...glowMaskData(dims.cssWidth, dims.cssHeight),
  });
  // A rebuild is a fresh, invisible glow. Carry the old one's state over so
  // a resize doesn't read as "the glow vanished, then came back elsewhere".
  if (prev) carryGlowState(prev, glowHandles);
  const inst = instance.value;
  if (inst && glowHandles) glowHandlesMap.set(inst, { handles: glowHandles, themeRef });
}

function rebuildRim(dims: { cssWidth: number; cssHeight: number; cornerRadius: number }): void {
  const host = rimHostEl.value;
  const inst = instance.value;
  removeRim(rimHandles);
  rimHandles = null;
  const opts = rimOptions();
  if (!host || !inst || !opts) return;
  rimHandles = injectRim(
    host,
    {
      width: dims.cssWidth,
      height: dims.cssHeight,
      cornerRadius: dims.cornerRadius,
      kind: shape.value,
      ring: inst.ringCssPx,
    },
    opts
  );
}

// ─── Reflections ──────────────────────────────────────────────────────────

function resolveReflectionTargets(
  targets: ReadonlyArray<MetalFxReflectionTarget>
): Array<{ el: HTMLElement; strength: number }> {
  const out: Array<{ el: HTMLElement; strength: number }> = [];
  for (const target of targets) {
    if (!target) continue;
    if (typeof HTMLElement !== 'undefined' && target instanceof HTMLElement) {
      out.push({ el: target, strength: 1 });
      continue;
    }
    if (typeof target !== 'object') continue;
    if ('el' in target && target.el) {
      out.push({ el: target.el, strength: target.strength ?? 1 });
      continue;
    }
    if ('ref' in target) {
      const el = target.ref?.value;
      if (el) out.push({ el, strength: target.strength ?? 1 });
      continue;
    }
    if ('value' in target && target.value) {
      out.push({ el: target.value, strength: 1 });
    }
  }
  return out;
}

function cleanupReflections(): void {
  const inst = instance.value;
  if (inst) inst.onAfterFrame = undefined;
  for (const { el } of activeReflectionTargets) removeReflectionTarget(el);
  activeReflectionTargets = [];
}

function setupReflections(): void {
  cleanupReflections();
  const inst = instance.value;
  const root = rootEl.value;
  const targets = props.reflectionTargets;
  // Reflections are dark-mode only — no DOM work in light mode.
  if (!inst || !root || !targets || resolvedTheme.value !== 'dark') return;
  inst.onAfterFrame = scheduleReflectionPaint;
  activeReflectionTargets = resolveReflectionTargets(targets);
  for (const { el, strength } of activeReflectionTargets) {
    addReflectionTarget(el, inst, root, strength);
  }
}

// ─── Lifecycle ────────────────────────────────────────────────────────────

function startEngine(): void {
  if (!supported || started) return;
  const canvas = canvasEl.value;
  const root = rootEl.value;
  const glowHost = glowHostEl.value;
  if (!canvas || !root || !glowHost) return;
  started = true;

  const computedStyle = getComputedStyle(root);
  const parsed = parseFloat(computedStyle.borderTopLeftRadius);
  initialWrapperRadius = Number.isFinite(parsed) ? parsed : 0;

  setSharedPreset(props.preset, resolvedTheme.value);

  const initial = measure();
  instance.value = createInstance({
    onComposite: () => {
      const inst = instance.value;
      if (inst && glowHandles) updateGlowMask(glowHandles, inst.deform);
      if (inst && rimHandles) updateRim(rimHandles, inst.deform);
    },
    hostCanvas: canvas,
    cssWidth: initial.cssWidth,
    cssHeight: initial.cssHeight,
    cornerRadius: initial.cornerRadius,
    kind: shape.value,
    paused: props.paused,
    opacityMul: clamp01(props.strength),
    glowGain: Math.max(0, props.glowGain),
    shaderScale: props.shaderScale,
    ringCssPx: props.ringCssPx,
    scale: props.scale,
    mask: props.mask ?? null,
    onFirstCopy: () => {
      ready.value = true;
    },
  });
  root.style.setProperty('--mfx-radius', `${initial.cornerRadius}px`);
  root.style.borderRadius = `${initial.cornerRadius}px`;

  glowHandles = injectGlow(glowHost, {
    width: initial.cssWidth,
    height: initial.cssHeight,
    cornerRadius: initial.cornerRadius,
    kind: shape.value,
    scale: props.scale,
    ...glowMaskData(initial.cssWidth, initial.cssHeight),
  });

  rebuildRim(initial);

  // Last dimensions the glow was built for. ResizeObserver fires on any box
  // change — including ones that leave the size identical — and rebuilding
  // the glow for those restarts it from invisible.
  builtW = initial.cssWidth;
  builtH = initial.cssHeight;
  builtR = initial.cornerRadius;

  resizeObserver = new ResizeObserver(() => {
    if (resizeRaf !== 0) return;
    // RAF-debounce: coalesce multiple resize events within the same frame.
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      const next = measure();
      const inst = instance.value;
      if (!inst) return;
      const same =
        Math.abs(next.cssWidth - builtW) < 0.5 &&
        Math.abs(next.cssHeight - builtH) < 0.5 &&
        Math.abs(next.cornerRadius - builtR) < 0.5;
      if (same) return;
      builtW = next.cssWidth;
      builtH = next.cssHeight;
      builtR = next.cornerRadius;
      updateInstance(inst, {
        cssWidth: next.cssWidth,
        cssHeight: next.cssHeight,
        cornerRadius: next.cornerRadius,
      });
      const liveRoot = rootEl.value;
      if (liveRoot) {
        liveRoot.style.setProperty('--mfx-radius', `${next.cornerRadius}px`);
        liveRoot.style.borderRadius = `${next.cornerRadius}px`;
      }
      rebuildGlow(next);
      rebuildRim(next);
    });
  });
  resizeObserver.observe(root);

  // Browser zoom changes the DPR but not the CSS box, so the observer above
  // stays quiet. A resolution query fires once per DPR change; re-arm it.
  function onDpr(): void {
    if (!started) return;
    const inst = instance.value;
    if (inst && refreshInstanceDpr(inst)) {
      const next = measure();
      rebuildGlow(next);
      rebuildRim(next);
    }
    watchDpr();
  }
  function watchDpr(): void {
    dprMql?.removeEventListener('change', onDpr);
    dprMql = typeof window.matchMedia === 'function'
      ? window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`)
      : null;
    dprMql?.addEventListener('change', onDpr);
  }
  let dprMql: MediaQueryList | null = null;
  watchDpr();
  dprCleanup = () => {
    dprMql?.removeEventListener('change', onDpr);
    dprMql = null;
  };

  // Glow markup params are baked into the glow canvas, so a live config
  // change means a rebuild. Runtime params are read per-frame.
  glowConfigUnsubscribe = subscribeGlowConfig((markupChanged) => {
    if (markupChanged && instance.value) rebuildGlow(measure());
  });

  // Skip GL compositing for off-screen instances.
  if (typeof IntersectionObserver !== 'undefined') {
    intersectionObserver = new IntersectionObserver(
      (entries) => {
        const inst = instance.value;
        if (!inst) return;
        for (const entry of entries) setInstanceVisible(inst, entry.isIntersecting);
      },
      { rootMargin: '64px' }
    );
    intersectionObserver.observe(root);
  }

  if (instance.value && glowHandles) {
    glowHandlesMap.set(instance.value, { handles: glowHandles, themeRef });
    registerGlowInstance(instance.value);
  }
  attachCursorLight();
  exposeGlowDebug();
}

function stopEngine(): void {
  if (!started) return;
  started = false;

  cleanupReflections();
  detachCursorLight();
  removeRim(rimHandles);
  rimHandles = null;
  resizeObserver?.disconnect();
  resizeObserver = null;
  intersectionObserver?.disconnect();
  intersectionObserver = null;
  glowConfigUnsubscribe?.();
  glowConfigUnsubscribe = null;
  dprCleanup?.();
  dprCleanup = null;
  if (resizeRaf !== 0) {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = 0;
  }

  const inst = instance.value;
  if (inst) {
    glowHandlesMap.delete(inst);
    unregisterGlowInstance(inst);
    destroyInstance(inst);
  }
  instance.value = null;
  glowHandles = null;
  if (glowHostEl.value) glowHostEl.value.innerHTML = '';
}

onMounted(() => {
  syncThemeSubscription();
  if (!supported) return;
  startEngine();
  setupReflections();
});

onBeforeUnmount(() => {
  stopEngine();
  themeMql?.removeEventListener('change', onThemeMqlChange);
  themeMql = null;
});

// ─── Reactive prop syncing ────────────────────────────────────────────────

watch(() => props.theme, syncThemeSubscription);
watch(
  () => [props.preset, resolvedTheme.value] as const,
  ([preset, theme]) => {
    if (!started) return;
    setSharedPreset(preset, theme);
  }
);

// Per-instance freeze: only this instance's 2D canvas stops while the shared
// GL loop keeps running for other unpaused instances.
watch(
  () => props.paused,
  (paused) => {
    const inst = instance.value;
    if (inst) updateInstance(inst, { paused });
  }
);

watch(
  () => props.mask,
  (mask) => {
    const inst = instance.value;
    if (inst) updateInstance(inst, { mask: mask ?? null });
  }
);

watch(
  () => [props.shaderScale, props.ringCssPx, props.scale] as const,
  ([shaderScale, ringCssPx, scale]) => {
    const inst = instance.value;
    if (!inst) return;
    const patch: {
      shaderScale?: number;
      ringCssPx?: number;
      scale?: number;
    } = {};
    if (shaderScale !== undefined) patch.shaderScale = shaderScale;
    if (ringCssPx !== undefined) patch.ringCssPx = ringCssPx;
    if (scale !== undefined) patch.scale = scale;
    if (Object.keys(patch).length > 0) updateInstance(inst, patch);
  }
);

// strength=1 maps directly to a full-opacity composite for every variant.
watch(
  () => [props.strength, props.glowGain, props.variant] as const,
  ([strength, glowGain]) => {
    const inst = instance.value;
    if (!inst) return;
    updateInstance(inst, {
      opacityMul: clamp01(strength),
      glowGain: Math.max(0, glowGain),
    });
  }
);

watch(
  () => [props.reflectionTargets, resolvedTheme.value] as const,
  () => {
    if (started) setupReflections();
  }
);

// Separate from the lifecycle so borderRadius / theme / variant changes
// re-sync the radius without destroying and recreating the instance.
watch(
  () => [props.borderRadius, resolvedTheme.value, props.variant, shape.value] as const,
  () => {
    const root = rootEl.value;
    const inst = instance.value;
    if (!root || !inst) return;
    const cornerRadius = resolveRadius(inst.cssWidth, inst.cssHeight);
    updateInstance(inst, { cornerRadius });
    root.style.setProperty('--mfx-radius', `${cornerRadius}px`);
    root.style.borderRadius = `${cornerRadius}px`;
  }
);

// Upstream re-creates the engine instance when the physical shape changes.
watch(shape, () => {
  if (!supported || !started) return;
  stopEngine();
  startEngine();
  setupReflections();
});

// `innerShadow` toggles a v-if host; rebuild after the DOM patch.
watch(
  () => props.innerShadow,
  () => {
    if (!started) return;
    rebuildRim(measure());
  },
  { flush: 'post' }
);
</script>

<template>
  <div
    v-if="!supported"
    ref="rootEl"
    :class="className ? ['metal-fx-fallback', className] : 'metal-fx-fallback'"
    data-metal-fx-unsupported=""
    :style="fallbackStyle"
  >
    <slot />
  </div>
  <div
    v-else
    ref="rootEl"
    :class="className ? ['metal-fx-root', className] : 'metal-fx-root'"
    :data-variant="variant"
    :data-shape="shape"
    :data-theme="resolvedTheme"
    :data-paused="paused ? 'true' : undefined"
    :data-normalize="normalizeHostStyles ? 'true' : 'false'"
    :style="wrapperStyle"
  >
    <canvas ref="canvasEl" class="metal-fx-canvas" />
    <div class="metal-fx-inner" aria-hidden="true" :style="INNER_STYLE" />
    <div ref="glowHostEl" aria-hidden="true" :style="glowHostStyle" />
    <div v-if="innerShadow" ref="rimHostEl" aria-hidden="true" :style="RIM_HOST_STYLE" />
    <div ref="contentEl" class="metal-fx-content">
      <slot />
    </div>
  </div>
</template>
