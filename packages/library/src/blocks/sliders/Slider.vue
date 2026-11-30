<script setup lang="ts">
/* ══ Expressive Slider ═══════════════════════════════════════════
   One accessible range control, four readings of the same value.

   elastic — the whole pill stretches past its end and springs back.
   slosh   — the handle is rigid; the fill is a soft spring with a
             velocity-driven meniscus and coasts after release.
   wake    — each bar carries a little energy, so a fast drag leaves
             a decaying trail of taller bars behind the hand.
   liquid  — the thumb is a liquid body of its own: the SVG silhouette
             lags, stretches and trails droplets, then settles.

   All four share one value store, one pointer gesture, one keyboard
   handler and one ARIA slider. The animation loops write DOM style
   directly and park themselves at rest; Vue only re-renders when the
   rounded value or mode changes.
*/
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
  type CSSProperties,
} from 'vue'
import LiquidRoot from '../gooey/Liquid.vue'
const Liquid = LiquidRoot
import { ensureStylesInjected } from './styles'
import type {
  SliderChange,
  SliderHandle,
  SliderLiquidTuning,
  SliderMode,
  SliderProps,
} from './types'

defineOptions({ name: 'ExpressiveSlider' })

const props = withDefaults(defineProps<SliderProps>(), {
  mode: 'elastic',
  defaultValue: 62,
  label: 'Value',
  showLabel: true,
  width: 320,
  corner: 16,
  stretch: 50,
  bounce: 50,
  viscosity: 15,
  momentum: 55,
  tilt: 45,
  bars: 36,
  wake: 60,
})

const emit = defineEmits<{
  'update:modelValue': [value: number]
  change: [payload: SliderChange]
}>()

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const mode = computed<SliderMode>(() => props.mode)
const readout = ref(clamp(Math.round(props.modelValue ?? props.defaultValue), 0, 100))

function setReadout(v: number): void {
  const next = clamp(Math.round(v), 0, 100)
  if (readout.value === next) return
  readout.value = next
  // Always emit: an uncontrolled slider simply has no listener, while a
  // v-model parent must see every drag, key press and jump.
  emit('update:modelValue', next)
  emit('change', { value: next, mode: mode.value })
}

watch(
  () => props.modelValue,
  v => {
    if (typeof v !== 'number' || !Number.isFinite(v)) return
    const next = clamp(Math.round(v), 0, 100)
    if (!dragging && Math.abs(next - value) > 0.01) setValue(next, 0)
  },
)

/* ── Shared simulation state ─────────────────────────────────────────
   `value` is a plain number, not a ref: all four loops read it 60 times
   a second and write styles themselves. `readout` is the rounded ref
   that the template, ARIA and v-model consumers see. */
let dragging = false
let value = clamp(props.modelValue ?? props.defaultValue, 0, 100)
let pointerId: number | null = null
let speed = 0 // px/s, smoothed (wake)
let lastClientX = 0
let lastSampleAt = 0
let lastValueAt = 0
let handleVelocity = 0 // percent per 16.67ms frame (slosh)
let fill = value
let fillVelocity = 0
let rubber = 0 // px past an end (elastic)
let rubberVelocity = 0
let grabValue = 0 // liquid: value when the thumb was grabbed
let grabClientX = 0 // liquid: 1:1 delta drag, never an absolute jump
let energy = new Float32Array(Math.round(clamp(props.bars, 12, 64)))
let raf = 0
let frameAt = 0
let reduced = false
let mq: MediaQueryList | null = null

const trackEl = shallowRef<HTMLElement | null>(null)
const fillEl = shallowRef<HTMLElement | null>(null)
const knobEl = shallowRef<HTMLElement | null>(null)
const markEls = shallowRef<HTMLElement[]>([])
const rubberEl = shallowRef<HTMLElement | null>(null)
const liquidStageEl = shallowRef<HTMLElement | null>(null)

