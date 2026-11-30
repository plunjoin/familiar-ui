<script setup lang="ts">
import {
  computed,
  inject,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  watch,
} from 'vue'
import { gooeyKey } from './context'
import {
  measureRadius,
  normalizeRadius,
  offsetTo,
  roundedRectPath,
  type BlobBox,
} from './engine/geometry'
import {
  EVOLVE_DEFAULTS,
  OBSERVED_DEFAULTS,
  type BlendConfig,
  type EvolveOptions,
  type ItemDynamics,
  type ObservedOptions,
} from './engine/observer'
import { easingFunction, resolveTransition } from './engine/spring'
import { IMAGE_MELT_DEFAULTS } from '../../internal/melt/engine'
import ImageMeltItem from './ImageMeltItem.vue'
import type {
  BendTuning,
  DissolveOptions,
  LiquidItemProps,
  MorphTuning,
} from './types'

defineOptions({ name: 'LiquidItem' })

const props = withDefaults(defineProps<LiquidItemProps>(), {
  effect: 'morph',
  x: 0,
  y: 0,
  scale: 1,
  transition: 'smooth',
  delay: 0,
  observe: false,
})

/** The melt branch is architecturally different: nothing registers with the
 *  ObserveEngine — the group's ImageMeltLayer paints the pair. */
const isMelt = computed(() => props.effect === 'melt')

const meltOpts = computed(() => {
  const { src, ...tuning } = props.melt ?? {}
  void src
  return { ...IMAGE_MELT_DEFAULTS, ...tuning }
})

const ctx = inject(gooeyKey)
if (!ctx) throw new Error('<LiquidItem> must be rendered inside a <Liquid> group.')

// ---------------------------------------------------------------------------
// Tuning mapping (ported from LiquidItem.tsx)
// ---------------------------------------------------------------------------

/** Damping ratio from a 0..1 bounciness knob. 0.5 lands exactly on the tuned
 *  defaults' ratio (≈0.45); 0 is critically damped; 1 is very springy. */
function zeta(bounce: number): number {
  return Math.max(0.12, 1 - 1.1 * Math.min(1, Math.max(0, bounce)))
}

function mapMorphSprings(t: MorphTuning | undefined): EvolveOptions {
  const s = Math.max(0.25, t?.speed ?? 1)
  const k = zeta(t?.bounce ?? 0.5) / zeta(0.5)
  return {
    massStiffness: EVOLVE_DEFAULTS.massStiffness * s * s,
    massDamping: EVOLVE_DEFAULTS.massDamping * s * k,
    sizeStiffness: EVOLVE_DEFAULTS.sizeStiffness * s * s,
    sizeDamping: EVOLVE_DEFAULTS.sizeDamping * s * k,
    radiusStiffness: EVOLVE_DEFAULTS.radiusStiffness * s * s,
    radiusDamping: EVOLVE_DEFAULTS.radiusDamping * s,
    cornerDuration: EVOLVE_DEFAULTS.cornerDuration / s,
    contentBlur: t?.contentBlur ?? EVOLVE_DEFAULTS.contentBlur,
  }
}

function mapDissolve(d: boolean | number): DissolveOptions {
  const k = typeof d === 'number' ? Math.min(1, Math.max(0, d)) : 1
  return {
    warp: 26,
    blur: 8,
    mix: 0.7,
    gravity: 60,
    taper: 1,
    warpFreq: 1.7,
    flowSpeed: 22,
    detail: 2,
    zone: 18,
    range: 49,
    releaseMs: 110,
    strength: k,
  }
}

function mapBend(t: BendTuning | undefined): ObservedOptions {
  // Bend hugs the element tightly — the bow, not a lag, supplies the motion.
  const stiffness = OBSERVED_DEFAULTS.stiffness * Math.pow(10, 0.5)
  return {
    stiffness,
    damping: OBSERVED_DEFAULTS.damping * Math.sqrt(stiffness / OBSERVED_DEFAULTS.stiffness),
    bend: Math.min(1, Math.max(0, t?.vertical ?? 0.6)),
    bendX: Math.min(1, Math.max(0, t?.horizontal ?? 0.35)),
    ...t?.advanced,
  }
}

