<script setup lang="ts">
/* Image Studio's melt form: two image cards that run molten where they touch.
 * The pair is draggable — pull the cards apart and the goo releases, push them
 * together and the seam marbles. `overlap` is the rest distance; dragging
 * emits a new one through `update:overlap`, so `v-model:overlap` works.
 *
 * The cards are only layout + alt text: their pixels are painted by the shared
 * MeltSurface so the crisp faces and the molten layer can be masked apart. */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  IMAGE_MELT_DEFAULTS,
  geomKey,
  proximityTarget,
  readGeom,
  type CardGeom,
  type ImageMeltOptions,
} from '../../../internal/melt/engine'
import MeltSurface from '../../../internal/melt/MeltSurface.vue'

defineOptions({ name: 'ImageStudioMelt' })

const props = withDefaults(
  defineProps<{
    /** Left card (the "before" picture). */
    srcA?: string
    /** Right card (the "after" picture). */
    srcB?: string
    /** Alt text for the right card. The left one is decorative. */
    alt?: string
    /** Corner radius of both cards, px. */
    corner?: number
    /** Rest overlap, px. Negative leaves a gap. */
    overlap?: number
    /** Goo / marble tuning. */
    opts?: ImageMeltOptions
    /** Reduced motion: no easing, no spring. */
    still?: boolean
    /** Accessible name of the drag surface. */
    label?: string
  }>(),
  {
    srcA: '',
    srcB: '',
    alt: '',
    corner: 20,
    overlap: 24,
    opts: () => ({}),
    still: false,
    label: 'Image melt',
  },
)

const emit = defineEmits<{
  'update:overlap': [value: number]
}>()

/* The furthest the cards may be pulled apart (they stay in frame) and pushed
 * together (a third of each card still shows). */
const MIN = -48
const MAX = 80
const KEY_STEP = 8

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

const meltOpts = computed<Required<ImageMeltOptions>>(() => ({
  ...IMAGE_MELT_DEFAULTS,
  ...props.opts,
}))

const rootEl = ref<HTMLDivElement | null>(null)
const cardAEl = ref<HTMLDivElement | null>(null)
const cardBEl = ref<HTMLDivElement | null>(null)

const size = ref({ w: 320, h: 240 })
const geoms = ref<{ a: CardGeom; b: CardGeom } | null>(null)
const prox = ref(0)
const live = ref(clamp(props.overlap, MIN, MAX))

/* The overlap the pair is easing toward. Pointer drags and keys move it; the
 * prop moves it from outside. `live` is what the layout actually shows. */
let target = live.value
let velocity = 0
let dragging = false
let drag: { x: number; start: number } | null = null

let raf = 0
let last = 0
let keyRef = ''

function measureSize(): void {
  const el = rootEl.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  if (rect.width > 0 && rect.height > 0) size.value = { w: rect.width, h: rect.height }
}

function tick(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now

  const root = rootEl.value
  const aEl = cardAEl.value
  const bEl = cardBEl.value
  if (root && aEl && bEl) {
    const a = readGeom(root, aEl)
    const b = readGeom(root, bEl)
    const key = `${geomKey(a)}|${geomKey(b)}`
    if (key !== keyRef) {
      keyRef = key
      geoms.value = { a, b }
    }
    const contact = proximityTarget(a, b, meltOpts.value)
    if (props.still) {
      prox.value = contact
    } else {
      prox.value += (contact - prox.value) * (1 - Math.exp(-14 * dt))
      if (Math.abs(prox.value - contact) < 0.004) prox.value = contact
    }
  }

  if (!dragging) {
    if (props.still) {
      live.value = target
      velocity = 0
    } else {
      /* Firm enough to land without a wobble; the pair is heavy, not jelly. */
      velocity += ((target - live.value) * 260 - velocity * 26) * dt
      live.value += velocity * dt
      if (Math.abs(live.value - target) < 0.05 && Math.abs(velocity) < 0.2) {
        live.value = target
        velocity = 0
      }
    }
  }

  raf = requestAnimationFrame(tick)
}

function start(): void {
  cancelAnimationFrame(raf)
  keyRef = ''
  last = performance.now()
  raf = requestAnimationFrame(tick)
}

