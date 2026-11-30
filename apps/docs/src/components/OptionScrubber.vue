<script setup lang="ts">
/* A draggable, scrollable option picker: drag sideways (or use the wheel,
   the arrows, or the left/right keys) to step through the options. One
   small dot per option along the track, the active one lit, the value
   shown on the right. */
import { computed, ref } from 'vue'

export interface ScrubOption {
  value: string
  label: string
}

const props = defineProps<{
  options: ScrubOption[]
  modelValue: string
  ariaLabel?: string
}>()

const emit = defineEmits<{ (e: 'update:modelValue', v: string): void }>()

const index = computed(() => {
  const i = props.options.findIndex((o) => o.value === props.modelValue)
  return i < 0 ? 0 : i
})
const currentLabel = computed(() => props.options[index.value]?.label ?? '')

const track = ref<HTMLElement | null>(null)
const dragging = ref(false)
let startX = 0
let startIndex = 0
/* how many pixels of drag move one option */
const PX = 46

function clamp(i: number) {
  return Math.max(0, Math.min(props.options.length - 1, i))
}
function setIndex(i: number) {
  const o = props.options[clamp(i)]
  if (o && o.value !== props.modelValue) emit('update:modelValue', o.value)
}
function step(d: number) {
  setIndex(index.value + d)
}
function onDown(e: PointerEvent) {
  if (props.options.length < 2) return
  dragging.value = true
  startX = e.clientX
  startIndex = index.value
  try {
    ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
  } catch {
    /* a synthetic or stale pointer id: the move handlers on the track
       still get the events */
  }
}
function onMove(e: PointerEvent) {
  if (!dragging.value) return
  const d = startIndex + Math.round((startX - e.clientX) / PX)
  setIndex(d)
}
function onUp(e: PointerEvent) {
  dragging.value = false
  try {
    ;(e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId)
  } catch {
    /* nothing held */
  }
}
function onWheel(e: WheelEvent) {
  if (props.options.length < 2) return
  if (Math.abs(e.deltaX) < 1 && Math.abs(e.deltaY) < 1) return
  const dominant = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
  step(dominant > 0 ? 1 : -1)
  e.preventDefault()
}
function onKey(e: KeyboardEvent) {
  if (e.key === 'ArrowLeft') {
    step(-1)
    e.preventDefault()
  } else if (e.key === 'ArrowRight') {
    step(1)
    e.preventDefault()
  }
}
</script>

<template>
  <div
    class="scrubber"
    role="group"
    :aria-label="ariaLabel"
    tabindex="0"
    :class="{ dragging }"
    @keydown="onKey"
  >
    <button class="scrub-arrow" type="button" aria-label="Previous" @click.stop="step(-1)">
      ‹
    </button>
    <div
      ref="track"
      class="scrub-track"
      @pointerdown="onDown"
      @pointermove="onMove"
      @pointerup="onUp"
      @pointercancel="onUp"
      @wheel="onWheel"
    >
      <span
        v-for="o in options"
        :key="o.value"
        class="scrub-tick"
        :class="{ on: o.value === modelValue }"
      ></span>
      <span
        v-if="options.length > 1"
        class="scrub-thumb"
        :style="{ left: `${(index / (options.length - 1)) * 100}%` }"
      ></span>
    </div>
    <output class="scrub-value">{{ currentLabel }}</output>
    <button class="scrub-arrow" type="button" aria-label="Next" @click.stop="step(1)">
      ›
    </button>
  </div>
</template>

<style scoped>
.scrubber {
  display: flex;
  align-items: center;
  gap: 8px;
  outline: none;
}
.scrubber:focus-visible {
  border-radius: var(--radius-sm);
  box-shadow: 0 0 0 2px var(--ink);
}

.scrub-arrow {
  flex: none;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  background: var(--surface-2);
  color: var(--muted);
  font: 15px/1 "SFMono-Regular", Consolas, monospace;
  cursor: pointer;
}
.scrub-arrow:hover {
  color: var(--ink);
  border-color: var(--muted);
}

.scrub-track {
  position: relative;
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 26px;
  padding: 0 10px;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  background: color-mix(in srgb, var(--surface-2) 62%, transparent);
  cursor: ew-resize;
  touch-action: pan-y;
  overflow: hidden;
}
.scrubber.dragging .scrub-track {
  cursor: grabbing;
}

.scrub-tick {
  flex: none;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--line);
}
.scrub-tick.on {
  background: var(--ink);
}

.scrub-thumb {
  position: absolute;
  top: 2px;
  bottom: 2px;
  width: 2px;
  border-radius: 1px;
  background: var(--ink);
  transform: translateX(-1px);
  pointer-events: none;
}

.scrub-value {
  flex: none;
  min-width: 46px;
  text-align: right;
  color: var(--muted);
  font: 10px/1.3 "SFMono-Regular", Consolas, monospace;
  text-transform: uppercase;
  letter-spacing: 0.4px;
}
</style>