const barCount = computed(() => Math.round(clamp(props.bars, 12, 64)))
const trackRadius = computed(() => clamp(props.corner, 0, mode.value === 'slosh' ? 20 : 999))
const showLabel = computed(() => (props.mode === 'slosh' ? false : props.showLabel))
const labelId = `fvs-label-${Math.random().toString(36).slice(2, 9)}`

const palette = computed<CSSProperties>(() => ({
  '--fvs-ink': props.palette?.ink ?? 'var(--cd-ink, #17181a)',
  '--fvs-slab': props.palette?.slab ?? 'var(--cd-slab, #f4f4f2)',
  '--fvs-well': props.palette?.well ?? 'color-mix(in srgb, var(--fvs-ink) 11%, var(--fvs-slab))',
  '--fvs-goo': 'color-mix(in srgb, var(--fvs-ink) 30%, var(--fvs-slab))',
  '--fvs-accent': props.palette?.accent ?? 'var(--accent, #b8e986)',
  '--fvs-r': `${trackRadius.value}px`,
}))

const trackWidth = computed(() => Math.max(180, props.width))
const rootStyle = computed<CSSProperties>(() => ({
  ...palette.value,
  width: mode.value === 'wake' ? 'auto' : `min(100%, ${trackWidth.value}px)`,
}))
const liquidStageStyle = computed<CSSProperties>(() => ({
  width: `min(100%, ${trackWidth.value}px)`,
}))

const trackHeight = computed(() => (mode.value === 'wake' ? 52 : mode.value === 'elastic' ? 28 : 40))

/* `liquid` is measured in px; the other three use percentages. Normalise
   once here so all the pointer handlers keep the same 0..100 maths. */
const LIQUID_THUMB = 24
function liquidTravel(): number {
  const measured = liquidStageEl.value?.offsetWidth ?? 0
  return Math.max(1, (measured || trackWidth.value) - LIQUID_THUMB)
}
function liquidX(v: number): number {
  return (clamp(v, 0, 100) / 100) * liquidTravel()
}
function thumbTransform(): string {
  return `translate3d(${liquidX(value).toFixed(2)}px, 0, 0)`
}
/** Centre of the thumb, which is what the goo body tracks. */
function liquidTargetX(v: number): number {
  return liquidX(v) + LIQUID_THUMB / 2
}

/* ── Liquid thumb ────────────────────────────────────────────────────
   The Liquid group supplies the goo filter and shadows; the thumb's own
   silhouette, spring, stretch and droplet tail belong to this component.
   One rAF loop (the shared `tick`) advances it and parks at rest.

   Two SVG layers are created inside the group: a 24px rect (the goo body)
   and three circles that the filter strings into a trailing tongue. The
   white core above them rides the same pose, so body and core rebound as
   one liquid ball. */
const LIQUID_CORE = 18
/** Vertical centre of the 80px stage (the thumb's resting centre). */
const LIQUID_Y = 40
const liquidDiscEl = shallowRef<HTMLElement | null>(null)
const liquidBlobEl = shallowRef<SVGRectElement | null>(null)
const liquidTailEls = shallowRef<SVGCircleElement[]>([])

let blobX = 0
let blobY = LIQUID_Y
let blobVx = 0
let blobVy = 0
let tailX = 0
let tailY = LIQUID_Y
let tailVx = 0
let tailVy = 0
let tailR = 0
let tailPhase = 0
let lastBlobPaint = ''
let lastTailPaint = ''

const liquidTuning = computed<SliderLiquidTuning>(() => props.liquid ?? {})

const LIQUID_DEFAULTS = { stiffness: 380, damping: 18, stretch: 0.18, tail: 0.46, force: 0.5 }

function liquidZeta(bounce: number): number {
  return Math.max(0.12, 1 - 1.1 * clamp(bounce, 0, 1))
}

