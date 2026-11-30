<script setup lang="ts">
/* ══ Image Studio — five forms of one image component ═══════════════════
 *
 *   shimmer    Image shimmer. A 300×300 stage holding a 220px white/dark
 *              tile with a quiet prism of blue, lilac and peach crossing
 *              its face, a hairline rim catching the band as it passes and
 *              two slow blooms drifting underneath. No button, no picture.
 *
 *   generate   Generate. A 270×330 card with a pill in the middle. Press it
 *              and the picture arrives the way a generated image does: a few
 *              glassy masses first, the blur letting go on a slow curve while
 *              a liquid ripple stills, and the halftone grain arriving last.
 *              The count in the corner keeps its own, uneven time.
 *
 *   compare    Image compare. A 270×360 frame with one picture, two states of
 *              it, and a line to drag across. The knob is exactly where the
 *              finger is; the ends follow on an under-damped spring, so a hard
 *              swing bows the line and the cut beneath it. Flick it and it
 *              glides to the edge you threw it at.
 *
 *   melt       Two images whose surfaces run molten where they touch. Drag
 *              the pair apart and the goo releases; push them together and
 *              the seam marbles. `v-model:overlap` carries the contact.
 *
 *   generation Image Generation, the WebGL form. A three.js shader generates
 *              a pixel mosaic, reveals an image out of the cells, holds it and
 *              fades back. Its whole prop/event/handle surface is available
 *              through the `generation` object and the component ref.
 *
 * They were separate image blocks. They share one root, one palette and
 * one corner here; pick a form with `variant`.
 */
import {
  computed,
  defineAsyncComponent,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  useId,
  watch,
  type CSSProperties,
} from 'vue'
import MeltStage from './MeltStage.vue'
import { ensureImageStudioStyles } from './studio-styles'
import type {
  ImageGenerationCycleEvent,
  ImageGenerationHandle,
  ImageGenerationRegenerateOptions,
  ImageGenerationRevealOptions,
} from './generation/types'
import type {
  ImageStudioChange,
  ImageStudioComplete,
  ImageStudioHandle,
  ImageStudioPhase,
  ImageStudioProps,
  ImageStudioVariant,
} from './studio-types'

defineOptions({ name: 'ImageStudio' })
ensureImageStudioStyles()

const props = withDefaults(defineProps<ImageStudioProps>(), {
  variant: 'shimmer',
  corner: 20,
  theme: 'auto',
  compareLabel: 'Image compare',
  speed: 50,
  src: '',
  beforeSrc: '',
  alt: 'Generated image',
  pace: 5,
  ripple: 50,
  autoplay: false,
  generateLabel: 'Generate',
  labels: true,
  compare: 50,
  beforeLabel: 'Before',
  afterLabel: 'After',
  overlap: 24,
  melt: () => ({}),
})

const emit = defineEmits<{
  generate: []
  progress: [value: number]
  complete: [event: ImageStudioComplete]
  phase: [phase: ImageStudioPhase]
  'update:compare': [value: number]
  'update:overlap': [value: number]
  change: [event: ImageStudioChange]
  cycle: [event: ImageGenerationCycleEvent]
}>()

/* The WebGL form is the heavy one (three.js + the shader engine). It loads
 * only when the `generation` variant actually mounts, so the three DOM forms
 * stay a small, dependency-free chunk. */
const ImageGeneration = defineAsyncComponent(() => import('./generation/ImageGeneration.vue'))

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (a: number, b: number, v: number) => {
  const u = clamp((v - a) / (b - a), 0, 1)
  return u * u * (3 - 2 * u)
}
const toLength = (value: number | string) =>
  typeof value === 'number' ? `${value}px` : value

/* ── the print's paper, as a luminance. Contrast turns about the paper,
 *    not mid-grey, so the ground holds and the ink deepens. ───────────── */
const PAPER = 0.9

/* ── the count keeps its own time ─────────────────────────────────────
 * A number climbing at one steady rate reads as a timer, not as work. The
 * count runs on a re-rolled curve: quick start, slow stretch, burst, stall,
 * burst, then a crawl through the last tenth. Knots are (time, value) and
 * both rise, so the number can never go backwards. */
