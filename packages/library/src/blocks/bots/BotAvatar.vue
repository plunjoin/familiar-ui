<script setup lang="ts">
/* BotAvatar.vue — the Vue 3 port of bot-avatars v0.2.2 (MIT, Jakub Antalik).

   The engine under ./engine is the upstream pure-TypeScript 2D-canvas
   renderer, copied unchanged apart from its type module. This wrapper owns
   what the official React wrapper owns: prop defaults, colour derivation,
   the per-instance seed, the shared animation loop, viewport/tab pausing,
   pointer play, reduced motion, the material-bake gating, and the canvas
   overscan that keeps hops and flips from being clipped. */

import {
  computed,
  onMounted,
  onUnmounted,
  onUpdated,
  ref,
  useId,
  watch,
  type CSSProperties,
} from 'vue';
import type { BotAvatarProps } from './types';
import type { BotAvatarEyes, BotAvatarShading, BotAvatarState } from './engine/types';
import { botAvatarPresets, stateLabels } from './engine/presets';
import { SHAPE_PATHS, SHAPE_PARTS } from './engine/shapes';
import { autoInk, richer, shade } from './engine/color';
import { Sim, restPose } from './engine/engine';
import { draw, LIGHT_DEFAULTS, OVERSCAN, RISE, type DrawConfig } from './engine/draw';
import {
  bakesPending,
  hurry,
  onLanded,
  stockLights,
  takeMissed,
  warmPlastic,
  type FurStyle,
} from './engine/plastic';
import { subscribe, pointer } from './engine/ticker';

defineOptions({ name: 'BotAvatar' });

/* A 0–1 seed from the instance id, so two avatars side by side never blink
   in step unless asked to. (Vue's useId is stable across SSR and client.) */
function hashSeed(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : 1));

const pathCache = new Map<string, Path2D>();
function bodyPath(d: string): Path2D {
  let p = pathCache.get(d);
  if (!p) {
    p = new Path2D(d);
    pathCache.set(d, p);
  }
  return p;
}

/* the thin parts one piece per subpath, so each rounds on its own */
const partsCache = new Map<string, Path2D[]>();
function partPaths(d: string): Path2D[] {
  let p = partsCache.get(d);
  if (!p) {
    p = d
      .split(/(?=M)/)
      .filter((s) => s.trim())
      .map((s) => new Path2D(s));
    partsCache.set(d, p);
  }
  return p;
}

/* the longest an avatar waits for its material before it is shown anyway */
const SHOW_WITHIN = 4000;
/* the avatars waiting to be shown, each with whether it is ready: they are
   shown together, once all are and no bake is under way */
const waiters = new Map<object, { ready: () => boolean; show: () => void }>();
function showReady() {
  if (bakesPending()) return;
  for (const w of waiters.values()) if (!w.ready()) return;
  const all = [...waiters.values()];
  waiters.clear();
  for (const w of all) w.show();
}

const reducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const props = withDefaults(defineProps<BotAvatarProps>(), {
  type: 'clover',
  state: 'default',
  size: 64,
  speed: 1,
  paused: false,
  shading: 'fabric',
  eyes: 'default',
  hat: 'none',
  glasses: 'none',
  headphones: false,
  bowTie: false,
  scarf: false,
  accessoryColor: '#27272b',
  depth: 0.65,
  roundness: 1,
  furLength: 1,
  furDensity: 1.6,
  furFuzz: 0.9,
  furClumps: 0.4,
  furCurl: 0.7,
  furGravity: 0.9,
  interactive: true,
  turn: 1,
  theme: 'auto',
  whirl: 0,
  whirlSize: 1,
  whirlWidth: 1,
  whirlLength: 1,
  whirlTilt: 1,
  jumpHeight: 26,
  jumpTime: 0.68,
  jumpStretch: 1,
  jumpSpin: 1,
  jumpLean: 6,
  jumpEvery: 8,
  jumpLand: 0,
  jumpSquash: 1.15,
  jumpSquashTime: 0.37,
  jumpSquashEase: 'pulse',
  jumpGroundTime: 0.11,
  jumpGroundEase: 'pulse',
  jumpRiseTime: 0.33,
  jumpRiseEase: 'pulse',
  jumpClickSquashTime: 0.24,
});

