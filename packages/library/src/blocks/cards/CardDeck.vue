<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import CardFace from './CardFace.vue'
import { resolveCards, type ResolvedCard } from './engine/scenes'
import { clamp, mix, prefersReducedMotion, quartOut, settleRate, springAt, tickSpring, type Spring } from './engine/motion'
import type { CardDeckChange, CardDeckProps, CardMode } from './types'

const props = withDefaults(defineProps<CardDeckProps>(), {
  mode: 'swap',
  auto: false,
  every: 4,
  spread: 85,
  bounce: 5,
  scatter: 0,
  count: 5,
  orbit: 138,
  depth: 100,
  float: 15,
  sink: 50,
  settle: 50,
  spin: 0,
  fan: 50,
  corner: 16,
})

const emit = defineEmits<{
  /** Fires when a gesture changes which card is in front. */
  change: [payload: CardDeckChange]
}>()

defineOptions({ name: 'CardDeck' })

/* ─────────────────────────────────────────────────────────────
   Shared deck
   `deck` is the card order, front first. Every mode reads it and
   every gesture that moves a card writes it, so switching mode keeps
   the card you were looking at in front. */
const cards = computed(() => resolveCards(props.cards))
const deck = ref<number[]>([])

function resetDeck() {
  deck.value = cards.value.map((_, i) => i)
}
resetDeck()
watch(cards, resetDeck)

const still = ref(false)
onMounted(() => { still.value = prefersReducedMotion() })

const reduced = computed(() => still.value)
const mode = computed<CardMode>(() => props.mode)

function frontIndex(): number {
  return deck.value[0] ?? 0
}

function cycle() {
  if (deck.value.length < 2) return
  deck.value = [...deck.value.slice(1), deck.value[0]]
  emit('change', { mode: mode.value, index: frontIndex() })
}

/* ═════════════════════════════════════════════════════════════
   SWAP — a stack in depth. The front card goes to the back, and
   each card simply takes its new slot. A drag past the threshold,
   or a plain press, is the same move. */
const SWAP_W = 360
const SWAP_H = 350
const SWAP_CW = 196
const SWAP_CH = 246
const SWAP_STEP_X = 34
const SWAP_STEP_Y = 26
const SWAP_STEP_Z = 70

function swapSlot(k: number): string {
  return `translate3d(${k * SWAP_STEP_X}px, ${-k * SWAP_STEP_Y}px, ${-k * SWAP_STEP_Z}px) skewY(6deg)`
}

const swapDrag = reactive({ on: false, x: 0, y: 0 })
let swapGrab: { x: number; y: number; t: number } | null = null

function rubber(d: number): number {
  return 160 * Math.tanh(d / 160)
}

function onSwapMove(event: PointerEvent) {
  if (!swapGrab) return
  swapDrag.x = rubber(event.clientX - swapGrab.x)
  swapDrag.y = rubber(event.clientY - swapGrab.y)
}

function onSwapUp(event: PointerEvent) {
  if (!swapGrab) return
  const dx = event.clientX - swapGrab.x
  const dy = event.clientY - swapGrab.y
  const far = Math.hypot(dx, dy)
  const quick = far / Math.max(1, performance.now() - swapGrab.t) > 0.6
  swapGrab = null
  swapDrag.on = false
  window.removeEventListener('pointermove', onSwapMove)
  window.removeEventListener('pointerup', onSwapUp)
  window.removeEventListener('pointercancel', onSwapUp)
  if (event.type !== 'pointercancel' && (far < 6 || far > 70 || (quick && far > 24))) cycle()
}

function onSwapDown(event: PointerEvent, front: boolean) {
  if (!front || event.button !== 0) return
  swapGrab = { x: event.clientX, y: event.clientY, t: performance.now() }
  swapDrag.on = true
  swapDrag.x = 0
  swapDrag.y = 0
  window.addEventListener('pointermove', onSwapMove)
  window.addEventListener('pointerup', onSwapUp)
  window.addEventListener('pointercancel', onSwapUp)
}