const liquidSpring = computed(() => {
  const t = liquidTuning.value
  const p = clamp(t.springiness ?? 0.5, 0, 1)
  const stiffness = LIQUID_DEFAULTS.stiffness * Math.pow(10, p - 0.5)
  const damping =
    LIQUID_DEFAULTS.damping *
    Math.sqrt(stiffness / LIQUID_DEFAULTS.stiffness) *
    (liquidZeta(t.wobble ?? 0.5) / liquidZeta(0.5))
  const advanced = t.advanced ?? {}
  return {
    stiffness: advanced.stiffness ?? stiffness,
    damping: advanced.damping ?? damping,
    stretch: advanced.stretch ?? 0.5 * clamp(t.stretch ?? 0.36, 0, 1),
    tail: advanced.tail ?? 0.8 * clamp(t.trail ?? 0.575, 0, 1),
    force: advanced.force ?? LIQUID_DEFAULTS.force,
  }
})
/* The goo silhouette sits *behind* the crisp thumb, so filling it with the
   slab colour would make the trail vanish on a matching surface. The well
   tone stays a step darker than both, in either theme. */
const liquidFill = computed(() => liquidTuning.value.fill ?? 'var(--fvs-goo)')

function ensureLiquidParts(): void {
  if (mode.value !== 'liquid') {
    liquidBlobEl.value = null
    liquidTailEls.value = []
    return
  }
  const group = liquidStageEl.value?.querySelector('svg[data-gooey-svg] g[filter]') as SVGGElement | null
  if (!group) {
    liquidBlobEl.value = null
    liquidTailEls.value = []
    return
  }
  if (liquidBlobEl.value && liquidBlobEl.value.parentNode === group) return
  const ns = 'http://www.w3.org/2000/svg'
  const tails = [0, 1, 2].map(() => {
    const circle = document.createElementNS(ns, 'circle')
    circle.setAttribute('cx', '0')
    circle.setAttribute('cy', '0')
    circle.setAttribute('r', '0')
    group.appendChild(circle)
    return circle as SVGCircleElement
  })
  const rect = document.createElementNS(ns, 'rect') as SVGRectElement
  rect.setAttribute('x', '0')
  rect.setAttribute('y', '0')
  rect.setAttribute('width', String(LIQUID_THUMB))
  rect.setAttribute('height', String(LIQUID_THUMB))
  rect.setAttribute('rx', String(LIQUID_THUMB / 2))
  rect.style.transformBox = 'fill-box'
  rect.style.transformOrigin = 'center'
  rect.style.willChange = 'transform'
  group.appendChild(rect)

  liquidTailEls.value = tails
  liquidBlobEl.value = rect
  blobX = liquidTargetX(value)
  blobY = LIQUID_Y
  blobVx = 0
  blobVy = 0
  tailX = blobX
  tailY = blobY
  tailVx = 0
  tailVy = 0
  tailR = 0
  tailPhase = 0
  lastBlobPaint = ''
  lastTailPaint = ''
}

/** Semi-implicit Euler spring over a wall-clock dt, substepped at 60Hz. */
function liquidSpringStep(
  cur: number,
  vel: number,
  target: number,
  k: number,
  c: number,
  dt: number,
): [number, number] {
  let n = Math.max(1, Math.ceil(dt * 60))
  const h = dt / n
  let p = cur
  let v = vel
  while (n-- > 0) {
    const a = k * (target - p) - c * v
    v += a * h
    p += v * h
  }
  return [p, v]
}

/** Textured end of the tail, in body-local seconds: advances the droplet
 *  spring and returns its lag behind the body centre. */