// ---------------------------------------------------------------------------
// Derived mode / engine options
// ---------------------------------------------------------------------------

const contactBlur = computed<DissolveOptions | undefined>(() => {
  const d = props.dissolve
  if (d === undefined || d === false) return undefined
  // Bend deforms the silhouette by velocity; a contact melt would fight the
  // bow, so upstream silently drops it for bend.
  if (props.effect === 'bend') return undefined
  return typeof d === 'object' ? { ...mapDissolve(true), ...d } : mapDissolve(d)
})

const evolveOptions = computed<EvolveOptions | undefined>(() => {
  if (props.effect !== 'morph' || !props.morph?.shape) return undefined
  return { ...mapMorphSprings(props.morph), ...props.morph?.advanced?.evolve }
})

const followOptions = computed<ObservedOptions | undefined>(() => {
  if (props.effect === 'bend') return mapBend(props.bend)
  return undefined
})

const dynamics = computed<ItemDynamics | undefined>(() => {
  const evolve = !!evolveOptions.value
  const follow = !!followOptions.value
  if (!evolve && !follow) return undefined
  return {
    evolve,
    follow,
    evolveOpts: { ...EVOLVE_DEFAULTS, ...(evolveOptions.value ?? {}) },
    followOpts: { ...OBSERVED_DEFAULTS, ...(followOptions.value ?? {}) },
  }
})

// Mirrored items are driven by x/y/scale. Observed items (shape physics,
// dissolve, bend, or explicit `observe`) are measured every frame.
const isObserved = computed(
  () =>
    props.observe ||
    props.effect === 'bend' ||
    (props.effect === 'morph' && (!!props.morph?.shape || !!contactBlur.value)),
)

// Only morph items consume the advanced blob knobs (upstream's bend branch
// drops them).
const blobInset = computed(() =>
  props.effect === 'morph' ? props.morph?.advanced?.blobInset : undefined,
)
const bridgeGrow = computed(() =>
  props.effect === 'morph' ? props.morph?.advanced?.bridgeGrow : undefined,
)

const radiusKey = computed(() => (props.radius == null ? '' : JSON.stringify(props.radius)))

const blendKey = computed(() => {
  const o = contactBlur.value
  if (!o) return ''
  return (
    `${o.blur ?? 8}/${o.warp ?? 26}/${o.pull ?? 4}/${o.range ?? 'auto'}/` +
    `${o.zone ?? 'auto'}/${o.mix ?? 0}/${o.gravity ?? 60}/${o.taper ?? 1}/` +
    `${o.warpFreq ?? 1.7}/${o.flowSpeed ?? 22}/${o.warpStyle ?? 'fractalNoise'}/` +
    `${o.detail ?? 2}/${o.surface ?? 'liquid'}/` +
    `${(o.seamBlur ?? 1) > 0 ? 'seam' : 'noseam'}`
  )
})

const effectKey = computed(() => {
  const parts: string[] = [props.effect]
  if (evolveOptions.value) parts.push(JSON.stringify(evolveOptions.value))
  if (followOptions.value) parts.push(JSON.stringify(followOptions.value))
  return parts.join('|')
})

// ---------------------------------------------------------------------------
// Reduced motion + transition resolution
// ---------------------------------------------------------------------------

const reducedMotion = shallowRef(
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false,
)
let mq: MediaQueryList | null = null
const onMqChange = (e: MediaQueryListEvent) => {
  reducedMotion.value = e.matches
}

const resolvedTransition = computed(() => resolveTransition(props.transition, reducedMotion.value))

// ---------------------------------------------------------------------------
// DOM refs + blob portal
// ---------------------------------------------------------------------------

const SVG_NS = 'http://www.w3.org/2000/svg'
const hostEl = shallowRef<HTMLDivElement | null>(null)
const blobEl = shallowRef<SVGGraphicsElement | null>(null)
const meltHostEl = shallowRef<SVGGElement | null>(null)

