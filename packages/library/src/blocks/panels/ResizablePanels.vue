<script setup lang="ts">
/* ══ Resizable panels ═══════════════════════════════════════════
   Two or three panes on one slab, a hairline between each pair.

   The line is the divider; a 16px strip over it is what you take hold
   of, and a small grip appears on it while pointed at, focused or held.
   Dragging trades widths inside a pair: a pane resists as it approaches
   its 72px minimum and folds away if pushed past it. Releasing snaps
   the pair back to the minimum, or restores a folded pane.

   Set `minSidebarWidth` to give the Sidebar a hard floor instead: the
   divider stops exactly there, with no resistance and no fold-away.
   Leave it unset for the default 72px behaviour.

   Each pane takes a named slot — `sidebar`, `content`, `details` — with
   its live width as a slot prop, so a real layout can collapse or
   reflow as the divider moves. Without a slot the pane shows the
   library's own skeleton.

   Keyboard: Left/Right step the focused divider by 8px and share the
   remainder with the panes after it. Panes clip rather than reflow.
*/
import { computed, onMounted, ref, watch, type CSSProperties } from 'vue'
import { ensureStylesInjected } from './styles'
import type {
  PanelCount,
  ResizablePanelsChange,
  ResizablePanelsHandle,
  ResizablePanelsProps,
} from './types'

defineOptions({ name: 'ResizablePanels' })

const props = withDefaults(defineProps<ResizablePanelsProps>(), {
  panels: '2',
  corner: 20,
  width: 300,
  height: 180,
})

const emit = defineEmits<{
  change: [payload: ResizablePanelsChange]
}>()

const MIN = 72
/** Width of each rule under a pane title, top to bottom. */
const BAR_WIDTHS = [82, 62, 72, 90]
const BASE: Record<PanelCount, number[]> = {
  '2': [128, 171],
  '3': [86, 128, 86],
}

const rootEl = ref<HTMLElement | null>(null)
const live = ref<number | null>(null)
let drag: { i: number; x: number; widths: number[] } | null = null

const count = computed(() => (props.panels === '3' ? 3 : 2))
const paneNames = computed(() =>
  count.value === 3 ? ['Sidebar', 'Content', 'Details'] : ['Sidebar', 'Content'],
)
const paneSlots = computed(() =>
  count.value === 3 ? ['sidebar', 'content', 'details'] : ['sidebar', 'content'],
)
const paneLines = computed(() => (count.value === 3 ? [3, 4, 2] : [3, 4]))
/** Width available to the panes themselves, after the 1px dividers. */
const inner = computed(() => Math.max(count.value * MIN, props.width - (count.value - 1)))

/** Scale a width recipe to exactly fill the available inner width. */
function fit(values: number[], total: number): number[] {
  const sum = values.reduce((a, b) => a + b, 0) || 1
  const out = values.map(v => Math.round((v / sum) * total * 100) / 100)
  out[out.length - 1] =
    Math.round((total - out.slice(0, -1).reduce((a, b) => a + b, 0)) * 100) / 100
  return out
}

/** Consumer-requested sidebar floor, or null for the default behaviour. */
const sidebarFloor = computed<number | null>(() => {
  const value = props.minSidebarWidth
  if (typeof value !== 'number' || !Number.isFinite(value)) return null
  return Math.max(0, value)
})

/** Push the Sidebar up to its floor and take the difference from the
 *  panes to its right, rightmost first. */
function clampSidebar(list: number[], total: number): number[] {
  const floor = sidebarFloor.value
  if (floor === null) return list
  const out = [...list]
  out[0] = Math.min(total, Math.max(floor, out[0]))
  let excess = out.reduce((a, b) => a + b, 0) - total
  for (let j = out.length - 1; j > 0 && excess > 0.001; j--) {
    const take = Math.min(out[j], excess)
    out[j] -= take
    excess -= take
  }
  out[0] = Math.round(out[0] * 100) / 100
  return out
}

const widths = ref<number[]>(clampSidebar(fit(BASE[props.panels], inner.value), inner.value))