function advanceLiquidTail(dt: number): void {
  const spring = liquidSpring.value
  const speed = Math.hypot(blobVx, blobVy)
  ;[tailX, tailVx] = liquidSpringStep(tailX, tailVx, blobX, 170, 22, dt)
  ;[tailY, tailVy] = liquidSpringStep(tailY, tailVy, blobY, 170, 22, dt)

  const ux = speed > 0.001 ? blobVx / speed : 1
  const uy = speed > 0.001 ? blobVy / speed : 0
  const along = Math.abs(ux) * LIQUID_THUMB + Math.abs(uy) * LIQUID_THUMB
  const base = Math.max(4, along) / 2
  const maxLag = along / 2 + base * (0.2 + spring.force * 1.6)
  const lagX = tailX - blobX
  const lagY = tailY - blobY
  const lag = Math.hypot(lagX, lagY)
  if (lag > maxLag) {
    tailX = blobX + (lagX / lag) * maxLag
    tailY = blobY + (lagY / lag) * maxLag
  }
  const onset = clamp((speed - 20) / 120, 0, 1)
  const targetR = base * spring.tail * onset
  tailR += (targetR - tailR) * Math.min(1, dt * 10)
  if (tailR > 0.3) tailPhase += speed * dt * 0.045
}

function paintLiquid(): void {
  const blob = liquidBlobEl.value
  const disc = liquidDiscEl.value
  const speed = Math.hypot(blobVx, blobVy)
  const spring = liquidSpring.value
  let sx = 1
  let sy = 1
  let rotation = ''
  if (!reduced && speed > 2) {
    const st = Math.min(spring.stretch, speed * 0.0006)
    sx = 1 + st
    sy = 1 / (1 + st * 0.65)
    const a = Math.round(Math.atan2(blobVy, blobVx) * 100) / 100
    rotation = ` rotate(${a}rad) scale(${sx.toFixed(3)}, ${sy.toFixed(3)}) rotate(${-a}rad)`
  }
  const top = `${(blobX - LIQUID_THUMB / 2).toFixed(2)}px, ${(blobY - LIQUID_THUMB / 2).toFixed(2)}px`
  const blobPaint = `translate(${top})${rotation}`
  if (blob && blobPaint !== lastBlobPaint) {
    blob.style.transform = blobPaint
    lastBlobPaint = blobPaint
  }
  if (disc) {
    disc.style.transform =
      `translate3d(${(blobX - LIQUID_CORE / 2).toFixed(2)}px, ${(blobY - LIQUID_CORE / 2).toFixed(2)}px, 0)` +
      ` scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`
  }

  const tails = liquidTailEls.value
  if (tails.length !== 3) return
  if (tailR < 0.3) {
    if (lastTailPaint !== 'hidden') {
      for (const circle of tails) circle.setAttribute('r', '0')
      lastTailPaint = 'hidden'
    }
    return
  }
  const round = (v: number) => Math.round(v * 10) / 10
  const ux = speed > 0.001 ? blobVx / speed : 1
  const uy = speed > 0.001 ? blobVy / speed : 0
  const lagX = tailX - blobX
  const lagY = tailY - blobY
  const wob = tailR * 0.16
  const w1 = Math.sin(tailPhase) * wob
  const w2 = Math.sin(tailPhase + 2.4) * -wob
  const px = -uy
  const py = ux
  const paint =
    `${round(tailX)},${round(tailY)},${round(tailR)},` +
    `${round(blobX + lagX * 0.45 + px * w1)},${round(blobY + lagY * 0.45 + py * w1)},` +
    `${round(blobX + lagX * 0.75 + px * w2)},${round(blobY + lagY * 0.75 + py * w2)}`
  if (paint === lastTailPaint) return
  const [sx0, sy0, ra, ax, ay, bx, by] = paint.split(',').map(Number)
  tails[0].setAttribute('cx', String(sx0))
  tails[0].setAttribute('cy', String(sy0))
  tails[0].setAttribute('r', String(ra))
  tails[1].setAttribute('cx', String(ax))
  tails[1].setAttribute('cy', String(ay))
  tails[1].setAttribute('r', String(round(tailR * 0.62)))
  tails[2].setAttribute('cx', String(bx))
  tails[2].setAttribute('cy', String(by))
  tails[2].setAttribute('r', String(round(tailR * 0.4)))
  lastTailPaint = paint
}