type Knot = [number, number]
const rand = (a: number, b: number) => a + Math.random() * (b - a)
const knots = (): Knot[] => [
  [0, 0],
  [rand(0.1, 0.16), rand(0.1, 0.16)],
  [rand(0.32, 0.38), rand(0.22, 0.3)],
  [rand(0.44, 0.49), rand(0.5, 0.6)],
  [rand(0.56, 0.61), rand(0.62, 0.68)],
  [rand(0.68, 0.72), rand(0.84, 0.88)],
  [1, 1],
]
const along = (ks: Knot[], t: number) => {
  for (let i = 1; i < ks.length; i++) {
    const [t0, v0] = ks[i - 1]
    const [t1, v1] = ks[i]
    if (t > t1) continue
    const u = clamp((t - t0) / (t1 - t0), 0, 1)
    return mix(v0, v1, mix(u, u * u * (3 - 2 * u), 0.5))
  }
  return 1
}

/* ── elements, size and motion preference ─────────────────────────────── */
const rootEl = ref<HTMLElement | null>(null)
const cardEl = ref<HTMLElement | null>(null)
const generationEl = ref<ImageGenerationHandle | null>(null)
const size = ref({ w: 270, h: 360 })
const still = ref(false)

function readStill(): void {
  if (typeof window === 'undefined') return
  still.value = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}
readStill()

let resizeObserver: ResizeObserver | null = null
let motionQuery: MediaQueryList | null = null

function measure(): void {
  const el = cardEl.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  if (rect.width > 0 && rect.height > 0) size.value = { w: rect.width, h: rect.height }
}

/* ── the form's natural size ──────────────────────────────────────────── */
const DEFAULT_SIZE: Record<ImageStudioVariant, [number, number]> = {
  shimmer: [300, 300],
  generate: [270, 330],
  compare: [270, 360],
  melt: [320, 240],
  generation: [336, 240],
}
const dims = computed(() => {
  const [w, h] = DEFAULT_SIZE[props.variant] ?? DEFAULT_SIZE.shimmer
  return { w: props.width ?? w, h: props.height ?? h }
})
const radius = computed(() => clamp(props.corner, 0, 40))

const rootStyle = computed(() => {
  const shimmer = Math.max(0.8, 4.4 - (clamp(props.speed, 0, 100) / 100) * 4)
  const style: Record<string, string> = {
    '--ims-dur': `${shimmer.toFixed(2)}s`,
    '--ims-radius': `${radius.value}px`,
  }
  const palette = props.palette
  if (palette?.ink) style['--ims-ink'] = palette.ink
  if (palette?.slab) style['--ims-slab'] = palette.slab
  if (palette?.accent) style['--ims-accent'] = palette.accent
  /* The WebGL form sizes itself to the child card, so the wrapper stays auto. */
  if (props.variant !== 'generation') {
    style.width = toLength(dims.value.w)
    style.height = toLength(dims.value.h)
  }
  return style
})

const cardStyle = computed<CSSProperties>(() => ({
  borderRadius: `${radius.value}px`,
}))

const generationCardStyle = computed<CSSProperties>(() => ({
  width: toLength(dims.value.w),
  height: toLength(dims.value.h),
  borderRadius: `${radius.value}px`,
}))

const themeAttr = computed(() => (props.theme === 'auto' ? undefined : props.theme))
const rootRole = computed(() => {
  if (props.variant === 'shimmer') return 'img'
  if (props.variant === 'generate') return 'group'
  return undefined
})
const rootLabel = computed(() => {
  if (props.ariaLabel) return props.ariaLabel
  return props.variant === 'shimmer' ? 'Image loading' : 'Image generation'
})
const beforeTagOpacity = computed(() => clamp((p.value - 0.14) * 4, 0, 1))
const afterTagOpacity = computed(() => clamp((0.86 - p.value) * 4, 0, 1))

/* ══ generate ═══════════════════════════════════════════════════════════ */
const phase = ref<ImageStudioPhase>('idle')
const t = ref(0)
const held = ref(false)
const curve = ref<Knot[]>(knots())
let runFrame = 0
let holdTimer = 0

const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
const filterId = `fv-ims-filter-${uid}`