/* ── derived look ──────────────────────────────────────────────────── */

const preset = computed(() => botAvatarPresets[props.type] ?? botAvatarPresets.clover);
const faceKind = computed(() => props.face ?? preset.value.face);
const picked = computed(() => props.color ?? preset.value.color);
/* the type's own brightness and saturation where the props leave them out */
const brightness = computed(() => props.brightness ?? preset.value.brightness ?? 1);
const saturation = computed(() => props.saturation ?? preset.value.saturation ?? 1.5);
/* past 1.5 the colour itself is as saturated as it goes for most of the
   palette: the rest deepens it and makes the light keep more of it */
const vivid = computed(() => clamp(saturation.value, 1.5, 2.5) - 1.5);
const body = computed(() =>
  richer(
    brightness.value === 1 && saturation.value === 1
      ? picked.value
      : shade(
          picked.value,
          (Math.min(2, Math.max(0, brightness.value)) - 1) * 0.35,
          (Math.min(1.5, Math.max(0, saturation.value)) - 1) * 0.5
        ),
    vivid.value
  )
);
const inkColor = computed(() => props.ink ?? autoInk(body.value));
const instanceId = useId();
const seedValue = computed(() => Math.min(1, Math.max(0, props.seed ?? hashSeed(instanceId))));
const stateKey = computed<BotAvatarState>(() => (props.state in stateLabels ? props.state : 'default'));
const frozen = computed(() => props.paused || !(props.speed > 0));
const shadingMode = computed<BotAvatarShading>(() => {
  /* A bare `shading` attribute arrives as '' because the prop is
     String|Boolean in Vue; the official `shading` boolean means crisp. */
  const s: unknown = props.shading;
  return s === true || s === '' ? 'crisp' : s === false ? 'flat' : (s as BotAvatarShading);
});
/* A custom outline replaces the type's (and its thin parts); the material
   caches are keyed by the outline itself, so two avatars with the same
   path share one bake and a changed path never reuses the old one. */
const customPath = computed(() => (typeof props.path === 'string' && props.path.trim() ? props.path.trim() : null));
const outlineKey = computed(() =>
  customPath.value ? `path:${hashSeed(customPath.value)}:${customPath.value.length}` : props.type
);
/* the light a material looks its best in, where a prop leaves it */
const lit = computed(() => LIGHT_DEFAULTS[shadingMode.value === 'fabric' ? 'fabric' : 'other']);
/* the pile's style, rounded so a slider does not bake a pile per pixel */
const q = (v: number, lo: number, hi: number) => Math.round(clamp(v, lo, hi) * 20) / 20;
const fur = computed<FurStyle>(() => ({
  length: q(props.furLength, 0.3, 2.5),
  density: q(props.furDensity, 0.3, 2),
  fuzz: q(props.furFuzz, 0, 1),
  clumps: q(props.furClumps, 0, 1),
  curl: q(props.furCurl, 0, 1),
  gravity: q(props.furGravity, 0, 1),
}));
const furId = computed(
  () => `${fur.value.length},${fur.value.density},${fur.value.fuzz},${fur.value.clumps},${fur.value.curl},${fur.value.gravity}`
);
/* these shadings wear the baked form (plastic.ts): they wait for it, then show */
const material = computed(() =>
  ['plastic', 'fabric', 'metal', 'glass', 'jelly', 'neon'].includes(shadingMode.value)
);
const lookKey = computed(() => `${shadingMode.value}|${outlineKey.value}|${props.size}`);
const isInteractive = computed(() => props.interactive && !props.pose);
const ariaLabel = computed(() => props.ariaLabel ?? `${preset.value.label} bot, ${stateLabels[stateKey.value]}`);