const trackAria = computed(() => ({
  role: 'slider' as const,
  tabindex: 0,
  'aria-label': showLabel.value ? undefined : props.label,
  'aria-labelledby': showLabel.value ? labelId : undefined,
  'aria-valuemin': 0,
  'aria-valuemax': 100,
  'aria-valuenow': readout.value,
  'aria-valuetext': `${readout.value}%`,
}))

/* ── Paint ─────────────────────────────────────────────────────────── */

function paint(): void {
  const track = trackEl.value
  if (track) track.setAttribute('aria-valuenow', String(readout.value))
  switch (mode.value) {
    case 'elastic': {
      const f = fillEl.value
      const r = rubberEl.value
      if (f) f.style.width = `${value.toFixed(2)}%`
      if (r) {
        const width = Math.max(180, props.width)
        const scale = 1 + (Math.abs(rubber) / (width * 0.6)) * 0.18
        r.style.transform = `scaleX(${scale.toFixed(4)})`
      }
      break
    }
    case 'slosh': {
      const f = fillEl.value
      const k = knobEl.value
      if (f) {
        f.style.width = `${fill.toFixed(2)}%`
        const lean = reduced ? 0 : clamp((props.tilt / 100) * fillVelocity * 3, -20, 20)
        f.style.setProperty('--fvs-lean', `${lean.toFixed(2)}px`)
      }
      if (k) k.style.left = `${value.toFixed(2)}%`
      break
    }
    case 'wake': {
      const marks = markEls.value
      for (let i = 0; i < marks.length; i++) {
        const bar = marks[i]
        if (bar) bar.style.transform = `scaleY(${(1 + energy[i] * 1.6).toFixed(3)})`
      }
      track?.style.setProperty('--fvs-lit', `${((value / 100) * (barCount.value - 1)).toFixed(2)}`)
      break
    }
    case 'liquid': {
      const thumb = trackEl.value
      if (thumb) thumb.style.transform = `translate3d(${liquidX(value).toFixed(2)}px, 0, 0)`
      if (!liquidBlobEl.value?.isConnected) ensureLiquidParts()
      paintLiquid()
      break
    }
  }
}

function atRest(): boolean {
  if (dragging) return false
  switch (mode.value) {
    case 'elastic':
      return Math.abs(rubber) < 0.05 && Math.abs(rubberVelocity) < 0.05
    case 'slosh':
      return (
        Math.abs(handleVelocity) < 0.01 &&
        Math.abs(fillVelocity) < 0.01 &&
        Math.abs(value - fill) < 0.02
      )
    case 'wake':
      return energy.every(e => e < 0.002)
    case 'liquid':
      return (
        Math.abs(blobX - liquidTargetX(value)) < 0.05 &&
        Math.abs(blobY - LIQUID_Y) < 0.05 &&
        Math.hypot(blobVx, blobVy) < 0.5 &&
        tailR < 0.3
      )
  }
}