function stop(): void {
  cancelAnimationFrame(raf)
  raf = 0
}

/* ── drag / keys ──────────────────────────────────────────────────────── */
function moveTo(value: number): void {
  target = clamp(value, MIN, MAX)
  velocity = 0
  live.value = target
}

function commit(): void {
  emit('update:overlap', Math.round(target))
}

function onPointerDown(event: PointerEvent): void {
  if (event.button !== 0 && event.pointerType === 'mouse') return
  const el = event.currentTarget as HTMLElement
  try {
    el.setPointerCapture(event.pointerId)
  } catch {
    /* a scripted pointer */
  }
  dragging = true
  drag = { x: event.clientX, start: live.value }
  velocity = 0
}

function onPointerMove(event: PointerEvent): void {
  if (!dragging || !drag) return
  moveTo(drag.start - (event.clientX - drag.x))
}

function onPointerUp(event: PointerEvent): void {
  if (!dragging) return
  dragging = false
  drag = null
  try {
    ;(event.currentTarget as HTMLElement).releasePointerCapture(event.pointerId)
  } catch {
    /* never captured */
  }
  commit()
}

function onPointerCancel(): void {
  dragging = false
  drag = null
}

function onKeydown(event: KeyboardEvent): void {
  const base = target
  let next: number | null = null
  if (event.key === 'ArrowLeft') next = clamp(base - KEY_STEP, MIN, MAX)
  else if (event.key === 'ArrowRight') next = clamp(base + KEY_STEP, MIN, MAX)
  else if (event.key === 'Home') next = MIN
  else if (event.key === 'End') next = MAX
  if (next === null) return
  event.preventDefault()
  target = next
  velocity = 0
  if (props.still) live.value = target
  commit()
}

/* ── lifecycle ────────────────────────────────────────────────────────── */
let ro: ResizeObserver | null = null
let io: IntersectionObserver | null = null

watch(
  () => props.overlap,
  (value) => {
    if (dragging) return
    target = clamp(Number(value), MIN, MAX)
    if (props.still) {
      live.value = target
      velocity = 0
    }
  },
)

onMounted(() => {
  measureSize()
  if (typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(measureSize)
    if (rootEl.value) ro.observe(rootEl.value)
  }
  // Start immediately: the first paint must not wait for an observer tick, and
  // a hidden document (headless, background tab) suspends rAF on its own.
  start()
  if (typeof IntersectionObserver !== 'undefined' && rootEl.value) {
    io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) start()
        else if (document.visibilityState === 'visible') stop()
      },
      { rootMargin: '64px' },
    )
    io.observe(rootEl.value)
  }
})

onBeforeUnmount(() => {
  stop()
  ro?.disconnect()
  ro = null
  io?.disconnect()
  io = null
})
</script>

<template>
  <div
    ref="rootEl"
    class="fv-ims-melt"
    role="slider"
    tabindex="0"
    :aria-label="label"
    :aria-valuemin="MIN"
    :aria-valuemax="MAX"
    :aria-valuenow="Math.round(live)"
    :aria-valuetext="`${Math.round(live)}px overlap`"
    :data-held="dragging ? 'true' : undefined"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerCancel"
    @keydown="onKeydown"
  >
    <div class="fv-ims-melt-pair">
      <div
        ref="cardAEl"
        class="fv-ims-melt-card"
        :style="{ borderRadius: `${corner}px`, transform: `translateX(${live / 2}px)` }"
      >
        <img v-if="srcA" :src="srcA" alt="" draggable="false" />
      </div>
      <div
        ref="cardBEl"
        class="fv-ims-melt-card"
        :style="{ borderRadius: `${corner}px`, transform: `translateX(${-live / 2}px)` }"
      >
        <img v-if="srcB" :src="srcB" :alt="alt" draggable="false" />
      </div>
    </div>

    <MeltSurface
      v-if="geoms && srcA && srcB"
      :a="geoms.a"
      :b="geoms.b"
      :src-a="srcA"
      :src-b="srcB"
      :opts="meltOpts"
      :prox="prox"
      :width="size.w"
      :height="size.h"
    />
  </div>
</template>