/* ── the sim and the draw config, held across renders ──────────────── */

const canvasEl = ref<HTMLCanvasElement | null>(null);
const shown = ref(!material.value);

let sim: Sim | null = null;
let cfg: DrawConfig | null = null;
let cssSize = 0;
let stillPaint: (() => void) | null = null;
let waitingOff: (() => void) | null = null;
let showPaint: (() => void) | null = null;
let watchOff: (() => void) | null = null;
let holdingOff: (() => void) | null = null;
let ready = false;
const me = {};

/* paint the current pose, sizing the backing store to the element */
function paint() {
  const canvas = canvasEl.value;
  const c = cfg;
  if (!canvas || !c || !c.path) return;
  /* a hidden ancestor measures 0: keep the last size rather than
     wiping the backing store */
  const px = canvas.clientWidth / OVERSCAN || cssSize || (typeof props.size === 'number' ? props.size : 64);
  if (!px) return;
  const dpr = Math.min(2, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1);
  const want = Math.round(px * OVERSCAN * dpr);
  if (canvas.width !== want || canvas.height !== want) {
    canvas.width = want;
    canvas.height = want;
  }
  cssSize = px;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.dpr = dpr;
  c.time = typeof performance === 'object' && performance.now ? performance.now() : Date.now();
  /* a held pose: the state's rest with the head turned as given — the
     body seen from any side, with nothing of a hop or a glance in it */
  const held = props.pose;
  const rest0 = restPose(stateKey.value);
  const pose = held
    ? { ...rest0, yaw: held.yaw ?? 0, pitch: held.pitch ?? rest0.pitch, roll: held.roll ?? rest0.roll }
    : sim
      ? sim.pose
      : rest0;
  draw(ctx, px, pose, c);
}

/* A still avatar's pile bakes on idle time like any other (made at once
   it would hold the page): while it draws a stand-in it is drawn again
   each time a bake lands, until a draw needs none — no animation frame
   will come to show it. */
function stopWaiting() {
  if (waitingOff) waitingOff();
  waitingOff = null;
}
function settle(paintNow: () => void) {
  takeMissed();
  paintNow();
  if (!takeMissed()) stopWaiting();
  else if (!waitingOff)
    waitingOff = onLanded(() => {
      const p = stillPaint;
      if (canvasEl.value && p) settle(p);
      else stopWaiting();
    });
}

/* An avatar in a baked material is not shown until it can be drawn in
   it: no flat stand-in first and the fur a few seconds later. It waits
   with its bakes hurried (see plastic.ts), drawn again as each lands,
   and comes in once it needs no stand-in and no bake is still under way
   — so a page of them comes in at once — or after SHOW_WITHIN at most. */
function stopWatch() {
  if (watchOff) watchOff();
  watchOff = null;
}
function showWhenBaked(paintNow: () => void) {
  showPaint = paintNow;
  takeMissed();
  paintNow();
  ready = !takeMissed();
  if (ready && !bakesPending()) {
    showReady();
    return;
  }
  if (!watchOff)
    watchOff = onLanded(() => {
      const p = showPaint;
      if (canvasEl.value && p && !shown.value) showWhenBaked(p);
      else stopWatch();
      showReady();
    });
}

/* the waiting room for this instance, and its bakes' hurry flag */
let gateOpen = false;
let gateTimer: ReturnType<typeof setTimeout> | null = null;
function openGate() {
  if (gateOpen) return;
  gateOpen = true;
  waiters.set(me, {
    ready: () => ready,
    show: () => {
      shown.value = true;
    },
  });
  showReady();
  hurry(true);
  gateTimer = setTimeout(() => {
    shown.value = true;
  }, SHOW_WITHIN);
}
function closeGate() {
  if (!gateOpen) return;
  gateOpen = false;
  hurry(false);
  if (gateTimer !== null) {
    clearTimeout(gateTimer);
    gateTimer = null;
  }
  stopWatch();
  waiters.delete(me);
  showReady();
}
watch(shown, (v) => {
  if (v) closeGate();
});