function tick(now: number): void {
  const dtMs = frameAt ? Math.min(50, now - frameAt) : 16.67
  const dt = clamp(dtMs / 16.67, 0, 2.5) // simulation frames
  frameAt = now

  if (mode.value === 'elastic') {
    const k = 0.18 + (props.bounce / 100) * 0.22
    const damp = 0.78 - (props.bounce / 100) * 0.18
    rubberVelocity = (rubberVelocity - k * rubber * dt) * Math.pow(damp, dt)
    rubber += rubberVelocity
    if (Math.abs(rubber) < 0.05 && Math.abs(rubberVelocity) < 0.05) {
      rubber = 0
      rubberVelocity = 0
    }
  } else if (mode.value === 'slosh') {
    if (!dragging && handleVelocity) {
      value += handleVelocity * dt
      handleVelocity *= Math.pow(0.86 + (props.momentum / 100) * 0.115, dt)
      if (value <= 0 || value >= 100) {
        value = clamp(value, 0, 100)
        handleVelocity = 0
      }
      if (Math.abs(handleVelocity) < 0.01) handleVelocity = 0
      setReadout(value)
    }
    const soft = reduced ? 0 : clamp(props.viscosity, 0, 100) / 100
    if (soft === 0) {
      fill = value
      fillVelocity = 0
    } else {
      const stiff = 0.34 - soft * 0.29
      const damp = 0.74 + soft * 0.22
      fillVelocity = (fillVelocity + (value - fill) * stiff * dt) * Math.pow(damp, dt)
      fill += fillVelocity * dt
      if (fill > 100) {
        fill = 100
        fillVelocity = -fillVelocity * 0.42
      } else if (fill < 0) {
        fill = 0
        fillVelocity = -fillVelocity * 0.42
      }
      if (Math.abs(value - fill) < 0.02 && Math.abs(fillVelocity) < 0.02) {
        fill = value
        fillVelocity = 0
      }
    }
  } else if (mode.value === 'liquid') {
    const targetX = liquidTargetX(value)
    if (reduced) {
      blobX = targetX
      blobY = LIQUID_Y
      blobVx = 0
      blobVy = 0
      tailX = blobX
      tailY = blobY
      tailVx = 0
      tailVy = 0
      tailR = 0
    } else {
      const spring = liquidSpring.value
      const seconds = dtMs / 1000
      ;[blobX, blobVx] = liquidSpringStep(blobX, blobVx, targetX, spring.stiffness, spring.damping, seconds)
      ;[blobY, blobVy] = liquidSpringStep(blobY, blobVy, LIQUID_Y, spring.stiffness, spring.damping, seconds)
      advanceLiquidTail(seconds)
    }
  } else if (mode.value === 'wake') {
    const fall = Math.exp(-(dtMs / 1000) * 6.5)
    for (let i = 0; i < energy.length; i++) {
      energy[i] *= fall
      if (energy[i] < 0.002) energy[i] = 0
    }
  }

  paint()
  if (atRest()) {
    raf = 0
    frameAt = 0
    return
  }
  raf = requestAnimationFrame(tick)
}

function wakeLoop(): void {
  if (raf) return
  frameAt = 0
  raf = requestAnimationFrame(tick)
}

/* ── Value + gesture ───────────────────────────────────────────────── */

function setValue(next: number, pxSpeed = 0, fromKey = false): void {
  const from = value
  const to = clamp(next, 0, 100)
  value = to
  setReadout(to)

  if (mode.value === 'elastic' && dragging) {
    const box = bounds()
    const width = box.width || Math.max(180, props.width)
    const over = lastClientX < box.left ? lastClientX - box.left : lastClientX > box.right ? lastClientX - box.right : 0
    const max = (props.stretch / 100) * width * 0.6
    rubber = clamp(over, -max, max)
    rubberVelocity = 0
  } else if (mode.value === 'wake' && energy.length === barCount.value) {
    const n = barCount.value
    const a = Math.round((from / 100) * (n - 1))
    const b = Math.round((to / 100) * (n - 1))
    const push = (1 - Math.exp(-(fromKey ? 600 : pxSpeed) / 900)) * (props.wake / 60)
    for (let i = Math.min(a, b); i <= Math.max(a, b); i++) {
      energy[i] = Math.max(energy[i], push)
    }
  }
  paint()
  wakeLoop()
}

function bounds(): { left: number; right: number; width: number } {
  const el = trackEl.value
  if (!el) return { left: 0, right: Math.max(180, props.width), width: Math.max(180, props.width) }
  const r = el.getBoundingClientRect()
  return { left: r.left, right: r.right, width: r.width || el.offsetWidth }
}

function readAt(clientX: number): number {
  const box = bounds()
  // The wake track has a small overhang so its last bar can be reached.
  const usable = mode.value === 'wake' ? box.width - 7 : box.width
  const left = mode.value === 'wake' ? box.left + 3.5 : box.left
  return clamp(((clientX - left) / usable) * 100, 0, 100)
}