type BlobKind = 'none' | 'observed-rect' | 'mirrored-rect' | 'mirrored-path'
const blobKind = shallowRef<BlobKind>('none')

const hostStyle = computed(() =>
  isObserved.value
    ? { display: 'contents' }
    : { display: 'inline-block', willChange: 'transform' },
)

/** Measured border-radius per corner + wrapper position (mirrored mode). */
const box = shallowRef<BlobBox | null>(null)

function sameBox(a: BlobBox | null, b: BlobBox): boolean {
  return (
    !!a &&
    a.x === b.x &&
    a.y === b.y &&
    a.w === b.w &&
    a.h === b.h &&
    a.r.every((v, i) => v === b.r[i])
  )
}

function measureMirror(): void {
  if (isObserved.value) return
  const el = hostEl.value
  const group = ctx!.getGroup()
  if (!el || !group) return
  const base = offsetTo(el, group)
  const w = el.offsetWidth
  const h = el.offsetHeight
  const target = (el.firstElementChild as HTMLElement | null) ?? el
  const r =
    props.radius != null ? normalizeRadius(props.radius) : measureRadius(target, w, h)
  const next: BlobBox = { x: base.x, y: base.y, w, h, r }
  if (!sameBox(box.value, next)) box.value = next
}

function desiredBlobKind(): BlobKind {
  if (isObserved.value) return 'observed-rect'
  const b = box.value
  if (!b) return 'none'
  const [tl, tr, br, bl] = b.r
  return tl === tr && tr === br && br === bl ? 'mirrored-rect' : 'mirrored-path'
}

function createBlob(kind: Exclude<BlobKind, 'none'>): SVGGraphicsElement {
  const el = document.createElementNS(SVG_NS, kind === 'mirrored-path' ? 'path' : 'rect') as SVGElement
  el.style.willChange = 'transform'
  el.style.transformBox = 'fill-box'
  el.style.transformOrigin = 'center'
  if (kind === 'observed-rect') {
    el.setAttribute('x', '0')
    el.setAttribute('y', '0')
    el.setAttribute('width', '0')
    el.setAttribute('height', '0')
  }
  return el as SVGGraphicsElement
}

function updateMirroredBlob(el: SVGGraphicsElement, b: BlobBox): void {
  const [tl, tr, br, bl] = b.r
  if (tl === tr && tr === br && br === bl) {
    // Clamp to min(w,h)/2: SVG clamps rx and ry independently, so a large
    // radius on a wide short box would degenerate into an ellipse.
    const rx = Math.max(0, Math.min(tl, Math.min(b.w, b.h) / 2))
    el.setAttribute('x', String(b.x))
    el.setAttribute('y', String(b.y))
    el.setAttribute('width', String(b.w))
    el.setAttribute('height', String(b.h))
    el.setAttribute('rx', String(rx))
  } else {
    el.setAttribute('d', roundedRectPath(b.x, b.y, b.w, b.h, b.r))
  }
}

function removeBlobElement(): void {
  blobEl.value?.remove()
  blobEl.value = null
  blobKind.value = 'none'
}

function ensureBlob(): void {
  const kind = desiredBlobKind()
  if (kind === 'none') {
    removeBlobElement()
    return
  }
  const target = ctx!.portal.value
  if (!target) return

  let el = blobEl.value
  if (!el || blobKind.value !== kind) {
    el?.remove()
    el = createBlob(kind)
    blobEl.value = el
    blobKind.value = kind
    target.appendChild(el)
    if (!isObserved.value) catchUpBlob()
  } else if (el.parentNode !== target) {
    target.appendChild(el)
  }
  if (!isObserved.value && box.value) updateMirroredBlob(el, box.value)
}

function ensureMeltHost(): SVGGElement | null {
  if (meltHostEl.value) return meltHostEl.value
  const target = ctx!.meltPortal.value
  if (!target) return null
  const g = document.createElementNS(SVG_NS, 'g')
  g.setAttribute('opacity', '0')
  target.appendChild(g)
  meltHostEl.value = g
  return g
}

function removeMeltHost(): void {
  meltHostEl.value?.remove()
  meltHostEl.value = null
}