function swapTransform(k: number, front: boolean): string {
  const base = swapSlot(k)
  if (front && swapDrag.on) {
    return `${base} translate(${swapDrag.x.toFixed(1)}px, ${swapDrag.y.toFixed(1)}px) rotate(${(swapDrag.x * 0.05).toFixed(2)}deg)`
  }
  return base
}

let swapTimer = 0
function armSwapTimer() {
  window.clearInterval(swapTimer)
  swapTimer = 0
  if (mode.value !== 'swap' || !props.auto) return
  swapTimer = window.setInterval(() => {
    if (!swapHover.value && !swapDrag.on && !document.hidden) cycle()
  }, Math.max(1.5, props.every) * 1000)
}
const swapHover = ref(false)
watch(() => [mode.value, props.auto, props.every], armSwapTimer)
onMounted(armSwapTimer)

/* ═════════════════════════════════════════════════════════════
   STACK — one rotation per card about a point below the pile,
   so the sideways travel, the drop and the tilt are one number.
   The fan opens when a pointer reaches it. */
const STK_W = 156
const STK_H = 208
const STK_PIVOT = 260
const STK_ARC = 40
const STK_SHUT_ROT = 5
const STK_SHUT_OFF = 7
const STK_RAGGED = 0.22
const STK_REST = 0.4
const STK_DEEP = 5
const STK_SINK = 0.016
const STK_LIFT = 20
const STK_BEAT = 55
const STK_MAX = 6
const STK_SEED = [
  { rot: -0.62, dx: 0.41, dy: -0.28, beat: 0.34, tune: -0.22 },
  { rot: 0.83, dx: -0.55, dy: 0.36, beat: -0.47, tune: 0.31 },
  { rot: -0.24, dx: 0.68, dy: 0.52, beat: 0.71, tune: -0.44 },
  { rot: 0.47, dx: -0.31, dy: -0.63, beat: -0.18, tune: 0.58 },
  { rot: -0.91, dx: -0.72, dy: 0.19, beat: 0.52, tune: -0.36 },
  { rot: 0.36, dx: 0.24, dy: -0.47, beat: -0.66, tune: 0.27 },
]

const stkRad = (deg: number) => (deg * Math.PI) / 180
const STK_MOST = (STK_ARC / 2) * (1 + STK_RAGGED)
const STK_SWING = STK_PIVOT * Math.sin(stkRad(STK_MOST))
const STK_DROP = STK_PIVOT * (1 - Math.cos(stkRad(STK_MOST)))
const STK_EXT_X = (STK_W * Math.cos(stkRad(STK_MOST)) + STK_H * Math.sin(stkRad(STK_MOST))) / 2
const STK_EXT_Y = (STK_W * Math.sin(stkRad(STK_MOST)) + STK_H * Math.cos(stkRad(STK_MOST))) / 2
const STK_JIT = STK_SHUT_OFF + (STK_W * Math.sin(stkRad(STK_SHUT_ROT)) + STK_H * (1 - Math.cos(stkRad(STK_SHUT_ROT)))) / 2
const STK_PILE = (STK_MAX - 1) * STK_DEEP
const STK_STAGE_W = Math.ceil((STK_SWING + STK_EXT_X + STK_JIT) * 2)
const STK_ABOVE = Math.max(STK_H / 2 + STK_PILE, STK_EXT_Y - STK_DROP) + STK_LIFT + STK_JIT
const STK_BELOW = Math.max(STK_H / 2, STK_EXT_Y + STK_DROP) + STK_JIT
const STK_STAGE_H = Math.ceil(STK_ABOVE + STK_BELOW)

const stackCount = computed(() => clamp(Math.round(props.count), 3, Math.min(STK_MAX, Math.max(3, cards.value.length))))
const stackScatter = computed(() => clamp(props.scatter, 0, 100) / 100)

