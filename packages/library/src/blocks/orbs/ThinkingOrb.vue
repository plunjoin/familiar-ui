<script setup lang="ts">
// Vue 3 port of thinking-orbs (MIT © Jakub Antalik).
// The ThinkingOrb component. One shared clock (performance.now) keeps
// every mounted orb in phase; each instance runs its own rAF loop but
// pauses automatically while offscreen (IntersectionObserver) or when
// the tab is hidden (visibilitychange). Reduced-motion users get a
// static representative frame that still follows the live theme.

import { computed, onBeforeUnmount, onMounted, ref, toRef, watch } from 'vue';
import { paintFrame, type OrbTint } from './engine/core';
import { scaleCounts, scaleRadii } from './engine/profiles';
import { MODE_FRAMES } from './engine/registry';
import { resolvePreset } from './presets';
import { useReducedMotion, useResolvedDark } from './theme';
import { attachGravity } from './gravity';
import type { ThinkingOrbProps } from './types';

// Single-root component: class, style and every other canvas attribute fall
// through onto the root <canvas> automatically (Vue merges class/style).
defineOptions({ name: 'ThinkingOrb' });

/** Parse a CSS color into an RGB triple for the tinted ink painter.
 *  Supports #rgb, #rrggbb and rgb()/rgba(); anything else -> no tint. */
function parseTint(color: string | undefined): OrbTint | undefined {
  if (!color) return undefined;
  const hex = color.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    let h = hex[1];
    if (h.length === 3) h = h.replace(/./g, (c) => c + c);
    const n = parseInt(h, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  const fn = color.trim().match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
  if (fn) return { r: Number(fn[1]), g: Number(fn[2]), b: Number(fn[3]) };
  return undefined;
}

const LABELS: Record<string, string> = {
  working: 'Working…',
  searching: 'Searching…',
  solving: 'Solving…',
  listening: 'Listening…',
  connecting: 'Connecting…',
  weaving: 'Weaving…',
  composing: 'Composing…',
  breathing: 'Thinking…',
  shaping: 'Shaping…'
};

const props = withDefaults(defineProps<ThinkingOrbProps>(), {
  state: 'working',
  size: 64,
  theme: 'auto',
  speed: 1,
  paused: false,
  dots: 1,
  dotSize: 1
});

const canvasRef = ref<HTMLCanvasElement | null>(null);

// Live theme (ancestor data-theme/class → prefers-color-scheme) and live
// reduced-motion. Both are reactive; the animation restarts when they flip.
const dark = useResolvedDark(toRef(props, 'theme'), canvasRef);
const reduced = useReducedMotion();

// Compared by content so an inline object literal in the parent template
// does not restart the loop on every parent render — same as upstream.
const optsKey = computed(() => (props.opts ? JSON.stringify(props.opts) : ''));
const gravityKey = computed(() => (props.gravity ? JSON.stringify(props.gravity) : ''));

const resolvedLabel = computed(() => props.ariaLabel ?? LABELS[props.state]);

const canvasStyle = computed(() => ({
  width: `${props.size}px`,
  height: `${props.size}px`,
  display: 'block'
}));

// ─── Animation loop ──────────────────────────────────────────────────────

let cleanupAnimation: (() => void) | null = null;
let lastKey: unknown[] | null = null;

function sameKey(a: unknown[], b: unknown[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (!Object.is(a[i], b[i])) return false;
  return true;
}

function setupAnimation(): void {
  const key: unknown[] = [
    props.state,
    props.size,
    dark.value,
    props.speed,
    props.paused,
    reduced.value,
    props.color,
    props.dots,
    props.dotSize,
    optsKey.value,
    props.frame
  ];
  // An onMounted run and a queued post-flush watcher may both arrive for the
  // same effective state; restart only when something really changed.
  if (lastKey && sameKey(lastKey, key)) return;

  const canvas = canvasRef.value;
  if (!canvas) return;

  cleanupAnimation?.();
  cleanupAnimation = null;

  const { state, size, speed, paused, color, dots, dotSize, opts: optsOverride, frame: customFrame } = props;

  const dpr = Math.min(2, (typeof devicePixelRatio !== 'undefined' && devicePixelRatio) || 1);
  canvas.width = Math.round(size * dpr);
  canvas.height = Math.round(size * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  lastKey = key;

  const { mode, speed: baseSpeed, opts: presetOpts } = resolvePreset(state, size);
  // `dots` rescales every count knob of the resolved preset with the same
  // sqrt-paired scaler the presets themselves use, so density changes keep
  // the mode's balance. resolvePreset caches — never mutate its result.
  let opts = dots !== 1 ? scaleCounts(presetOpts, Math.max(0.1, dots)) : presetOpts;
  if (dotSize !== 1) opts = scaleRadii(opts, Math.max(0.1, dotSize));
  // raw overrides land last, over everything the preset and multipliers set
  if (optsOverride) opts = { ...opts, ...optsOverride };
  const frameFn = customFrame ?? MODE_FRAMES[mode];
  const tint = parseTint(color);
  const effSpeed = baseSpeed * speed;
  const isDark = dark.value;

  const frame = (tSec: number) => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    paintFrame(ctx, frameFn(size, tSec, opts), isDark, tint);
  };

  // reduced motion → one static, deterministic frame
  if (reduced.value) {
    frame(0.6);
    return;
  }

  let raf = 0;
  let running = false;
  const loop = () => {
    frame((performance.now() / 1000) * effSpeed);
    if (running) raf = requestAnimationFrame(loop);
  };
  const start = () => {
    if (running || paused) return;
    running = true;
    raf = requestAnimationFrame(loop);
  };
  const stop = () => {
    running = false;
    cancelAnimationFrame(raf);
  };

  // draw at least one frame even when paused/offscreen
  frame((performance.now() / 1000) * effSpeed);

  // pause offscreen + on hidden tabs — free when not visible
  let visible = true;
  const io =
    typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting;
          if (visible && document.visibilityState !== 'hidden') start();
          else stop();
        })
      : null;
  io?.observe(canvas);
  const onVis = () => {
    if (document.visibilityState === 'hidden') stop();
    else if (visible) start();
  };
  document.addEventListener('visibilitychange', onVis);
  if (!io) start();

  cleanupAnimation = () => {
    stop();
    io?.disconnect();
    document.removeEventListener('visibilitychange', onVis);
  };
}

watch(
  [
    () => props.state,
    () => props.size,
    () => dark.value,
    () => props.speed,
    () => props.paused,
    () => reduced.value,
    () => props.color,
    () => props.dots,
    () => props.dotSize,
    () => optsKey.value,
    () => props.frame
  ],
  setupAnimation,
  { flush: 'post' }
);

onMounted(setupAnimation);

// ─── Gravity ─────────────────────────────────────────────────────────────

let detachGravity: (() => void) | null = null;

function syncGravity(): void {
  detachGravity?.();
  detachGravity = null;
  const canvas = canvasRef.value;
  const gravity = props.gravity;
  if (!canvas || !gravity) return;
  detachGravity = attachGravity(canvas, gravity === true ? true : gravity);
}

watch(gravityKey, syncGravity, { flush: 'post' });
onMounted(syncGravity);

onBeforeUnmount(() => {
  cleanupAnimation?.();
  cleanupAnimation = null;
  detachGravity?.();
  detachGravity = null;
});
</script>

<template>
  <canvas ref="canvasRef" role="img" :aria-label="resolvedLabel" :style="canvasStyle" />
</template>