// ---------------------------------------------------------------------------
// Mirrored motion: one JS clock writes the wrapper and the blob together, so
// a main-thread stall can never tear the content away from its liquid.
// ---------------------------------------------------------------------------

const cur = shallowRef<{ x: number; y: number; s: number } | null>(null)
let rafId = 0

function formatTransform(px: number, py: number, ps: number): string {
  return `translate(${px}px, ${py}px)` + (ps !== 1 ? ` scale(${ps})` : '')
}

function catchUpBlob(): void {
  if (!blobEl.value) return
  const c = cur.value ?? { x: props.x, y: props.y, s: props.scale }
  blobEl.value.style.transform = formatTransform(c.x, c.y, c.s)
}

function writeTransform(px: number, py: number, ps: number): void {
  if (isObserved.value) return
  const t = formatTransform(px, py, ps)
  if (hostEl.value) hostEl.value.style.transform = t
  if (blobEl.value) blobEl.value.style.transform = t
}

function cancelMirrorRaf(): void {
  if (rafId) cancelAnimationFrame(rafId)
  rafId = 0
}

function animateTo(tx: number, ty: number, ts: number): void {
  cancelMirrorRaf()
  const from = cur.value
  const { duration, easing } = resolvedTransition.value
  if (!from || duration <= 0 || (from.x === tx && from.y === ty && from.s === ts)) {
    cur.value = { x: tx, y: ty, s: ts }
    writeTransform(tx, ty, ts)
    return
  }
  const f = { ...from }
  const ease = easingFunction(easing)
  const start = performance.now() + props.delay
  const tick = (now: number) => {
    const p = Math.min(1, Math.max(0, (now - start) / duration))
    const e = ease(p)
    const cx = f.x + (tx - f.x) * e
    const cy = f.y + (ty - f.y) * e
    const cs = f.s + (ts - f.s) * e
    cur.value = { x: cx, y: cy, s: cs }
    writeTransform(cx, cy, cs)
    if (p < 1) rafId = requestAnimationFrame(tick)
    else rafId = 0
  }
  rafId = requestAnimationFrame(tick)
}

watch(
  [
    () => props.x,
    () => props.y,
    () => props.scale,
    () => resolvedTransition.value.duration,
    () => resolvedTransition.value.easing,
    () => props.delay,
    isObserved,
  ],
  () => {
    cancelMirrorRaf()
    if (isObserved.value) return
    animateTo(props.x, props.y, props.scale)
  },
  { immediate: true, flush: 'post' },
)

// ---------------------------------------------------------------------------
// Observed registration (measurement engine)
// ---------------------------------------------------------------------------

let unregisterEngineItem: (() => void) | null = null
let liveBlend: BlendConfig | null = null

function teardownEngineItem(): void {
  if (unregisterEngineItem) {
    unregisterEngineItem()
    unregisterEngineItem = null
  }
  liveBlend = null
}

function registerObserved(): void {
  if (!isObserved.value) return
  const host = hostEl.value
  const blob = blobEl.value
  const target = (host?.firstElementChild as HTMLElement | null) ?? null
  if (!host || !blob || !target || blobKind.value !== 'observed-rect') return

  const o = contactBlur.value
  let blend: BlendConfig | undefined
  if (o) {
    const melt = ensureMeltHost()
    if (!melt) return
    blend = {
      host: melt,
      blur: o.blur ?? 8,
      warp: o.warp ?? 26,
      pull: o.pull ?? 4,
      range: o.range,
      zone: o.zone,
      mix: o.mix ?? 0,
      gravity: o.gravity ?? 60,
      taper: o.taper ?? 1,
      warpFreq: o.warpFreq ?? 1.7,
      flowSpeed: o.flowSpeed ?? 22,
      warpStyle: o.warpStyle ?? 'fractalNoise',
      detail: o.detail ?? 2,
      active: o.active !== false,
      releaseMs: o.releaseMs ?? 240,
      fadeMs: o.fadeMs,
      strength: o.strength ?? 1,
      sink: o.sink,
      surface: o.surface,
      seamBlur: o.seamBlur,
    }
    liveBlend = blend
  }

  unregisterEngineItem = ctx!.engine.add({
    target,
    blob: blob as SVGRectElement,
    radius: props.radius == null ? undefined : normalizeRadius(props.radius)[0],
    blobInset: blobInset.value,
    bridgeGrow: bridgeGrow.value,
    blend,
    dynamics: dynamics.value,
  })
}