const stackHover = ref(false)
const stackLit = ref<boolean[]>(Array(STK_MAX).fill(false))
const stackNear = ref<number | null>(null)
let stackTimers: number[] = []

function lightStack(on: boolean) {
  stackTimers.forEach((id) => window.clearTimeout(id))
  stackTimers = []
  const gap = reduced.value ? 0 : STK_BEAT
  const n = stackCount.value
  const sc = stackScatter.value
  for (let i = 0; i < STK_MAX; i++) {
    const place = on ? n - 1 - i : i
    const delay = Math.max(0, gap * (place + STK_SEED[i].beat * sc * 0.6))
    const set = () => {
      if (stackLit.value[i] === on) return
      const next = [...stackLit.value]
      next[i] = on
      stackLit.value = next
    }
    if (delay <= 0) set()
    else stackTimers.push(window.setTimeout(set, delay))
  }
}
watch([stackHover, stackCount, stackScatter], () => lightStack(stackHover.value))

const stackSprings: Spring[] = Array.from({ length: STK_MAX }, () => springAt(0))
const stackAt = ref<number[]>(Array(STK_MAX).fill(0))
let stackFrame = 0
let stackPrev = 0

function driveStack(now: number) {
  const dt = stackPrev ? now - stackPrev : 16.67
  stackPrev = now
  let done = true
  const next = stackAt.value.slice()
  for (let i = 0; i < STK_MAX; i++) {
    const spring = stackSprings[i]
    spring.target = stackLit.value[i] ? 100 : 0
    const tune = clamp(props.bounce * (1 + STK_SEED[i].tune * stackScatter.value * 0.45), 0, 100)
    if (!tickSpring(spring, tune, dt, reduced.value)) done = false
    next[i] = spring.value
  }
  stackAt.value = next
  if (done) {
    stackFrame = 0
    stackPrev = 0
    return
  }
  stackFrame = requestAnimationFrame(driveStack)
}

watch(stackLit, () => {
  if (!stackFrame) stackFrame = requestAnimationFrame(driveStack)
}, { deep: true })

function onStackOver(event: PointerEvent) {
  const card = (event.target as HTMLElement | null)?.closest('[data-slot]')
  stackNear.value = card ? Number((card as HTMLElement).dataset.slot) : null
  if (!stackHover.value) stackHover.value = true
}

function onStackCard(event: PointerEvent, slot: number) {
  stackNear.value = slot
  onStackOver(event)
}

function onStackOut(event: PointerEvent) {
  const root = event.currentTarget as HTMLElement
  const to = event.relatedTarget as Node | null
  if (to && root.contains(to)) return
  stackHover.value = false
  stackNear.value = null
}

interface StackCard {
  slot: number
  card: ResolvedCard
  transform: string
  scale: number
  lift: boolean
  z: number
}

