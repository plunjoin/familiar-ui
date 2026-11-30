<script setup lang="ts">
/* ══ Text Stream — streaming text, revealed one of two ways ═════════════
 *
 *  Feed the accumulated response into `text` as chunks arrive, and a sweep
 *  moves through the new material at `speed`. By default the effect is
 *  plain: it reads like a normal streaming conversation — incoming
 *  characters wait in a ghost ink, then commit to the text as the sweep
 *  passes, a block caret riding the edge. `effect="ascii"` swaps in the
 *  band of churning glyphs the family is named for: characters churn as
 *  ascii inside the band, then settle into the real text behind it,
 *  glowing briefly as they cool — the way the reference shader grows
 *  characters on the text lines it crosses. Either way the settled prefix
 *  stays a plain text node, so it is selectable and the only thing a
 *  screen reader hears; the incoming region is aria-hidden.
 *
 * ── WHY A PLAIN-TEXT PREFIX ─────────────────────────────────────────────
 *  Rendering every character as a span keeps the whole paragraph live in
 *  the layout long after it is final. Keeping only the band and its trail
 *  as spans keeps the DOM small on long answers, and selection/search get
 *  real text nodes instead of a span per character.
 *
 * ── WHY THE REAL CHARACTER HIDES UNTIL IT SETTLES ───────────────────────
 *  In the ascii effect the incoming text is not readable until the band
 *  passes it: a churn cell whose glyph came up dark shows nothing rather
 *  than the real character, so nothing leaks ahead of the sweep. The plain
 *  effect keeps the same rule with a ghost ink instead — the character is
 *  there, barely, so the paragraph keeps its shape while it waits.
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { churnGlyph, edgeJitter, resolveRamp } from './engine'
import type { TextStreamCell, TextStreamProps } from './types'

defineOptions({ name: 'TextStream' })

const props = withDefaults(defineProps<TextStreamProps>(), {
  text: '',
  effect: 'plain',
  speed: 320,
  band: 16,
  trail: 0.75,
  turbulence: 0.5,
  charset: 'ascii',
  color: '#4ade80',
  glow: 2,
  flicker: 0.35,
  density: 0.9,
  caret: true,
  respectReducedMotion: true,
})

const emit = defineEmits<{ start: []; settled: [] }>()

/* ── State ──────────────────────────────────────────────────────────────
 *  `chars`/`total` mirror props.text in code points (Array.from, so emoji
 *  and surrogate pairs decode whole). The per-frame hot state — head,
 *  settled — stays out of reactivity; only what the template reads is a
 *  ref, so the band animates without re-rendering the settled prefix.
 */
const settledText = ref('')
const cells = ref<TextStreamCell[]>([])
const sweeping = ref(false)
const isEmpty = ref(true)

let chars: string[] = []
let charLine: number[] = []
let total = 0
/** Leading edge of the visible churn band, in characters. */
let head = 0
/** Count of characters committed to the plain-text prefix. */
let settled = 0
let raf = 0
let last = 0
let running = false
let hydrated = false
let reducedMotion = false

/* ── Text ingestion ─────────────────────────────────────────────────────
 *  Growth schedules a sweep over the new chunk; shrink means the caller
 *  regenerated the answer (or re-cut it at a boundary), so the sweep
 *  cancels and the new text settles instantly as history — the previous
 *  behaviour left the component blank waiting for a growth that a final
 *  shrink is never followed by. The first call (from the immediate watch,
 *  before mount) settles instantly too — text that was already on screen
 *  when the component was created is history, not a live stream, and
 *  should not replay its decode.
 */
function syncText() {
  const next = Array.from(props.text)
  const oldTotal = total

  if (next.length < total) {
    stopLoop()
    chars = next
    total = next.length
    head = total
    settled = total
    lastCommitted = total
    recomputeLines(0)
    settledText.value = chars.join('')
    cells.value = []
    sweeping.value = false
    isEmpty.value = total === 0
    hydrated = true
    emit('settled')
    return
  }

  chars = next
  total = next.length
  recomputeLines(oldTotal)

  if (!hydrated) {
    head = total
    settled = total
    lastCommitted = total
    settledText.value = chars.join('')
    isEmpty.value = total === 0
    hydrated = true
    return
  }

  if (total > oldTotal) {
    isEmpty.value = false
    if (reducedMotion && props.respectReducedMotion) {
      settleAll()
      emit('settled')
      return
    }
    if (!running && !sweeping.value) head = settled
    emit('start')
    startLoop()
  }
}

