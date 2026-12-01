<script setup lang="ts">
/**
 * HeroField — the animated backdrop of the docs hero.
 *
 * It owns one canvas, one clock and one pointer, and cycles the motifs from
 * `motifs.ts` through them with a cross-fade. The component is decorative:
 * the canvas is `aria-hidden`, the current motif's name is announced in
 * text beside it, and the whole thing holds still under reduced motion.
 *
 * Cost control follows the library's own components: the loop pauses when
 * the canvas scrolls out of view or the tab is hidden, and the render
 * resolution is capped rather than following the device pixel ratio fully.
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { MOTIFS, drawBackdrop, type Motif, type MotifPalette } from './motifs'

const props = withDefaults(
  defineProps<{
    /** How long a motif holds before the showreel moves on, in ms. */
    interval?: number
    /** Length of the cross-fade between two motifs, in ms. */
    fade?: number
  }>(),
  { interval: 5200, fade: 900 },
)

const emit = defineEmits<{ change: [index: number, motif: Motif] }>()

const canvasRef = ref<HTMLCanvasElement | null>(null)
const index = ref(0)

const current = computed(() => MOTIFS[index.value] ?? MOTIFS[0])

/** Dark-mode and light-mode palettes, matching the docs tokens. */
const DARK_PALETTE: MotifPalette = {
  ink: [242, 242, 239],
  accent: [184, 233, 134],
  muted: [154, 154, 162],
  line: [58, 58, 65],
}
const LIGHT_PALETTE: MotifPalette = {
  ink: [28, 28, 30],
  accent: [63, 114, 38],
  muted: [99, 99, 106],
  line: [217, 216, 210],
}

let palette: MotifPalette = DARK_PALETTE
let themeObserver: MutationObserver | null = null

function resolvePalette(): MotifPalette {
  return document.documentElement.dataset.theme === 'light' ? LIGHT_PALETTE : DARK_PALETTE
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/* ── Render loop ────────────────────────────────────────────────────────── */

let ctx: CanvasRenderingContext2D | null = null
/** Offscreen buffer each motif is painted into before being composited. */
let buffer: HTMLCanvasElement | null = null
let bufferCtx: CanvasRenderingContext2D | null = null

let raf = 0
let running = false
let destroyed = false

let width = 0
let height = 0
let dpr = 1

/** Seconds since the showreel started. */
let clock = 0
let lastTick = 0
/** Seconds since the current motif became active. */
let motifTime = 0
/** Seconds the outgoing motif has been running, kept so it does not jump. */
let outgoingTime = 0
/** 0 = previous motif fully visible, 1 = current motif fully visible. */
let blend = 1
/** The motif fading out, while `blend` moves from 0 to 1. */
let outgoing: Motif | null = null

let pointer = { x: 0, y: 0, active: false }

const MAX_DPR = 1.75

function syncSize(): void {
  const canvas = canvasRef.value
  if (!canvas) return
  const dprCap = Math.min(window.devicePixelRatio || 1, MAX_DPR)
  const nextWidth = Math.max(2, Math.round(canvas.clientWidth * dprCap))
  const nextHeight = Math.max(2, Math.round(canvas.clientHeight * dprCap))
  if (canvas.width !== nextWidth || canvas.height !== nextHeight) {
    canvas.width = nextWidth
    canvas.height = nextHeight
  }
  width = canvas.clientWidth
  height = canvas.clientHeight
  dpr = dprCap

  if (!buffer) buffer = document.createElement('canvas')
  const bufferWidth = Math.max(2, Math.round(width * dpr))
  const bufferHeight = Math.max(2, Math.round(height * dpr))
  if (buffer.width !== bufferWidth || buffer.height !== bufferHeight) {
    buffer.width = bufferWidth
    buffer.height = bufferHeight
  }
  bufferCtx = buffer.getContext('2d')
  ctx?.setTransform(dpr, 0, 0, dpr, 0, 0)
}

/**
 * Paint one motif into the offscreen buffer, then composite it onto the
 * stage at `alpha`. Each motif gets a clean buffer so the cross-fade is a
 * true dissolve rather than two scenes fighting over the same pixels.
 */
function composite(motif: Motif, time: number, alpha: number): void {
  if (!ctx || !buffer || !bufferCtx) return
  bufferCtx.setTransform(dpr, 0, 0, dpr, 0, 0)
  bufferCtx.clearRect(0, 0, width, height)
  motif.draw({ ctx: bufferCtx, width, height, time, palette, pointer })
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.drawImage(buffer, 0, 0, width, height)
  ctx.restore()
}

function draw(): void {
  if (!ctx) return
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, width, height)

  drawBackdrop(ctx, width, height, clock, palette)

  if (outgoing && blend < 1) {
    composite(outgoing, outgoingTime, 1 - blend)
  }
  composite(current.value, motifTime, blend)
}