function setPhase(next: ImageStudioPhase): void {
  if (phase.value === next) return
  phase.value = next
  emit('phase', next)
}

function stopRun(): void {
  if (runFrame) cancelAnimationFrame(runFrame)
  runFrame = 0
  window.clearTimeout(holdTimer)
  holdTimer = 0
}

function start(): void {
  if (props.variant !== 'generate' || !props.src || phase.value === 'generating') return
  stopRun()
  held.value = false
  emit('generate')
  curve.value = knots()
  t.value = 0
  setPhase('generating')

  const total = still.value ? 400 : Math.max(2, props.pace) * 1000
  const began = performance.now()
  let origin = 0
  const tick = (now: number) => {
    if (!origin) origin = now
    const v = Math.min(1, (now - origin) / total)
    t.value = v
    if (v < 1) {
      runFrame = requestAnimationFrame(tick)
      return
    }
    runFrame = 0
    t.value = 1
    held.value = true
    setPhase('ready')
    emit('complete', { elapsedMs: Math.round(performance.now() - began) })
    /* 100 is held for a beat: the run ending and the pill reading "Generate"
       again on the same frame would mean nobody ever sees the count land. */
    holdTimer = window.setTimeout(() => {
      held.value = false
    }, 650)
  }
  runFrame = requestAnimationFrame(tick)
}

function reset(): void {
  if (props.variant !== 'generate') return
  stopRun()
  held.value = false
  t.value = 0
  setPhase('idle')
}

const pct = computed(() =>
  held.value ? 100 : Math.min(99, Math.floor(along(curve.value, t.value) * 100)),
)
watch(pct, (value) => {
  if (props.variant === 'generate' && (phase.value === 'generating' || held.value)) {
    emit('progress', value)
  }
})

/* ── the three windows of a run ───────────────────────────────────────── */
const haze = computed(() => smooth(0, 0.3, t.value))
const form = computed(() => smooth(0.1, 0.82, t.value))
const grain = computed(() => smooth(0.7, 1, t.value))
/* blur falls fast at first and then crawls through the small radii, which
   is where the detail actually lives */
const stdDeviation = computed(() => mix(20, 1.6, 1 - Math.pow(1 - form.value, 2.2)))
const contrast = computed(() => mix(2.4, 1, form.value))
const warp = computed(
  () => (clamp(props.ripple, 0, 100) / 100) * 32 * Math.pow(1 - smooth(0.05, 0.9, t.value), 1.5),
)
/* a slow drift in the noise so the water moves rather than distorting still */
const frequency = computed(() => 0.006 + 0.0018 * Math.sin(t.value * 4.4))
const intercept = computed(() => PAPER - PAPER * contrast.value)

const filteredStyle = computed<CSSProperties>(() => ({
  filter: `url(#${filterId})`,
  opacity: String(haze.value * mix(0.7, 1, form.value)),
  scale: String(mix(1.04, 1, smooth(0, 0.9, t.value))),
}))

const sharpStyle = computed<CSSProperties>(() => {
  if (phase.value === 'idle') return { opacity: '0' }
  if (phase.value === 'generating') {
    if (still.value) return { opacity: String(t.value) }
    return {
      opacity: String(grain.value),
      filter: `blur(${mix(1.6, 0, grain.value).toFixed(2)}px)`,
    }
  }
  return { opacity: '1' }
})

/* ══ compare ════════════════════════════════════════════════════════════ */
const p = ref(clamp(props.compare / 100, 0, 1))
const bend = ref(0)
const dragging = ref(false)
let cur = p.value
let ends = { x: p.value, v: 0 }
let target: number | null = null
let compareFrame = 0
let drag: { v: number; t: number; last: number } | null = null
let lastEmitted = Math.round(p.value * 100)

const compareActive = computed(() => props.variant === 'compare' && !!props.src && !!props.beforeSrc)

watch(p, (value) => {
  if (props.variant !== 'compare' || !compareActive.value) return
  const rounded = Math.round(value * 100)
  if (rounded === lastEmitted) return
  lastEmitted = rounded
  emit('update:compare', rounded)
})