const rootStyle = computed<CSSProperties>(() => ({
  '--fvr-ink': props.palette?.ink ?? 'var(--cd-ink, #17181a)',
  '--fvr-slab': props.palette?.slab ?? 'var(--cd-slab, #ffffff)',
  '--fvr-accent': props.palette?.accent ?? 'var(--accent, #2231dd)',
  '--fvr-r': `${props.corner}px`,
  width: `${props.width}px`,
  height: `${props.height}px`,
}))

function commit(): void {
  emit('change', {
    panels: props.panels,
    widths: widths.value.map(w => Math.round(w)),
  })
}

/* ── Drag ───────────────────────────────────────────────────────────
   The pair [i, i + 1] keeps its combined width; only their shared
   divider moves. The pane under the pointer resists below MIN and
   folds entirely away once pushed well past it — unless the Sidebar
   has a floor (`minSidebarWidth`), in which case divider 0 stops
   exactly there and nothing folds. */

function onDown(i: number, event: PointerEvent): void {
  const target = event.currentTarget as HTMLElement | null
  try {
    target?.setPointerCapture(event.pointerId)
  } catch {
    /* scripted pointer */
  }
  drag = { i, x: event.clientX, widths: [...widths.value] }
  live.value = i
}

function onMove(event: PointerEvent): void {
  const root = rootEl.value
  if (!drag || !root) return
  const { i, x, widths: start } = drag
  // The slab may be scaled by its container; work in logical px.
  const scale = root.getBoundingClientRect().width / props.width || 1
  const dx = (event.clientX - x) / scale
  const pair = start[i] + start[i + 1]
  const next = [...start]
  next[i] = Math.max(0, Math.min(pair, start[i] + dx))
  next[i + 1] = pair - next[i]
  const floor = i === 0 ? sidebarFloor.value : null
  if (floor !== null) {
    // An explicit sidebar floor is absolute: the divider stops there.
    next[i] = Math.min(pair, Math.max(Math.min(floor, pair), next[i]))
    next[i + 1] = pair - next[i]
  } else {
    // Resistance before the minimum; past it, the pane folds away.
    if (next[i] < MIN) next[i] = next[i] < MIN * 0.65 ? 0 : MIN - (MIN - next[i]) * 0.35
    else if (next[i + 1] < MIN)
      next[i + 1] = next[i + 1] < MIN * 0.65 ? 0 : MIN - (MIN - next[i + 1]) * 0.35
    next[i] = Math.max(0, Math.min(pair, next[i]))
    next[i + 1] = pair - next[i]
  }
  widths.value = next
}

function onUp(): void {
  if (!drag) return
  const { i, widths: start } = drag
  const list = [...widths.value]
  const pair = list[i] + list[i + 1]
  const floor = i === 0 ? sidebarFloor.value : null
  if (floor !== null) {
    // The sidebar stays on its floor; the content pane can still recover
    // to its 72px minimum when the pair has room for both.
    const f = Math.min(floor, pair)
    if (list[i + 1] > 0 && list[i + 1] < MIN) list[i] = Math.max(f, Math.min(pair, pair - MIN))
    list[i] = Math.min(pair, Math.max(f, list[i]))
  } else if (list[i] > 0 && list[i] < MIN) list[i] = Math.min(pair, MIN)
  else if (list[i + 1] > 0 && list[i + 1] < MIN) list[i] = Math.max(0, pair - MIN)
  else if (list[i] === 0 && list[i + 1] < start[i + 1]) list[i] = Math.min(pair, MIN)
  list[i + 1] = pair - list[i]
  widths.value = list
  drag = null
  live.value = null
  commit()
}

/* ── Keyboard ────────────────────────────────────────────────────── */

function onKey(i: number, event: KeyboardEvent): void {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
  event.preventDefault()
  const delta = event.key === 'ArrowRight' ? 8 : -8
  const list = [...widths.value]
  const total = inner.value
  const floor = i === 0 ? sidebarFloor.value : null
  const lower = floor === null ? MIN : Math.min(floor, total)
  const upper = Math.max(lower, total - (list.length - 1) * MIN)
  list[i] = Math.min(upper, Math.max(lower, list[i] + delta))
  let left = total - list[i]
  for (let j = i + 1; j < list.length; j++) {
    list[j] =
      j === list.length - 1
        ? left
        : Math.max(MIN, Math.min(left - MIN, list[j] - (j === i + 1 ? delta : 0)))
    left -= list[j]
  }
  widths.value = list
  commit()
}