function matchMediaReduced(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function onPointerDown(event: PointerEvent): void {
  if (event.button !== 0 || dragging) return
  const el = trackEl.value
  if (!el) return
  dragging = true
  pointerId = event.pointerId
  try { el.setPointerCapture(event.pointerId) } catch { /* scripted pointer */ }
  lastClientX = event.clientX
  lastSampleAt = performance.now()
  lastValueAt = lastSampleAt
  speed = 0
  handleVelocity = 0
  rubber = 0
  rubberVelocity = 0
  grabValue = value
  grabClientX = event.clientX
  el.dataset.held = 'true'
  // The liquid thumb is dragged by delta so grabbing its 24px body never
  // snaps the value to where its centre happens to sit on the track.
  if (mode.value !== 'liquid') setValue(readAt(event.clientX), 0)
}

function onPointerMove(event: PointerEvent): void {
  if (!dragging || (pointerId !== null && event.pointerId !== pointerId)) return
  event.preventDefault()
  const now = performance.now()
  const dtMs = Math.max(8, now - lastSampleAt)
  const dx = event.clientX - lastClientX
  speed = speed * 0.5 + (Math.abs(dx) / (dtMs / 1000)) * 0.5
  lastClientX = event.clientX
  lastSampleAt = now
  const next = mode.value === 'liquid'
    ? grabValue + ((event.clientX - grabClientX) / liquidTravel()) * 100
    : readAt(event.clientX)
  if (mode.value === 'slosh') {
    const dt = Math.max(1, now - lastValueAt)
    handleVelocity = ((next - value) / dt) * 16.67
    lastValueAt = now
  }
  wakeLoop()
  setValue(next, speed)
}

function onPointerUp(event: PointerEvent): void {
  if (!dragging) return
  dragging = false
  pointerId = null
  const el = trackEl.value
  if (el) {
    delete el.dataset.held
    try { el.releasePointerCapture(event.pointerId) } catch { /* never captured */ }
  }
  if (mode.value === 'slosh') {
    handleVelocity = clamp(handleVelocity, -6, 6)
    if (reduced) handleVelocity = 0
  }
  if (mode.value === 'elastic') {
    // Small launch velocity keeps the snap-back from starting dead still.
    rubberVelocity = clamp(rubber * 0.035, -1.5, 1.5)
  }
  wakeLoop()
}

function onKeyDown(event: KeyboardEvent): void {
  const step = event.shiftKey ? 10 : mode.value === 'wake' ? 1 : 2
  const next =
    event.key === 'ArrowRight' || event.key === 'ArrowUp' ? value + step
    : event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? value - step
    : event.key === 'Home' ? 0
    : event.key === 'End' ? 100
    : null
  if (next === null) return
  event.preventDefault()
  handleVelocity = 0
  setValue(clamp(next, 0, 100), 600, true)
}

function onMqChange(e: MediaQueryListEvent): void {
  reduced = e.matches
  if (reduced) {
    energy.fill(0)
    rubber = 0
    rubberVelocity = 0
    blobX = liquidTargetX(value)
    blobY = LIQUID_Y
    blobVx = 0
    blobVy = 0
    tailX = blobX
    tailY = blobY
    tailVx = 0
    tailVy = 0
    tailR = 0
  }
  paint()
}

function resetMode(): void {
  if (raf) cancelAnimationFrame(raf)
  raf = 0
  frameAt = 0
  energy = new Float32Array(barCount.value)
  fill = value
  fillVelocity = 0
  handleVelocity = 0
  rubber = 0
  rubberVelocity = 0
  speed = 0
  dragging = false
  pointerId = null
  markEls.value = []
  const el = trackEl.value
  if (el) delete el.dataset.held
  blobX = liquidTargetX(value)
  blobY = LIQUID_Y
  blobVx = 0
  blobVy = 0
  tailX = blobX
  tailY = blobY
  tailVx = 0
  tailVy = 0
  tailR = 0
  tailPhase = 0
  lastBlobPaint = ''
  lastTailPaint = ''
  ensureLiquidParts()
  paint()
}

watch([mode, barCount], resetMode, { flush: 'post' })
watch(
  () => [props.width, props.tilt, props.viscosity, props.momentum, props.stretch, props.wake],
  () => {
    paint()
    wakeLoop()
  },
  { flush: 'post' },
)

onMounted(() => {
  ensureStylesInjected()
  reduced = matchMediaReduced()
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    mq.addEventListener('change', onMqChange)
  }
  ensureLiquidParts()
  paint()
})