const stackCards = computed<StackCard[]>(() => {
  const n = stackCount.value
  const sc = stackScatter.value
  const arc = 10 + (clamp(props.spread, 0, 100) / 100) * (STK_ARC - 10)
  const step = arc / (n - 1)
  const open = stackHover.value
  const out: StackCard[] = []
  for (let i = 0; i < n; i++) {
    const u = (stackAt.value[i] ?? 0) / 100
    const back = n - 1 - i
    const c = i - (n - 1) / 2
    const openRot = c * step + STK_SEED[i].rot * sc * STK_RAGGED * step
    const shutRot = c * step * STK_REST + STK_SEED[i].rot * sc * STK_SHUT_ROT * 0.6
    const shutX = STK_SEED[i].dx * sc * STK_SHUT_OFF
    const shutY = -back * STK_DEEP + STK_SEED[i].dy * sc * STK_SHUT_OFF
    const rot = mix(shutRot, openRot, u)
    const x = mix(shutX, 0, u)
    const y = mix(shutY, 0, u)
    const id = deck.value[back] ?? back % cards.value.length
    out.push({
      slot: i,
      card: cards.value[id],
      transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${rot.toFixed(3)}deg)`,
      scale: 1 - back * STK_SINK * (1 - u),
      lift: open && stackNear.value === i,
      z: i,
    })
  }
  return out
})

const stackPad = computed(() => {
  if (!stackHover.value) {
    return {
      left: `${(STK_STAGE_W - STK_W) / 2 - 10}px`,
      top: `${STK_ABOVE - STK_H / 2 - STK_PILE - 10}px`,
      width: `${STK_W + 20}px`,
      height: `${STK_H + STK_PILE + 20}px`,
    }
  }
  const pad = 14
  const half = stkRad((10 + (clamp(props.spread, 0, 100) / 100) * (STK_ARC - 10)) / 2 * (1 + STK_RAGGED * stackScatter.value))
  const fanX = STK_PIVOT * Math.sin(half) + (STK_W * Math.cos(half) + STK_H * Math.sin(half)) / 2
  const fanTop = STK_ABOVE - STK_H / 2 - STK_LIFT
  const fanBottom = STK_ABOVE + (STK_W * Math.sin(half) + STK_H * Math.cos(half)) / 2 + STK_PIVOT * (1 - Math.cos(half))
  return {
    left: `${STK_STAGE_W / 2 - fanX - pad}px`,
    top: `${fanTop - pad}px`,
    width: `${(fanX + pad) * 2}px`,
    height: `${fanBottom - fanTop + pad * 2}px`,
  }
})

/* ═════════════════════════════════════════════════════════════
   CAROUSEL — cards on a ring. `turn` counts without wrapping, so a
   card never takes the long way round the seam. The drag writes the
   ring straight to the slots; the render only places them at rest. */
const CAR_W = 476
const CAR_H = 340
const CAR_CARD_W = 206
const CAR_CARD_H = 292
const CAR_PULL = 140
const CAR_TOSS = 150
const CAR_MOST = 2
const CAR_BASE = 620
const CAR_LEAN = 38
const CAR_ANGLE = [-4.2, 2.6, -1.4, 3.8, 1.7]
const CAR_PERIOD = [4.7, 5.9, 6.7, 5.3, 7.1, 6.1]

interface RingSpot { x: number; y: number; s: number; z: number }

function spotOf(i: number, turn: number, count: number): RingSpot {
  const th = (i - turn) * ((Math.PI * 2) / count)
  const f = (Math.cos(th) + 1) / 2
  return {
    x: Math.sin(th) * props.orbit,
    y: -(1 - f) * CAR_LEAN,
    s: mix(1 - clamp(props.depth, 0, 150) / 200, 1, f),
    z: Math.round(f * 100),
  }
}

function ringTransform(i: number, turn: number, count: number): { transform: string; z: number } {
  const spot = spotOf(i, turn, count)
  const angle = CAR_ANGLE[i % CAR_ANGLE.length]
  return {
    transform: `translate(-50%, -50%) translate(${spot.x.toFixed(2)}px, ${spot.y.toFixed(2)}px) rotate(${angle}deg) scale(${spot.s.toFixed(4)})`,
    z: spot.z,
  }
}

const ringTurn = ref(0)
const ringHeld = ref(false)
const ringSlots = ref<(HTMLElement | null)[]>([])

function setSlot(el: Element | null, i: number) {
  ringSlots.value[i] = el as HTMLElement | null
}

function paintRing() {
  const count = cards.value.length
  if (!count) return
  ringSlots.value.forEach((el, i) => {
    if (!el) return
    const spot = ringTransform(i, ringTurn.value, count)
    el.style.transform = spot.transform
    el.style.zIndex = String(spot.z)
  })
}

const ringStyle = computed(() => {
  const count = cards.value.length || 1
  return cards.value.map((_, i) => ringTransform(i, ringTurn.value, count))
})

let glideFrame = 0
function glideTo(to: number) {
  cancelAnimationFrame(glideFrame)
  const from = ringTurn.value
  if (reduced.value || from === to) {
    ringTurn.value = to
    paintRing()
    return
  }
  const ms = CAR_BASE * settleRate(props.settle)
  const t0 = performance.now()
  const tick = (now: number) => {
    const p = Math.min(1, (now - t0) / ms)
    ringTurn.value = mix(from, to, quartOut(p))
    paintRing()
    if (p < 1) glideFrame = requestAnimationFrame(tick)
    else reportRing()
  }
  glideFrame = requestAnimationFrame(tick)
}

function reportRing() {
  const count = cards.value.length
  if (!count) return
  const index = ((Math.round(ringTurn.value) % count) + count) % count
  emit('change', { mode: 'carousel', index })
}

let ringGrab: { x0: number; t0: number; last: number; t: number; vx: number } | null = null

function onRingMove(event: PointerEvent) {
  if (!ringGrab) return
  const dt = Math.max(1, event.timeStamp - ringGrab.t)
  ringGrab.vx = (ringGrab.vx + (event.clientX - ringGrab.last) / dt) / 2
  ringGrab.last = event.clientX
  ringGrab.t = event.timeStamp
  ringTurn.value = ringGrab.t0 - (event.clientX - ringGrab.x0) / CAR_PULL
  paintRing()
}

function onRingUp() {
  if (!ringGrab) return
  const carry = clamp((-ringGrab.vx * CAR_TOSS) / CAR_PULL, -CAR_MOST, CAR_MOST)
  const to = Math.round(ringTurn.value + carry)
  ringGrab = null
  ringHeld.value = false
  window.removeEventListener('pointermove', onRingMove)
  window.removeEventListener('pointerup', onRingUp)
  window.removeEventListener('pointercancel', onRingUp)
  glideTo(to)
}

function onRingDown(event: PointerEvent) {
  if (event.button !== 0) return
  cancelAnimationFrame(glideFrame)
  cancelAnimationFrame(spinFrame)
  ringGrab = { x0: event.clientX, t0: ringTurn.value, last: event.clientX, t: event.timeStamp, vx: 0 }
  ringHeld.value = true
  window.addEventListener('pointermove', onRingMove)
  window.addEventListener('pointerup', onRingUp)
  window.addEventListener('pointercancel', onRingUp)
}

function onRingKey(event: KeyboardEvent) {
  const dir = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
  if (!dir) return
  event.preventDefault()
  glideTo(Math.round(ringTurn.value) + dir)
}

/* The press on one card: where the pointer is, sprung, read by the
   sheen and the tilt together. */
const press = reactive({ on: false, x: 0, y: 0, sx: 0, sy: 0, lit: 0 })
let pressFrame = 0
let pressPrev = 0
const pressX = springAt(0)
const pressY = springAt(0)
const pressLit = springAt(0)

function drivePress(now: number) {
  const dt = pressPrev ? now - pressPrev : 16.67
  pressPrev = now
  pressX.target = press.on && !ringHeld.value ? press.x : 0
  pressY.target = press.on && !ringHeld.value ? press.y : 0
  pressLit.target = press.on && !ringHeld.value ? 1 : 0
  const ax = tickSpring(pressX, 50, dt, reduced.value)
  const ay = tickSpring(pressY, 50, dt, reduced.value)
  const al = tickSpring(pressLit, 50, dt, reduced.value)
  press.sx = pressX.value
  press.sy = pressY.value
  press.lit = pressLit.value
  if (ax && ay && al) {
    pressFrame = 0
    pressPrev = 0
    return
  }
  pressFrame = requestAnimationFrame(drivePress)
}

function nudgePress() {
  if (!pressFrame) pressFrame = requestAnimationFrame(drivePress)
}

function onCardTrack(event: PointerEvent, front: boolean) {
  if (!front) return
  const b = (event.currentTarget as HTMLElement).getBoundingClientRect()
  press.x = clamp(((event.clientX - b.left) / b.width) * 2 - 1, -1, 1)
  press.y = clamp(((event.clientY - b.top) / b.height) * 2 - 1, -1, 1)
  press.on = true
  nudgePress()
}

function onCardLeave(event: PointerEvent) {
  const el = event.currentTarget as HTMLElement
  const to = event.relatedTarget as Node | null
  if (!to || !el.contains(to)) {
    press.on = false
    nudgePress()
  }
}

const sheen = computed(() => {
  const deep = clamp(props.sink, 0, 100) / 100
  const px = ((press.sx + 1) / 2) * 100
  const py = ((press.sy + 1) / 2) * 100
  const dark = deep * 0.5 * press.lit
  const rim = deep * 0.16 * press.lit
  return `radial-gradient(44% 36% at ${px.toFixed(1)}% ${py.toFixed(1)}%, rgba(9, 14, 28, ${dark.toFixed(3)}) 0%, rgba(9, 14, 28, 0) 100%), radial-gradient(54% 44% at ${(100 - px).toFixed(1)}% ${(100 - py).toFixed(1)}%, rgba(255, 255, 255, ${rim.toFixed(3)}) 0%, rgba(255, 255, 255, 0) 100%)`
})

function cardTilt(): string {
  const deep = clamp(props.sink, 0, 100) / 100
  const max = deep * 13
  return `translateZ(${(-10 * deep * press.lit).toFixed(2)}px) rotateX(${(-press.sy * max).toFixed(2)}deg) rotateY(${(press.sx * max).toFixed(2)}deg)`
}

let spinFrame = 0
let spinPrev = 0
function driveSpin(now: number) {
  if (spinPrev) ringTurn.value += ((now - spinPrev) / 1000) * (cards.value.length / Math.max(0.5, props.spin))
  spinPrev = now
  paintRing()
  spinFrame = requestAnimationFrame(driveSpin)
}

function armSpin() {
  cancelAnimationFrame(spinFrame)
  spinFrame = 0
  spinPrev = 0
  if (mode.value === 'carousel' && props.spin > 0 && !reduced.value && !ringHeld.value) {
    spinFrame = requestAnimationFrame(driveSpin)
  }
}
watch(() => [mode.value, props.spin, ringHeld.value], armSpin)
watch(() => [props.orbit, props.depth, cards.value.length], () => {
  if (!glideFrame && !spinFrame && !ringGrab) paintRing()
})
onMounted(() => { paintRing(); armSpin() })

/* ═════════════════════════════════════════════════════════════
   SWIPE — drag the top card. Past a distance, or fast enough, it
   flies off and comes back round behind the deck. */
const SWD_W = 250
const SWD_H = 300

const swipeDrag = reactive({ on: false, x: 0, y: 0 })
const thrown = ref<{ dir: number } | null>(null)
let swipeGrab: { x: number; y: number; t: number } | null = null
let throwTimer = 0

function onSwipeMove(event: PointerEvent) {
  if (!swipeGrab) return
  swipeDrag.x = event.clientX - swipeGrab.x
  swipeDrag.y = event.clientY - swipeGrab.y
}

function onSwipeUp(event: PointerEvent) {
  if (!swipeGrab) return
  const dx = event.clientX - swipeGrab.x
  const dy = event.clientY - swipeGrab.y
  const dt = Math.max(1, performance.now() - swipeGrab.t)
  swipeGrab = null
  swipeDrag.on = false
  window.removeEventListener('pointermove', onSwipeMove)
  window.removeEventListener('pointerup', onSwipeUp)
  window.removeEventListener('pointercancel', onSwipeUp)
  if (Math.abs(dx) > 90 || Math.abs(dx) / dt > 0.6) {
    thrown.value = { dir: dx < 0 ? -1 : 1 }
    window.clearTimeout(throwTimer)
    throwTimer = window.setTimeout(() => {
      thrown.value = null
      cycle()
    }, reduced.value ? 1 : 320)
  }
}

function onSwipeDown(event: PointerEvent) {
  if (event.button !== 0 || thrown.value) return
  swipeGrab = { x: event.clientX, y: event.clientY, t: performance.now() }
  swipeDrag.on = true
  swipeDrag.x = 0
  swipeDrag.y = 0
  window.addEventListener('pointermove', onSwipeMove)
  window.addEventListener('pointerup', onSwipeUp)
  window.addEventListener('pointercancel', onSwipeUp)
}

function swipeTransform(k: number, top: boolean): string {
  if (top) {
    if (thrown.value) return `translate(${thrown.value.dir * 520}px, ${thrown.value.dir * 60}px) rotate(${thrown.value.dir * 24}deg)`
    if (swipeDrag.on) return `translate(${swipeDrag.x}px, ${swipeDrag.y}px) rotate(${(swipeDrag.x * 0.07).toFixed(2)}deg)`
    return 'translate(0px, 0px) rotate(0deg)'
  }
  const spread = clamp(props.fan, 0, 100) / 100
  return `translate(${k * 7 * (0.5 + spread)}px, 0px) rotate(${k * 4 * (0.5 + spread)}deg)`
}

const swipeLeft = computed(() => 8 + (clamp(props.fan, 0, 100) / 100) * 6)

/* ── teardown ─────────────────────────────────────────────── */
onBeforeUnmount(() => {
  window.removeEventListener('pointermove', onSwapMove)
  window.removeEventListener('pointerup', onSwapUp)
  window.removeEventListener('pointercancel', onSwapUp)
  window.removeEventListener('pointermove', onSwipeMove)
  window.removeEventListener('pointerup', onSwipeUp)
  window.removeEventListener('pointercancel', onSwipeUp)
  window.removeEventListener('pointermove', onRingMove)
  window.removeEventListener('pointerup', onRingUp)
  window.removeEventListener('pointercancel', onRingUp)
  window.clearInterval(swapTimer)
  stackTimers.forEach((id) => window.clearTimeout(id))
  cancelAnimationFrame(stackFrame)
  cancelAnimationFrame(glideFrame)
  cancelAnimationFrame(pressFrame)
  cancelAnimationFrame(spinFrame)
  window.clearTimeout(throwTimer)
})

const corner = computed(() => props.corner)
</script>

<template>
  <!-- ── swap ─────────────────────────────────────────────── -->
  <div
    v-if="mode === 'swap'"
    class="cd cd-swap"
    :style="{ width: `${SWAP_W}px`, height: `${SWAP_H}px` }"
    @pointerenter="swapHover = true"
    @pointerleave="swapHover = false"
  >
    <div class="cd-swap-stage" :style="{ width: `${SWAP_CW}px`, height: `${SWAP_CH}px` }">
      <div
        v-for="(id, position) in deck"
        :key="cards[id].id"
        class="cd-swap-card"
        :data-front="position === 0 || undefined"
        :style="{
          zIndex: deck.length - position,
          transform: swapTransform(position, position === 0),
          transition: position === 0 && swapDrag.on ? 'none' : undefined,
          borderRadius: `${clamp(corner, 0, 40)}px`,
        }"
        @pointerdown="onSwapDown($event, position === 0)"
      >
        <CardFace :card="cards[id]" />
        <span v-if="cards[id].title" class="cd-swap-tag">{{ cards[id].title }}</span>
      </div>
    </div>
  </div>

  <!-- ── stack ────────────────────────────────────────────── -->
  <div
    v-else-if="mode === 'stack'"
    class="cd cd-stack"
    :style="{
      width: `${STK_STAGE_W}px`,
      height: `${STK_STAGE_H}px`,
      '--cd-r': `${clamp(corner, 0, STK_W / 2)}px`,
      '--cd-lift': `${STK_LIFT}px`,
    }"
    @pointerover="onStackOver"
    @pointerout="onStackOut"
    @pointercancel="stackHover = false; stackNear = null"
  >
    <span class="cd-stack-hit" :style="stackPad" />
    <span
      v-for="item in stackCards"
      :key="item.card.id"
      class="cd-stack-card"
      :data-slot="item.slot"
      :style="{
        left: `${(STK_STAGE_W - STK_W) / 2}px`,
        top: `${STK_ABOVE - STK_H / 2}px`,
        width: `${STK_W}px`,
        height: `${STK_H}px`,
        transformOrigin: `50% ${STK_H / 2 + STK_PIVOT}px`,
        transform: item.transform,
        zIndex: item.z,
      }"
      @pointerover.stop="onStackCard($event, item.slot)"
    >
      <span class="cd-stack-face" :data-lift="item.lift || undefined" :style="{ scale: item.scale }">
        <CardFace :card="item.card" />
      </span>
    </span>
  </div>

  <!-- ── carousel ─────────────────────────────────────────── -->
  <div v-else-if="mode === 'carousel'" class="cd cd-carousel" :style="{ width: `${CAR_W}px`, height: `${CAR_H}px` }">
    <div
      class="cd-ring"
      :data-held="ringHeld"
      role="group"
      aria-roledescription="carousel"
      aria-label="Card carousel"
      tabindex="0"
      @keydown="onRingKey"
      @pointerdown="onRingDown"
    >
      <div
        v-for="(card, i) in cards"
        :key="card.id"
        :ref="(el) => setSlot(el as Element | null, i)"
        class="cd-ring-slot"
        :style="{ width: `${CAR_CARD_W}px`, height: `${CAR_CARD_H}px`, zIndex: ringStyle[i].z, transform: ringStyle[i].transform }"
      >
        <div
          class="cd-ring-float"
          :style="{
            animationName: float <= 0 || reduced ? 'none' : undefined,
            animationDuration: `${CAR_PERIOD[i % CAR_PERIOD.length]}s`,
            '--cd-bob': `${((clamp(float, 0, 100) / 100) * 16).toFixed(2)}px`,
            '--cd-sway': `${((clamp(float, 0, 100) / 100) * 1.4).toFixed(2)}deg`,
          }"
        >
          <div
            class="cd-ring-card"
            :style="{
              borderRadius: `${clamp(corner, 0, 40)}px`,
              transform: ringStyle[i].z > 70 && !ringHeld ? cardTilt() : undefined,
            }"
            @pointermove="onCardTrack($event, ringStyle[i].z > 70)"
            @pointerout="onCardLeave"
            @pointercancel="press.on = false"
          >
            <CardFace :card="card" />
            <span
              v-if="ringStyle[i].z > 70"
              class="cd-ring-sheen"
              :style="{ borderRadius: `${clamp(corner, 0, 40)}px`, backgroundImage: sheen }"
            />
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- ── swipe ────────────────────────────────────────────── -->
  <div v-else class="cd cd-swipe" :style="{ '--cd-r': `${clamp(corner, 0, 48)}px` }">
    <div class="cd-swipe-deck" :style="{ left: `${swipeLeft}px`, width: `${SWD_W}px`, height: `${SWD_H}px` }">
      <div
        v-for="id in [...deck].reverse()"
        :key="cards[id].id"
        class="cd-swipe-card"
        :data-top="deck.indexOf(id) === 0 || undefined"
        :data-out="deck.indexOf(id) === 0 && thrown ? '' : undefined"
        :style="{
          transform: swipeTransform(deck.indexOf(id), deck.indexOf(id) === 0),
          zIndex: deck.length - deck.indexOf(id),
          transition: deck.indexOf(id) === 0 && swipeDrag.on && !thrown ? 'none' : undefined,
        }"
        @pointerdown="deck.indexOf(id) === 0 ? onSwipeDown($event) : undefined"
      >
        <CardFace :card="cards[id]" />
        <span v-if="cards[id].title" class="cd-swipe-caption">{{ cards[id].title }}</span>
      </div>
    </div>
  </div>
</template>