watch(
  () => props.compare,
  (value) => {
    if (props.variant !== 'compare' || dragging.value) return
    const next = clamp(Number(value) / 100, 0, 1)
    if (!Number.isFinite(next)) return
    /* Ignore the echo of our own v-model updates: during a drag or a flick,
       the parent writes back each rounded value, and obediently gliding to
       that would cancel the flick we just threw. */
    if (Math.round(next * 100) === lastEmitted) return
    if (Math.abs(next - p.value) > 0.02) glideTo(next)
    else {
      cur = next
      ends.x = next
      ends.v = 0
      bend.value = 0
      p.value = next
    }
  },
)

function compareLoop(): void {
  if (compareFrame) return
  let prev = performance.now()
  const step = (now: number) => {
    const dt = Math.min(0.033, (now - prev) / 1000)
    prev = now
    if (target !== null) {
      cur += (target - cur) * (1 - Math.pow(0.0004, dt))
      if (Math.abs(target - cur) < 0.0005) {
        cur = target
        target = null
      }
    }
    let settled = false
    if (still.value) {
      ends.x = cur
      ends.v = 0
      bend.value = 0
      settled = target === null
    } else {
      /* the jelly: a spring from the ends to the middle, damped firmly
         enough that it flexes and settles without a wobble */
      const e = ends
      e.v += ((cur - e.x) * 620 - e.v * 44) * dt
      e.x += e.v * dt
      bend.value = clamp((cur - e.x) * size.value.w * 0.5, -9, 9)
      settled = target === null && Math.abs(cur - e.x) < 0.0006 && Math.abs(e.v) < 0.002
    }
    p.value = clamp(cur, 0, 1)
    if (settled) {
      ends.x = cur
      ends.v = 0
      bend.value = 0
      compareFrame = 0
      if (!dragging.value && compareActive.value) {
        emit('change', { value: Math.round(cur * 100) })
      }
      return
    }
    compareFrame = requestAnimationFrame(step)
  }
  compareFrame = requestAnimationFrame(step)
}

function glideTo(value: number): void {
  target = clamp(value, 0, 1)
  compareLoop()
}

function place(value: number): void {
  target = null
  cur = clamp(value, 0, 1)
  p.value = cur
  compareLoop()
}

function stopCompareMotion(): void {
  if (compareFrame) cancelAnimationFrame(compareFrame)
  compareFrame = 0
  target = null
  ends = { x: cur, v: 0 }
  bend.value = 0
}

function at(clientX: number): number {
  const el = cardEl.value
  if (!el) return 0.5
  const rect = el.getBoundingClientRect()
  return clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 1)
}

function onPointerDown(event: PointerEvent): void {
  if (!compareActive.value) return
  const el = event.currentTarget as HTMLElement
  try {
    el.setPointerCapture(event.pointerId)
  } catch {
    /* a scripted pointer */
  }
  dragging.value = true
  const start = at(event.clientX)
  drag = { v: 0, t: performance.now(), last: start }
  glideTo(start)
}

function onPointerMove(event: PointerEvent): void {
  if (!dragging.value) return
  const value = at(event.clientX)
  const now = performance.now()
  if (drag) {
    drag.v = (value - drag.last) / Math.max(1, now - drag.t)
    drag.t = now
    drag.last = value
  }
  place(value)
}

function onPointerUp(event: PointerEvent): void {
  if (!dragging.value) return
  dragging.value = false
  try {
    ;(event.currentTarget as HTMLElement).releasePointerCapture(event.pointerId)
  } catch {
    /* never captured */
  }
  const last = drag
  drag = null
  /* a flick carries it to the edge it was thrown at */
  if (last && Math.abs(last.v) > 0.0025) glideTo(last.v > 0 ? 1 : 0)
  else emit('change', { value: Math.round(cur * 100) })
}

function onPointerCancel(): void {
  dragging.value = false
  drag = null
}

function onKeydown(event: KeyboardEvent): void {
  if (!compareActive.value) return
  const base = target ?? cur
  let next: number | null = null
  if (event.key === 'ArrowLeft') next = clamp(base - 0.1, 0, 1)
  else if (event.key === 'ArrowRight') next = clamp(base + 0.1, 0, 1)
  else if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = 1
  if (next === null) return
  event.preventDefault()
  glideTo(next)
}