/** Single reconciliation pass for mode / tuning / portal changes. */
function syncAll(): void {
  teardownEngineItem()
  if (isObserved.value) {
    if (hostEl.value) hostEl.value.style.transform = ''
    ensureBlob()
    registerObserved()
  } else {
    cancelMirrorRaf()
    measureMirror()
    ensureBlob()
    const c = cur.value
    if (c) writeTransform(c.x, c.y, c.s)
  }
  if (!contactBlur.value) removeMeltHost()
}

watch(
  [
    isObserved,
    radiusKey,
    blendKey,
    effectKey,
    blobInset,
    bridgeGrow,
    () => ctx!.portal.value,
    () => ctx!.meltPortal.value,
    () => ctx!.getGroup(),
  ],
  syncAll,
  { immediate: true, flush: 'post' },
)

watch(
  box,
  () => {
    if (!isObserved.value) ensureBlob()
  },
  { flush: 'post' },
)

// `active` / `releaseMs` / `fadeMs` / `strength` / `sink` / `seamBlur` mutate
// the live blend config so a drag release or slider change never tears down
// the melt's SVG structure.
watch(
  () => [
    contactBlur.value?.active,
    contactBlur.value?.releaseMs,
    contactBlur.value?.fadeMs,
    contactBlur.value?.strength,
    contactBlur.value?.sink,
    contactBlur.value?.seamBlur,
  ],
  () => {
    const b = liveBlend
    if (!b) return
    const o = contactBlur.value
    b.active = o?.active !== false
    b.releaseMs = o?.releaseMs ?? 240
    b.fadeMs = o?.fadeMs
    b.strength = o?.strength ?? 1
    b.sink = o?.sink
    b.seamBlur = o?.seamBlur
    ctx!.engine.wake()
  },
  { flush: 'post' },
)

// ---------------------------------------------------------------------------
// Lifecycle
// ---------------------------------------------------------------------------

let mirrorRO: ResizeObserver | null = null
let observedGroup: Element | null = null

// The group ref is set after its children mount, so mirror measurements can
// find it null during setup. Re-measure when it arrives, and keep observing it
// for container resizes (position-only moves don't fire the item's own RO).
watch(
  () => ctx!.getGroup(),
  group => {
    if (group && mirrorRO && observedGroup !== group) {
      mirrorRO.observe(group)
      observedGroup = group
    }
    if (!isObserved.value) {
      measureMirror()
      ensureBlob()
    }
  },
  { flush: 'post' },
)

onMounted(() => {
  const el = hostEl.value
  if (el) {
    mirrorRO = new ResizeObserver(() => {
      measureMirror()
      if (!isObserved.value) ensureBlob()
    })
    mirrorRO.observe(el)
  }
  const group = ctx!.getGroup()
  if (group) {
    mirrorRO?.observe(group)
    observedGroup = group
  }

  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    reducedMotion.value = mq.matches
    mq.addEventListener('change', onMqChange)
  }

  syncAll()
})

onBeforeUnmount(() => {
  cancelMirrorRaf()
  mirrorRO?.disconnect()
  mirrorRO = null
  observedGroup = null
  teardownEngineItem()
  blobEl.value?.remove()
  blobEl.value = null
  blobKind.value = 'none'
  removeMeltHost()
  mq?.removeEventListener('change', onMqChange)
  mq = null
  if (hostEl.value) hostEl.value.style.transform = ''
})
</script>

<template>
  <ImageMeltItem v-if="isMelt" :src="melt?.src" :opts="meltOpts">
    <slot />
  </ImageMeltItem>
  <div v-else ref="hostEl" :style="hostStyle">
    <slot />
  </div>
</template>