/* ── Layout changes ──────────────────────────────────────────────── */

function resetWidths(): void {
  widths.value = clampSidebar(fit(BASE[props.panels], inner.value), inner.value)
  drag = null
  live.value = null
}

watch(() => props.panels, resetWidths)

watch(
  () => props.width,
  () => {
    // Keep the user's proportions when the slab is resized.
    widths.value = clampSidebar(fit(widths.value, inner.value), inner.value)
  },
)

// Raising the floor lifts a sidebar that is already below it.
watch(sidebarFloor, () => {
  widths.value = clampSidebar(widths.value, inner.value)
})

/* ── Programmatic widths ─────────────────────────────────────────────
   A consumer can fold or restore a pane without a pointer, keeping the
   rest of the split where it is: the change is taken from (or given to)
   the neighbouring pane. */
function getWidths(): number[] {
  return widths.value.map(w => Math.round(w))
}

function setPaneWidth(index: number, width: number): void {
  const i = Math.max(0, Math.min(count.value - 1, Math.trunc(index)))
  const value = Number.isFinite(width) ? width : 0
  const list = [...widths.value]
  if (i < list.length - 1) {
    const pair = list[i] + list[i + 1]
    let next = Math.max(0, Math.min(pair, value))
    if (i === 0 && sidebarFloor.value !== null) {
      next = Math.min(pair, Math.max(Math.min(sidebarFloor.value, pair), next))
    }
    list[i] = next
    list[i + 1] = pair - next
  } else {
    const left = list[i - 1]
    const pair = left + list[i]
    const floor = i - 1 === 0 && sidebarFloor.value !== null ? Math.min(sidebarFloor.value, pair) : 0
    const max = Math.max(0, pair - Math.max(MIN, floor))
    list[i] = Math.max(0, Math.min(max, value))
    list[i - 1] = pair - list[i]
  }
  widths.value = list
  commit()
}

onMounted(ensureStylesInjected)

defineExpose<ResizablePanelsHandle>({ reset: resetWidths, getWidths, setPaneWidth })
</script>

<template>
  <div
    ref="rootEl"
    class="fvr"
    :data-drag="live !== null ? '' : undefined"
    :style="rootStyle"
    @pointermove="onMove"
    @pointerup="onUp"
    @pointercancel="onUp"
  >
    <template v-for="(width, i) in widths" :key="`${paneNames[i]}-${i}`">
      <div class="fvr-pane" :style="{ width: `${width}px`, flex: 'none' }">
        <div v-if="$slots[paneSlots[i]]" class="fvr-slot">
          <slot :name="paneSlots[i]" :width="width" :index="i" />
        </div>
        <div v-else class="fvr-in">
          <span class="fvr-title">{{ paneNames[i] }}</span>
          <span class="fvr-px">{{ Math.round(width) }} px</span>
          <span class="fvr-lines">
            <i
              v-for="k in paneLines[i]"
              :key="k"
              :style="{ width: `${BAR_WIDTHS[k - 1]}%` }"
            />
          </span>
        </div>
      </div>

      <div
        v-if="i < widths.length - 1"
        class="fvr-div"
        :data-live="live === i ? '' : undefined"
        role="separator"
        aria-orientation="vertical"
        :aria-label="`Resize ${paneNames[i]} and ${paneNames[i + 1]}`"
        aria-valuemin="0"
        aria-valuemax="100"
        :aria-valuenow="Math.round((width / (width + widths[i + 1])) * 100)"
        :aria-valuetext="`${Math.round(width)} px`"
        tabindex="0"
        @pointerdown="onDown(i, $event)"
        @keydown="onKey(i, $event)"
      >
        <span class="fvr-grip" aria-hidden="true" />
      </div>
    </template>
  </div>
</template>