/* ── geometry ─────────────────────────────────────────────────────────── */
const x = computed(() => p.value * size.value.w)
const top = computed(() => x.value - bend.value)
const linePath = computed(() => {
  const control = (x.value + bend.value).toFixed(2)
  const mid = (size.value.h / 2).toFixed(2)
  const end = size.value.h.toFixed(2)
  return `M ${top.value.toFixed(2)} 0 Q ${control} ${mid} ${top.value.toFixed(2)} ${end}`
})
const cutPath = computed(() => {
  const control = (x.value + bend.value).toFixed(2)
  const mid = (size.value.h / 2).toFixed(2)
  const end = size.value.h.toFixed(2)
  return `path("M 0 0 L ${top.value.toFixed(2)} 0 Q ${control} ${mid} ${top.value.toFixed(2)} ${end} L 0 ${end} Z")`
})

/* ══ WebGL form: forward the Image Generation surface ═══════════════════ */
function triggerReveal(opts?: ImageGenerationRevealOptions): void {
  generationEl.value?.triggerReveal(opts)
}
function triggerHide(): void {
  generationEl.value?.triggerHide()
}
function triggerRegenerate(opts?: ImageGenerationRegenerateOptions): void {
  generationEl.value?.triggerRegenerate(opts)
}
function isImageActive(): boolean {
  return generationEl.value?.isImageActive() ?? false
}

/* ── variant changes reset the form's own motion ──────────────────────── */
watch(
  () => props.variant,
  (next) => {
    stopRun()
    stopCompareMotion()
    held.value = false
    t.value = 0
    setPhase('idle')
    if (next === 'compare') {
      void nextTick(measure)
    }
  },
)

watch(cardEl, (el) => {
  resizeObserver?.disconnect()
  resizeObserver = null
  if (el && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(measure)
    resizeObserver.observe(el)
    measure()
  }
})

/* ── mount / unmount ──────────────────────────────────────────────────── */
onMounted(() => {
  ensureImageStudioStyles()
  measure()
  if (typeof window !== 'undefined') {
    motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null
    motionQuery?.addEventListener('change', readStill)
  }
  if (props.variant === 'generate' && props.autoplay) start()
})

onBeforeUnmount(() => {
  stopRun()
  stopCompareMotion()
  resizeObserver?.disconnect()
  resizeObserver = null
  motionQuery?.removeEventListener('change', readStill)
  motionQuery = null
})

defineExpose<ImageStudioHandle>({
  get element() {
    return rootEl.value
  },
  start,
  reset,
  isBusy: () => props.variant === 'generate' && phase.value === 'generating',
  triggerReveal,
  triggerHide,
  triggerRegenerate,
  isImageActive,
})
</script>