/** Line index per character, needed by `edgeJitter` to tear the decode edge
 *  apart row by row. Grows incrementally; recomputed after a reset. */
function recomputeLines(from: number) {
  let line = from > 0 ? charLine[from - 1]! + (chars[from - 1] === '\n' ? 1 : 0) : 0
  for (let i = from; i < chars.length; i++) {
    charLine[i] = line
    if (chars[i] === '\n') line++
  }
}

/* ── The sweep ──────────────────────────────────────────────────────────
 *  Per frame the head advances over the pending chunk, characters behind
 *  its jittered edge commit to the plain-text prefix, and the live region
 *  — band plus cooling trail — is rebuilt as render cells. When the band
 *  reaches the end and the trail has cooled, the loop stops and `settled`
 *  fires.
 */
function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  const cps = Math.max(props.speed, 1)
  const band = Math.max(1, props.band)
  const trailSpan = Math.max(1, band * Math.max(props.trail, 0))
  const ramp = resolveRamp(props.charset)
  const tick = Math.floor(now / 1000 * 15)
  // The plain effect is a clean chat reveal: no jittered edge, no trail —
  // the band window is exact, so the ghost characters hand over to the
  // settled text without a phosphor afterglow.
  const ascii = props.effect !== 'plain'
  // The head travels just past the far edge, far enough for the band, its
  // jittered edge and the trail to clear the last character — otherwise the
  // final characters never commit and the effect never rests.
  const travelEnd = total + band + trailSpan + (ascii ? 0.6 * props.turbulence * band : 0) + 2

  head = Math.min(travelEnd, head + cps * dt)

  // Commit characters whose jittered settle edge has passed them.
  while (settled < total && settled < head) {
    const j = ascii ? edgeJitter(charLine[settled]!, settled, props.turbulence, band) : 0
    if (settled < head - band - j) settled++
    else break
  }
  if (settled > lastCommitted) {
    lastCommitted = settled
    settledText.value = chars.slice(0, settled).join('')
  }

  // Rebuild the live region: the band and the glow cooling behind it.
  const next: TextStreamCell[] = []
  const visibleEnd = Math.min(total, Math.ceil(head))
  for (let i = settled; i < visibleEnd; i++) {
    const j = ascii ? edgeJitter(charLine[i]!, i, props.turbulence, band) : 0
    const front = head - j
    if (i > front) continue // ragged edge — this cell is hidden this frame
    const char = chars[i]!
    if (i >= front - band) {
      if (!ascii) {
        // Plain effect: the real character, waiting in the ghost ink.
        next.push({ index: i, char, glyph: null, glow: 0, ghost: true })
        continue
      }
      // Inside the band: churn, unless the cell stays dark (density or
      // flicker rolled a blank — show nothing, never the real character).
      if (char === '\n') {
        next.push({ index: i, char, glyph: null, glow: 1 })
        continue
      }
      const glyph = churnGlyph(i, tick, ramp, props.flicker, props.density)
      if (glyph !== null) next.push({ index: i, char, glyph, glow: 1 })
      continue
    }
    // Behind the band: settled, cooling along the trail.
    const d = (front - band) - i
    const glow = Math.max(0, 1 - d / trailSpan)
    if (glow <= 0.01) continue
    next.push({ index: i, char, glyph: null, glow })
  }
  cells.value = next

  if (head >= travelEnd && next.length === 0) {
    // Everything committed and the trail has cooled — rest.
    stopLoop()
    sweeping.value = false
    emit('settled')
    return
  }
  raf = requestAnimationFrame(frame)
}

let lastCommitted = 0

function startLoop() {
  if (running) return
  running = true
  sweeping.value = true
  last = performance.now()
  raf = requestAnimationFrame(frame)
}

function stopLoop() {
  if (raf) cancelAnimationFrame(raf)
  raf = 0
  running = false
}