onBeforeUnmount(() => {
  if (raf) cancelAnimationFrame(raf)
  raf = 0
  mq?.removeEventListener('change', onMqChange)
  mq = null
})

function setMark(el: unknown, i: number): void {
  if (el instanceof HTMLElement) markEls.value[i] = el
}

defineExpose<SliderHandle>({
  focus: () => trackEl.value?.focus(),
  blur: () => trackEl.value?.blur(),
})
</script>

<template>
  <div class="fvs" :class="`fvs--${mode}`" :data-mode="mode" :style="rootStyle">
    <div v-if="showLabel" class="fvs-label">
      <span :id="labelId">{{ label }}</span>
      <output class="fvs-readout">{{ readout }}%</output>
    </div>

    <!-- elastic: the pill is the rubber; its fill is the value -->
    <div
      v-if="mode === 'elastic'"
      ref="trackEl"
      class="fvs-track fvs-pill"
      v-bind="trackAria"
      :style="{ height: `${trackHeight}px` }"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @keydown="onKeyDown"
    >
      <div ref="rubberEl" class="fvs-rubber">
        <div ref="fillEl" class="fvs-fill" :style="{ width: `${readout}%` }" />
      </div>
    </div>

    <!-- slosh: rigid handle, soft fill, leading-edge meniscus -->
    <div
      v-else-if="mode === 'slosh'"
      ref="trackEl"
      class="fvs-track fvs-slosh"
      v-bind="trackAria"
      :style="{ height: `${trackHeight}px` }"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @keydown="onKeyDown"
    >
      <div ref="fillEl" class="fvs-sloshed" :style="{ width: `${readout}%` }" />
      <div ref="knobEl" class="fvs-knob" :style="{ left: `${readout}%` }" />
    </div>

    <!-- wake: thin bars, each holding a little energy -->
    <div v-else-if="mode === 'wake'" class="fvs-wake-row">
      <div
        ref="trackEl"
        class="fvs-track fvs-wake"
        v-bind="trackAria"
        :style="{ height: '52px', width: `${barCount * 7 - 4}px` }"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
        @keydown="onKeyDown"
      >
        <span v-for="i in barCount" :key="i" :ref="el => setMark(el, i - 1)" class="fvs-bar" :data-on="i - 1 <= (readout / 100) * (barCount - 1) || undefined" />
      </div>
      <output class="fvs-readout fvs-wake-value">{{ readout }}</output>
    </div>

    <!-- liquid: this thumb owns its goo body, spring, stretch and tail -->
    <div v-else ref="liquidStageEl" class="fvs-liquid-stage" :style="liquidStageStyle">
      <div class="fvs-liquid-rail" aria-hidden="true"></div>
      <Liquid
        class="fvs-liquid"
        :blur="liquidTuning.blur ?? 6"
        :contrast="liquidTuning.contrast ?? 18"
        :fill="liquidFill"
        :shadow="liquidTuning.shadow"
        :waviness="0"
      >
        <div
          ref="trackEl"
          class="fvs-track fvs-thumb"
          v-bind="trackAria"
          :style="{ transform: thumbTransform() }"
          @pointerdown="onPointerDown"
          @pointermove="onPointerMove"
          @pointerup="onPointerUp"
          @pointercancel="onPointerUp"
          @keydown="onKeyDown"
        />
      </Liquid>
      <!-- White core; rides the goo blob's spring pose so both rebound as
           one liquid body. -->
      <div ref="liquidDiscEl" class="fvs-liquid-disc" aria-hidden="true" />
    </div>
  </div>
</template>