/* the material's bakes, queued now */
function warm() {
  if (!material.value || !cfg?.path) return;
  const path = cfg.path;
  const dev =
    (typeof props.size === 'number' ? props.size : 64) *
    Math.min(2, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1);
  const lightAt = cfg.light ?? 295;
  const a = (lightAt * Math.PI) / 180;
  const b = ((props.backLight ?? 0) * Math.PI) / 180;
  const lights = stockLights(Math.sin(a), -Math.cos(a));
  if (props.backLight !== undefined) [lights.bx, lights.by] = [Math.sin(b), -Math.cos(b)];
  if (props.lightFront !== undefined) lights.front = (Math.min(85, Math.max(0, props.lightFront)) * Math.PI) / 180;
  warmPlastic(outlineKey.value, path, dev, props.depth, shadingMode.value === 'fabric', fur.value, lightAt, lights);
}

let warmCancel: (() => void) | null = null;
function cancelWarm() {
  if (warmCancel) {
    warmCancel();
    warmCancel = null;
  }
}
function scheduleWarm() {
  if (!material.value || !cfg?.path) return;
  cancelWarm();
  const hasRic = typeof requestIdleCallback === 'function';
  const ric = (hasRic ? requestIdleCallback : (fn: () => void) => setTimeout(fn, 1)) as (fn: () => void) => number;
  const id = ric(warm);
  warmCancel =
    hasRic && typeof cancelIdleCallback === 'function'
      ? () => cancelIdleCallback(id)
      : () => clearTimeout(id);
}

/* Shown, a new shape, material or size keeps the picture it has until
   the new one is made (its bakes hurried), rather than standing in with
   the flat look meanwhile. The pile's style and light are not held: a
   slider dragged through them draws as it goes. */
let lastLook: string | null = null;
function hold() {
  warm();
  if (!bakesPending()) return;
  hurry(true);
  const release = () => {
    if (!holdingOff) return;
    holdingOff();
    applyFrame();
  };
  const off = onLanded(() => {
    if (!bakesPending()) release();
  });
  const t = setTimeout(release, SHOW_WITHIN);
  holdingOff = () => {
    off();
    clearTimeout(t);
    hurry(false);
    holdingOff = null;
  };
}