function frame(now: number): void {
  if (destroyed) return
  raf = requestAnimationFrame(frame)

  const delta = Math.min((now - lastTick) / 1000, 1 / 20)
  lastTick = now
  clock += delta
  motifTime += delta
  if (outgoing) outgoingTime += delta

  const fadeSeconds = props.fade / 1000
  if (outgoing) {
    blend = Math.min(1, blend + delta / fadeSeconds)
    if (blend >= 1) {
      outgoing = null
      blend = 1
    }
  }

  draw()
}

function start(): void {
  if (destroyed || running) return
  running = true
  lastTick = performance.now()
  raf = requestAnimationFrame(frame)
}

function stop(): void {
  running = false
  cancelAnimationFrame(raf)
  raf = 0
}

/** Move to the next motif, fading the current one out. */
function advance(): void {
  if (destroyed) return
  outgoing = current.value
  outgoingTime = motifTime
  blend = 0
  index.value = (index.value + 1) % MOTIFS.length
  motifTime = 0
  emit('change', index.value, current.value)
}

let timer = 0
function schedule(): void {
  window.clearInterval(timer)
  timer = window.setInterval(() => {
    if (!running) return
    advance()
  }, props.interval)
}

/* ── Pointer ────────────────────────────────────────────────────────────── */

function onPointerMove(event: PointerEvent): void {
  const canvas = canvasRef.value
  if (!canvas) return
  const rect = canvas.getBoundingClientRect()
  if (!rect.width || !rect.height) return
  pointer = {
    x: ((event.clientX - rect.left) / rect.width) * 2 - 1,
    y: ((event.clientY - rect.top) / rect.height) * 2 - 1,
    active: true,
  }
}

function onPointerLeave(): void {
  pointer = { x: 0, y: 0, active: false }
}

/* ── Lifecycle ──────────────────────────────────────────────────────────── */

let resizeObserver: ResizeObserver | null = null
let intersectionObserver: IntersectionObserver | null = null
let onVisibility: (() => void) | null = null

onMounted(() => {
  const canvas = canvasRef.value
  if (!canvas) return
  ctx = canvas.getContext('2d')
  if (!ctx) return

  palette = resolvePalette()
  syncSize()

  // The theme can flip at any moment (the header toggles it with a reveal),
  // so follow the attribute rather than sampling once.
  themeObserver = new MutationObserver(() => {
    palette = resolvePalette()
    draw()
  })
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

  resizeObserver = new ResizeObserver(() => {
    syncSize()
    draw()
  })
  resizeObserver.observe(canvas)

  canvas.addEventListener('pointermove', onPointerMove)
  canvas.addEventListener('pointerleave', onPointerLeave)

  if (prefersReducedMotion()) {
    // One static frame: the first motif, fully resolved, no loop at all.
    draw()
    return
  }

  intersectionObserver = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && document.visibilityState !== 'hidden') start()
    else stop()
  })
  intersectionObserver.observe(canvas)

  onVisibility = () => {
    if (document.visibilityState === 'hidden') stop()
    else start()
  }
  document.addEventListener('visibilitychange', onVisibility)

  start()
  schedule()
})

onBeforeUnmount(() => {
  destroyed = true
  stop()
  window.clearInterval(timer)
  resizeObserver?.disconnect()
  intersectionObserver?.disconnect()
  themeObserver?.disconnect()
  if (onVisibility) document.removeEventListener('visibilitychange', onVisibility)
  canvasRef.value?.removeEventListener('pointermove', onPointerMove)
  canvasRef.value?.removeEventListener('pointerleave', onPointerLeave)
})

const label = computed(() => current.value.label)
const detail = computed(() => current.value.detail)

defineExpose({ label, detail, index })
</script>

<template>
  <div class="hero-field">
    <canvas ref="canvasRef" class="hero-field-canvas" aria-hidden="true"></canvas>
    <p class="hero-field-caption">
      <span class="hero-field-caption-name">{{ label }}</span>
      <span class="hero-field-caption-detail">{{ detail }}</span>
    </p>
  </div>
</template>

<style scoped>
.hero-field {
  position: relative;
  width: 100%;
  height: 100%;
}

.hero-field-canvas {
  width: 100%;
  height: 100%;
  /* The canvas paints its own soft edges; a mask keeps the square buffer
     from showing its corners against the panel background. */
  -webkit-mask-image: radial-gradient(ellipse 82% 82% at 50% 50%, #000 62%, transparent 100%);
  mask-image: radial-gradient(ellipse 82% 82% at 50% 50%, #000 62%, transparent 100%);
}

.hero-field-caption {
  position: absolute;
  left: var(--space-4);
  bottom: var(--space-4);
  display: flex;
  align-items: baseline;
  gap: var(--space-2);
  margin: 0;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: 999px;
  background: color-mix(in srgb, var(--color-surface) 72%, transparent);
  backdrop-filter: blur(8px);
  font-family: var(--font-mono);
  font-size: 11px;
  line-height: 1.4;
  pointer-events: none;
}

.hero-field-caption-name { color: var(--color-text); }
.hero-field-caption-detail { color: var(--color-text-muted); }
</style>