/** Settle everything still decoding, instantly. Exposed so a consumer can
 *  end the effect when the response finishes faster than the band. */
function skip() {
  if (total === 0) return
  stopLoop()
  head = total
  settled = total
  lastCommitted = total
  settledText.value = chars.join('')
  cells.value = []
  sweeping.value = false
  emit('settled')
}

defineExpose({ skip })

/* ── Wiring ─────────────────────────────────────────────────────────────
 *  Reduced motion settles every sweep in one frame — the component stays
 *  correct, it just does not animate. The immediate watch hydrates any
 *  text the component was created with as already-decoded history.
 */
const motionQuery =
  typeof window !== 'undefined'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null

function onMotionChange() {
  reducedMotion = motionQuery?.matches ?? false
  if (reducedMotion) settleAll()
}

/** Settle instantly without announcing it — used by reduced motion, where
 *  `settled` was already emitted (or never started). */
function settleAll() {
  stopLoop()
  head = total
  settled = total
  lastCommitted = total
  settledText.value = chars.join('')
  cells.value = []
  sweeping.value = false
}

onMounted(() => {
  reducedMotion = motionQuery?.matches ?? false
  motionQuery?.addEventListener('change', onMotionChange)
})

onBeforeUnmount(() => {
  stopLoop()
  motionQuery?.removeEventListener('change', onMotionChange)
})

watch(
  () => props.text,
  () => syncText(),
  { immediate: true },
)

const styleVars = computed(() => ({
  '--stream-ink': props.color,
  '--stream-glow': String(props.glow),
}))

const showCaret = computed(
  () => props.caret && (sweeping.value || isEmpty.value),
)
</script>

<template>
  <div
    class="fv-text-stream"
    :class="{ 'is-sweeping': sweeping }"
    :style="styleVars"
    role="log"
    :aria-busy="sweeping"
  >
    <span class="fv-text-stream__settled">{{ settledText }}</span><span
      class="fv-text-stream__live"
      aria-hidden="true"
    ><span
      v-for="cell in cells"
      :key="cell.index"
      class="fv-text-stream__cell"
      :class="cell.glyph !== null ? 'is-churn' : cell.ghost ? 'is-ghost' : 'is-settled'"
      :style="{ '--gs': String(cell.glow) }"
    >{{ cell.glyph ?? cell.char }}</span></span><span
      v-if="showCaret"
      class="fv-text-stream__caret"
      aria-hidden="true"
    ></span>
  </div>
</template>

<style scoped>
.fv-text-stream {
  white-space: pre-wrap;
  overflow-wrap: break-word;
}

.fv-text-stream__cell.is-churn {
  color: var(--stream-ink);
  text-shadow: 0 0 calc(var(--stream-glow) * 6px) var(--stream-ink);
}

/* The plain effect's incoming characters wait in the ghost ink — the
 * suggestion style: the real character, barely there, until the sweep
 * commits it to the settled prefix. */
.fv-text-stream__cell.is-ghost {
  opacity: 0.35;
}

/* Settled cells cool along the trail: ink blends back into the text color
 * and the phosphor glow fades. Browsers without color-mix keep the plain
 * text color — the glow already carries the effect. */
.fv-text-stream__cell.is-settled {
  color: inherit;
  text-shadow: none;
}

@supports (color: color-mix(in srgb, red, blue)) {
  .fv-text-stream__cell.is-settled {
    color: color-mix(in srgb, var(--stream-ink) calc(var(--gs, 0) * 100%), currentColor);
    text-shadow: 0 0 calc(var(--stream-glow) * 6px * var(--gs, 0)) var(--stream-ink);
  }
}

.fv-text-stream__caret {
  display: inline-block;
  width: 0.55em;
  height: 1.05em;
  background: var(--stream-ink);
  box-shadow: 0 0 calc(var(--stream-glow) * 8px) var(--stream-ink);
  transform: translateY(0.18em);
  margin-left: 0.08em;
  animation: fv-text-stream-blink 1.1s steps(2, start) infinite;
}

.is-sweeping .fv-text-stream__caret {
  animation: none;
  opacity: 1;
}

@keyframes fv-text-stream-blink {
  50% { opacity: 0; }
}
</style>