/* the surface: an ancestor's say, else the system's */
function resolveTheme(el: HTMLElement | null): 'dark' | 'light' {
  if (props.theme !== 'auto') return props.theme;
  const host = el?.closest('[data-theme], .dark, .light') as HTMLElement | null;
  if (host) {
    const v = host.getAttribute('data-theme');
    if (v === 'dark' || v === 'light') return v;
    if (host.classList.contains('dark')) return 'dark';
    if (host.classList.contains('light')) return 'light';
  }
  return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

/* One pass over the current props: rebuild the draw config, steer the sim,
   resolve the material waits, and paint — the Vue equivalent of the React
   wrapper's render + useLayoutEffect. Runs on mount and after every
   component update. */
function applyFrame() {
  const custom = customPath.value;
  const mode = shadingMode.value;

  cfg = {
    path:
      typeof Path2D === 'undefined'
        ? (null as unknown as Path2D)
        : bodyPath(custom ?? SHAPE_PATHS[props.type] ?? SHAPE_PATHS.clover),
    face: faceKind.value,
    faceX: preset.value.faceX,
    faceY: preset.value.faceY,
    faceScale: preset.value.faceScale,
    eyes: props.eyes as BotAvatarEyes,
    color: body.value,
    ink: inkColor.value,
    shading: mode,
    shadow: clamp(props.shadow ?? lit.value.shadow, 0, 2),
    highlight: clamp(props.highlight ?? lit.value.highlight, 0, 2),
    depth: clamp(props.depth, 0.2, 2),
    roundness: clamp(props.roundness, 0, 1),
    fur: fur.value,
    vivid: vivid.value,
    backLight: props.backLight,
    lightFront: props.lightFront,
    shine: props.shine,
    sheen: props.sheen,
    backSoftness: props.backSoftness,
    light: props.light ?? lit.value.light,
    rim: clamp(props.rim ?? lit.value.rim, 0, 2),
    spread: clamp(props.spread ?? lit.value.spread, 0.4, 2.5),
    typeKey: outlineKey.value,
    still: frozen.value || reducedMotion(),
    furOnIdle: true,
    whirl: {
      strength: clamp(props.whirl, 0, 2),
      size: clamp(props.whirlSize, 0.6, 1.6),
      width: clamp(props.whirlWidth, 0.4, 2),
      length: clamp(props.whirlLength, 0.4, 1.6),
      tilt: clamp(props.whirlTilt, 0.5, 1.8),
    },
    parts:
      typeof Path2D !== 'undefined' && !custom && SHAPE_PARTS[props.type]
        ? partPaths(SHAPE_PARTS[props.type] as string)
        : undefined,
    wear: {
      hat: props.hat,
      glasses: props.glasses,
      headphones: props.headphones,
      bowTie: props.bowTie,
      scarf: props.scarf,
      color: props.accessoryColor,
      fabric: mode === 'fabric',
    },
  };

  if (!sim) sim = new Sim(seedValue.value, stateKey.value);
  else sim.setState(stateKey.value);
  sim.setTurn(clamp(props.turn, 0, 2));
  if (shown.value && material.value && lastLook !== null && lastLook !== lookKey.value && !holdingOff) hold();
  lastLook = lookKey.value;
  sim.setJump({
    height: props.jumpHeight,
    time: Math.max(0.2, props.jumpTime),
    stretch: props.jumpStretch,
    spin: Math.max(0, Math.round(props.jumpSpin)),
    lean: props.jumpLean,
    every: props.jumpEvery,
    land: props.jumpLand,
    squash: props.jumpSquash,
    squashTime: Math.max(0.05, props.jumpSquashTime),
    squashEase: props.jumpSquashEase,
    groundTime: Math.max(0, props.jumpGroundTime),
    groundEase: props.jumpGroundEase,
    riseTime: Math.max(0.05, props.jumpRiseTime),
    riseEase: props.jumpRiseEase,
    clickSquashTime: Math.max(0.05, props.jumpClickSquashTime),
  });
  if (holdingOff) return;

  if (reducedMotion()) {
    /* the still pose of the state, no loop */
    const still = () => {
      const canvas = canvasEl.value;
      if (!canvas || !cfg || !cfg.path) return;
      const px = canvas.clientWidth / OVERSCAN || cssSize || (typeof props.size === 'number' ? props.size : 64);
      if (!px) return;
      cssSize = px;
      const dpr = Math.min(2, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1);
      canvas.width = canvas.height = Math.round(px * OVERSCAN * dpr);
      const ctx = canvas.getContext('2d');
      if (ctx && cfg) {
        cfg.theme = resolveTheme(canvas);
        cfg.dpr = dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        draw(ctx, px, restPose(stateKey.value), cfg);
      }
    };
    stillPaint = still;
    if (shown.value) settle(still);
    else showWhenBaked(still);
    return;
  }

  /* the surface's theme, read once per render rather than per frame */
  if (cfg) cfg.theme = resolveTheme(canvasEl.value);
  if (!shown.value) {
    stillPaint = frozen.value ? paint : null;
    showWhenBaked(paint);
  } else if (frozen.value) {
    stillPaint = paint;
    settle(paint);
  } else {
    stillPaint = null;
    stopWaiting();
    paint();
  }
}

/* ── the shared loop: only while visible, animated and not reduced ──── */

let loopUnsub: (() => void) | null = null;
let loopObserver: IntersectionObserver | null = null;
function stopLoop() {
  if (loopUnsub) loopUnsub();
  loopUnsub = null;
  if (loopObserver) loopObserver.disconnect();
  loopObserver = null;
}
function startLoop() {
  stopLoop();
  if (frozen.value || reducedMotion()) return;
  const canvas = canvasEl.value;
  if (!canvas) return;
  /* how far the pointer's pull reaches, in head widths */
  const REACH = 3;
  const tick = (dt: number) => {
    const s = sim;
    if (!s) return;
    if (isInteractive.value && !Number.isNaN(pointer.x)) {
      const r = canvas.getBoundingClientRect();
      const box = r.width / OVERSCAN || 1;
      const dx = (pointer.x - (r.left + r.width / 2)) / box;
      const dy = (pointer.y - (r.top + r.height / 2 + RISE * box)) / box;
      const d = Math.hypot(dx, dy);
      /* full pull up close, gone by REACH */
      const strength = d < 1 ? 1 : d > REACH ? 0 : 1 - (d - 1) / (REACH - 1);
      s.setPointer(dx / Math.max(1, d), dy / Math.max(1, d), strength);
    } else s.setPointer(0, 0, 0);
    s.update(dt * props.speed);
    /* not drawn while it waits to be shown: the frames go to its bakes */
    if (shown.value && !holdingOff) paint();
  };
  const run = () => {
    if (!loopUnsub) loopUnsub = subscribe(tick);
  };
  const stop = () => {
    if (loopUnsub) {
      loopUnsub();
      loopUnsub = null;
    }
  };
  if (typeof IntersectionObserver === 'function') {
    loopObserver = new IntersectionObserver((entries) => {
      const onScreen = entries[0]?.isIntersecting ?? true;
      if (onScreen) run();
      else stop();
    });
    loopObserver.observe(canvas);
  } else run();
}
watch(frozen, () => startLoop());

/* ── mount / update / unmount ──────────────────────────────────────── */

onMounted(() => {
  applyFrame();
  if (!shown.value) openGate();
  scheduleWarm();
  startLoop();
});
onUpdated(applyFrame);
onUnmounted(() => {
  closeGate();
  stopWaiting();
  stopWatch();
  if (holdingOff) holdingOff();
  stopLoop();
  cancelWarm();
});

/* plastic bakes its form per type; start that on idle time at mount so
   the first frames do not stand in with the smooth look for long */
watch(
  [shadingMode, outlineKey, () => props.size, () => props.depth, furId, () => props.light, () => props.backLight, () => props.lightFront],
  () => scheduleWarm()
);

function handleClick() {
  if (props.interactive && !frozen.value && !props.pose) sim?.poke();
}

/* The canvas overscans its box (see draw.ts) and pulls itself back in
   with negative margins, so it lays out at `size` and still has room to
   hop and flip. `max-width: none` restores that intent where a host
   stylesheet caps canvas width. */
const canvasStyle = computed<CSSProperties>(() => {
  const size = props.size;
  const dim = typeof size === 'number' ? `${size * OVERSCAN}px` : `calc(${size} * ${OVERSCAN})`;
  const pull = (k: number) => (typeof size === 'number' ? `${-size * k}px` : `calc(${size} * ${-k})`);
  const side = (OVERSCAN - 1) / 2;
  return {
    display: 'inline-block',
    verticalAlign: 'middle',
    width: dim,
    height: dim,
    marginLeft: pull(side),
    marginRight: pull(side),
    marginTop: pull(side + RISE),
    marginBottom: pull(side - RISE),
    flex: 'none',
    maxWidth: 'none',
    opacity: shown.value ? 1 : 0,
    transition: 'opacity 0.3s ease-out',
  };
});

/* The official React component forwards its ref to the <canvas>. In Vue
   the component's `$el` is the canvas too; `canvas` is exposed for a
   template ref that reads naturally. */
defineExpose({ canvas: canvasEl });
</script>

<template>
  <canvas
    ref="canvasEl"
    class="ba"
    :data-bot-avatar="props.type"
    :data-face="faceKind"
    :data-state="stateKey"
    role="img"
    :aria-label="ariaLabel"
    :style="canvasStyle"
    @click="handleClick"
  />
</template>