<template>
  <div
    ref="rootEl"
    class="fv-ims"
    :data-variant="variant"
    :data-theme="themeAttr"
    :data-phase="phase"
    :data-held="dragging ? 'true' : undefined"
    :data-count="held ? 'true' : undefined"
    :role="rootRole"
    :aria-label="rootRole ? rootLabel : undefined"
    :style="rootStyle"
  >
    <!-- ── shimmer: a tile centred in its stage ────────────────────────── -->
    <template v-if="variant === 'shimmer'">
      <div class="fv-ims-tile" :style="{ borderRadius: `${radius}px` }">
        <div class="fv-ims-shimmer">
          <span class="fv-ims-prism" />
        </div>
      </div>
    </template>

    <!-- ── generate: one card and a count ─────────────────────────────── -->
    <template v-else-if="variant === 'generate'">
      <div class="fv-ims-card" :style="cardStyle">
        <svg v-if="phase === 'generating' && !still" class="fv-ims-defs" aria-hidden="true">
          <filter
            :id="filterId"
            x="-10%"
            y="-10%"
            width="120%"
            height="120%"
            color-interpolation-filters="sRGB"
          >
            <feTurbulence
              type="fractalNoise"
              :baseFrequency="`${frequency.toFixed(4)} ${(frequency * 1.3).toFixed(4)}`"
              :numOctaves="2"
              seed="7"
              result="n"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="n"
              :scale="Number(warp.toFixed(2))"
              xChannelSelector="R"
              yChannelSelector="G"
              result="d"
            />
            <feGaussianBlur in="d" :stdDeviation="Number(stdDeviation.toFixed(2))" />
            <feComponentTransfer>
              <feFuncR
                type="linear"
                :slope="Number(contrast.toFixed(3))"
                :intercept="Number(intercept.toFixed(3))"
              />
              <feFuncG
                type="linear"
                :slope="Number(contrast.toFixed(3))"
                :intercept="Number(intercept.toFixed(3))"
              />
              <feFuncB
                type="linear"
                :slope="Number(contrast.toFixed(3))"
                :intercept="Number(intercept.toFixed(3))"
              />
            </feComponentTransfer>
          </filter>
        </svg>
        <template v-if="src">
          <img
            v-if="phase === 'generating' && !still"
            class="fv-ims-img"
            :src="src"
            alt=""
            draggable="false"
            :style="filteredStyle"
          />
          <img class="fv-ims-img" :src="src" :alt="alt" draggable="false" :style="sharpStyle" />
        </template>

        <button
          class="fv-ims-go"
          type="button"
          :disabled="!src || phase === 'generating'"
          @click="start"
        >
          {{ generateLabel }}
        </button>

        <span class="fv-ims-pct" role="status" aria-live="off">{{ pct }}%</span>
      </div>
    </template>

    <!-- ── compare: the card is the slider ────────────────────────────── -->
    <template v-else-if="variant === 'compare'">
      <div
        ref="cardEl"
        class="fv-ims-card"
        :style="cardStyle"
        :role="compareActive ? 'slider' : 'img'"
        :tabindex="compareActive ? 0 : undefined"
        :aria-label="compareActive ? compareLabel : (ariaLabel || alt)"
        :aria-valuemin="compareActive ? 0 : undefined"
        :aria-valuemax="compareActive ? 100 : undefined"
        :aria-valuenow="compareActive ? Math.round(p * 100) : undefined"
        :aria-valuetext="compareActive ? `${Math.round(p * 100)}% before` : undefined"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerCancel"
        @keydown="onKeydown"
      >
        <template v-if="src">
          <img class="fv-ims-img" :src="src" :alt="alt" draggable="false" />
          <div
            v-if="compareActive"
            class="fv-ims-before"
            :style="{ clipPath: cutPath }"
            aria-hidden="true"
          >
            <img class="fv-ims-img" :src="beforeSrc" alt="" draggable="false" />
          </div>
        </template>

        <template v-if="compareActive && labels">
          <span class="fv-ims-tag" :style="{ opacity: beforeTagOpacity }">{{ beforeLabel }}</span>
          <span class="fv-ims-tag" data-side="after" :style="{ opacity: afterTagOpacity }">
            {{ afterLabel }}
          </span>
        </template>

        <svg
          v-if="compareActive"
          class="fv-ims-line"
          :width="size.w"
          :height="size.h"
          :viewBox="`0 0 ${size.w} ${size.h}`"
          aria-hidden="true"
        >
          <path :d="linePath" />
        </svg>
        <span v-if="compareActive" class="fv-ims-grip" :style="{ left: `${x}px` }">
          <span class="fv-ims-knob">
            <svg width="16" height="10" viewBox="0 0 16 10" aria-hidden="true">
              <path
                d="M5 1 1 5l4 4M11 1l4 4-4 4"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </span>
        </span>
      </div>
    </template>

    <!-- ── melt: two cards, molten where they touch ─────────────────────── -->
    <template v-else-if="variant === 'melt'">
      <MeltStage
        :src-a="beforeSrc || src"
        :src-b="src || beforeSrc"
        :alt="alt"
        :corner="radius"
        :overlap="overlap"
        :opts="melt"
        :still="still"
        :label="ariaLabel || 'Image melt'"
        @update:overlap="emit('update:overlap', $event)"
      />
    </template>

    <!-- ── generation: the WebGL form, wrapping its own card ───────────── -->
    <template v-else>
      <ImageGeneration
        ref="generationEl"
        :theme="theme"
        :border-radius="radius"
        v-bind="generation"
        @cycle="emit('cycle', $event)"
      >
        <div class="fv-ims-gen-card" :style="generationCardStyle" />
      </ImageGeneration>
    </template>
  </div>
</template>
