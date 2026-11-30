<script setup lang="ts">
/* NavigationBar.vue — one Vue component for four Pro navigation blocks.
 *
 *   stretch  Icon bar: a two-phase indicator dilates between slots.
 *   jelly    Jelly tabs: four springs disagree on the selected pill.
 *   expand   Tab bar: a measured tile slides under an opening label.
 *   dock     Magnifying dock: raised-cosine magnification follows the pointer,
 *            and one dot springs to the chosen tab.
 *
 * The four geometries share items, selection, v-model, keyboard navigation
 * and an accessible tablist. Only their movement and surface differ. */
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
  watch,
  type ComponentPublicInstance,
  type CSSProperties,
} from 'vue'
import { defaultNavigationItems } from './defaults'
import { NavigationGlyph } from './icons'
import { ensureNavigationStyles } from './styles'
import type {
  NavigationChange,
  NavigationItem,
  NavigationBarProps,
} from './types'

const props = withDefaults(defineProps<NavigationBarProps>(), {
  mode: 'stretch',
  ariaLabel: 'Sections',
  dilate: 100,
  bounce: 50,
  speed: 50,
  axis: 'row',
  wobble: 67,
  magnify: 1.32,
  spread: 2,
  lift: 8,
  tooltips: true,
  surface: 'auto',
})

const emit = defineEmits<{
  change: [event: NavigationChange]
  'update:modelValue': [id: string]
}>()

defineOptions({ name: 'NavigationBar' })
ensureNavigationStyles()

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, Number.isFinite(value) ? value : low))
const reducedMotion = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const items = computed(() => props.items ?? defaultNavigationItems(props.mode))
const ids = computed(() => items.value.map((item, index) => item.id ?? String(index)))
const effectiveCorner = computed(() => props.corner ?? (
  props.mode === 'stretch' ? 26 : props.mode === 'expand' ? 20 : props.mode === 'jelly' ? 22 : 28
))
const resolvedSurface = computed(() =>
  props.surface === 'auto'
    ? props.mode === 'stretch' || props.mode === 'dock' ? 'glass' : 'flat'
    : props.surface,
)
const theme = ref<'light' | 'dark'>('light')
const heading = computed(() =>
  props.label ?? (props.mode === 'jelly' ? 'Playback speed' : ''),
)
const vertical = computed(() => props.mode === 'stretch' && props.axis === 'column')

let themeQuery: MediaQueryList | null = null
function readTheme() {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  const explicit = root.dataset.theme ?? (root.classList.contains('dark') ? 'dark' : root.classList.contains('light') ? 'light' : '')
  if (explicit === 'dark' || explicit === 'light') {
    theme.value = explicit
  } else {
    theme.value = themeQuery?.matches ? 'dark' : 'light'
  }
}
function onThemeChange() { readTheme() }
let themeObserver: MutationObserver | null = null
onMounted(() => {
  themeQuery = window.matchMedia?.('(prefers-color-scheme: dark)') ?? null
  themeQuery?.addEventListener?.('change', onThemeChange)
  readTheme()
  if (typeof MutationObserver !== 'undefined') {
    themeObserver = new MutationObserver(readTheme)
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] })
  }
})
onBeforeUnmount(() => {
  themeQuery?.removeEventListener?.('change', onThemeChange)
  themeObserver?.disconnect()
  stopJelly()
  clearStretchTimers()
  if (dotRaf) cancelAnimationFrame(dotRaf)
})

/* ── shared selection ─────────────────────────────────────────────────── */
const startIndex = () => props.initial ?? (props.mode === 'jelly' ? 1 : 0)
const innerSelected = ref(clamp(startIndex(), 0, Math.max(0, items.value.length - 1)))
const selected = computed(() => {
  if (props.modelValue !== undefined) {
    const found = ids.value.indexOf(props.modelValue)
    return found >= 0 ? found : 0
  }
  return clamp(innerSelected.value, 0, Math.max(0, items.value.length - 1))
})

function choose(index: number) {
  if (index < 0 || index >= items.value.length || index === selected.value) return
  innerSelected.value = index
  emit('update:modelValue', ids.value[index])
  emit('change', { mode: props.mode, index, item: items.value[index], id: ids.value[index] })
}
watch(selected, (next, previous) => {
  if (next === previous) return
  if (props.mode === 'stretch') startStretch(previous, next)
  if (props.mode === 'jelly') startJelly(next)
  if (props.mode === 'dock') startDockDot()
})
watch(() => props.initial, (value) => {
  if (props.modelValue === undefined) innerSelected.value = clamp(value ?? startIndex(), 0, Math.max(0, items.value.length - 1))
})
watch(() => items.value.length, () => {
  innerSelected.value = clamp(innerSelected.value, 0, Math.max(0, items.value.length - 1))
  resetJelly(selected.value)
  void nextTick(() => { if (props.mode === 'dock') settleDot() })
})

function onKey(event: KeyboardEvent, index: number) {
  const count = items.value.length
  if (!count) return
  const forward = vertical.value ? 'ArrowDown' : 'ArrowRight'
  const backward = vertical.value ? 'ArrowUp' : 'ArrowLeft'
  let target = -1
  if (event.key === forward) target = (index + 1) % count
  else if (event.key === backward) target = (index - 1 + count) % count
  else if (event.key === 'Home') target = 0
  else if (event.key === 'End') target = count - 1
  if (target < 0) return
  event.preventDefault()
  choose(target)
  focusItem(target)
}

const itemEls = ref<(HTMLElement | null)[]>([])
function setItemEl(el: Element | ComponentPublicInstance | null, index: number) {
  itemEls.value[index] = el as HTMLElement | null
}
function focusItem(index: number) {
  void nextTick(() => itemEls.value[index]?.focus())
}
function itemTag(item: NavigationItem) { return item.href ? 'a' : 'button' }
function itemProps(item: NavigationItem, index: number) {
  const common: Record<string, unknown> = {
    class: 'fv-nav-item',
    'data-active': selected.value === index ? 'true' : 'false',
    'aria-label': item.label,
    'aria-selected': selected.value === index ? 'true' : 'false',
    role: 'tab',
    tabindex: selected.value === index ? 0 : -1,
    onClick: (event: MouseEvent) => {
      if (choseOnTouch) {
        choseOnTouch = false
        if (item.href) event.preventDefault()
        return
      }
      if (item.href && selected.value === index) return
      choose(index)
    },
    onKeydown: (event: KeyboardEvent) => onKey(event, index),
  }
  if (item.href) {
    common.href = item.href
    if (item.target) common.target = item.target
  } else {
    common.type = 'button'
  }
  return common
}

/* ── stretch: two phases, one dilating pill ───────────────────────────── */
const SLOT = 38
const GAP = 4
const PAD = 6
const phase = ref<'idle' | 'stretch' | 'settle'>('idle')
const from = ref(0)
let stretchTimer = 0
let settleTimer = 0
const rate = computed(() => 1.6 - clamp(props.speed, 0, 100) / 100 * 1.2)
const stretchMs = computed(() => Math.round(190 * rate.value))
const settleMs = computed(() => Math.round(420 * rate.value))
const moveSpring = computed(() => `cubic-bezier(0.28, ${(1 + clamp(props.bounce, 0, 100) / 100 * 0.56).toFixed(3)}, 0.36, 1)`)
const sizeSpring = computed(() => `cubic-bezier(0.24, ${(1 + clamp(props.bounce, 0, 100) / 100 * 0.68).toFixed(3)}, 0.38, 1)`)
const slotPosition = (index: number) => PAD + index * (SLOT + GAP)
const indicatorStyle = computed<CSSProperties>(() => {
  const target = slotPosition(selected.value)
  const start = slotPosition(from.value)
  const leftmost = Math.min(start, target)
  const span = Math.round((Math.max(start, target) + SLOT - leftmost) * clamp(props.dilate, 0, 100) / 100)
  const active = phase.value === 'stretch'
  const size = active ? SLOT + Math.max(0, span - SLOT) : SLOT
  const position = active ? leftmost : target
  return vertical.value
    ? { width: `${SLOT}px`, height: `${size}px`, transform: `translateY(${position}px)` }
    : { width: `${size}px`, height: `${SLOT}px`, transform: `translateX(${position}px)` }
})
const barStyle = computed<CSSProperties>(() => ({
  '--nv-slot': `${SLOT}px`,
  '--nv-gap': `${GAP}px`,
  '--nv-pad': `${PAD}px`,
  '--nv-r': `${clamp(effectiveCorner.value, 0, 30)}px`,
  '--nv-stretch': `${stretchMs.value}ms`,
  '--nv-settle': `${settleMs.value}ms`,
  '--nv-move': moveSpring.value,
  '--nv-size': sizeSpring.value,
} as CSSProperties))
function clearStretchTimers() {
  window.clearTimeout(stretchTimer)
  window.clearTimeout(settleTimer)
}
function startStretch(previous: number, _next: number) {
  clearStretchTimers()
  from.value = previous
  phase.value = 'stretch'
  stretchTimer = window.setTimeout(() => {
    phase.value = 'settle'
    settleTimer = window.setTimeout(() => { phase.value = 'idle' }, settleMs.value)
  }, stretchMs.value)
}
watch([selected, vertical, effectiveCorner], () => {
  if (props.mode === 'stretch' && phase.value === 'idle') from.value = selected.value
})
watch(() => props.mode, (mode) => {
  if (mode !== 'stretch') { clearStretchTimers(); phase.value = 'idle'; from.value = selected.value }
})

/* ── jelly: four springs per pill, stepped in one rAF loop ─────────────── */
interface Spring { value: number; target: number; velocity: number }
interface Face { sx: number; sy: number; x: number; scale: number }
const LAG = 50
const faces = ref<Face[]>([])
const springs: Spring[][] = []
let jellyRaf = 0
let jellyTimers: number[] = []
let jellyStart = 0
function springsFor(initial: number): Spring[][] {
  return items.value.map((_, i) => {
    const on = i === initial
    const value = on ? 1.2 : 1
    return [
      { value, target: value, velocity: 0 },
      { value, target: value, velocity: 0 },
      { value, target: value, velocity: 0 },
      { value: 0, target: 0, velocity: 0 },
    ]
  })
}
function aim(s: Spring, target: number, stiffness: number, damping: number) {
  s.target = target
  s.velocity += (target - s.value) * stiffness
  s.velocity *= damping
  s.value += s.velocity
}
function stopJelly() {
  if (jellyRaf) cancelAnimationFrame(jellyRaf)
  jellyTimers.forEach(window.clearTimeout)
  jellyRaf = 0
  jellyTimers = []
}
function resetJelly(initial: number) {
  stopJelly()
  springs.length = 0
  springs.push(...springsFor(initial))
  faces.value = springs.map((s) => ({ sx: s[0].value, sy: s[1].value, x: 0, scale: s[2].value }))
}
function startJelly(index: number) {
  jellyTimers.forEach(window.clearTimeout)
  jellyTimers = []
  if (!springs.length) resetJelly(selected.value)
  const k = 0.012 + clamp(props.wobble, 0, 100) / 100 * 0.028
  const damping = 0.55 + 0.25 * (1 - clamp(props.wobble, 0, 100) / 100)
  const widths = itemEls.value.map((el) => el?.getBoundingClientRect().width ?? 60)
  springs.forEach((s, i) => {
    const on = i === index
    const side = i < index ? -1 : 1
    const far = Math.abs(i - index)
    s[0].target = on ? 1.2 : 1
    s[1].target = on ? 1.2 : 1
    s[2].target = on ? 1.2 : 0.95
    s[3].target = 0
    s[3].velocity = 0
    jellyTimers.push(window.setTimeout(() => {
      s[3].target = on ? 0 : side * (widths[i] * 0.1 + 6)
    }, LAG + far * 22))
  })
  if (jellyRaf) cancelAnimationFrame(jellyRaf)
  jellyStart = performance.now()
  const tick = (now: number) => {
    const elapsed = now - jellyStart
    let moving = false
    const next = springs.map((s, i) => {
      const on = i === index
      const far = Math.abs(i - index)
      if (on || elapsed > LAG) aim(s[1], s[1].target, k * 0.86, 0.75)
      aim(s[0], s[0].target, k * 1.24, damping)
      aim(s[2], s[2].target, k, 0.82)
      if (on || elapsed > LAG + far * 22) aim(s[3], s[3].target, k, 0.86)
      for (const q of s) {
        if (Math.abs(q.target - q.value) > 0.0015 || Math.abs(q.velocity) > 0.0015) moving = true
      }
      return { sx: s[0].value, sy: s[1].value, x: s[3].value, scale: s[2].value }
    })
    faces.value = next
    jellyRaf = moving ? requestAnimationFrame(tick) : 0
  }
  jellyRaf = requestAnimationFrame(tick)
}
function jellyItemStyle(index: number): CSSProperties {
  const face = faces.value[index] ?? { sx: 1, sy: 1, x: 0, scale: 1 }
  return { transform: `translateX(${face.x.toFixed(2)}px)` }
}
function jellyFaceStyle(index: number): CSSProperties {
  const face = faces.value[index] ?? { sx: 1, sy: 1, x: 0, scale: 1 }
  const sx = face.sx * face.scale / 1.2
  const sy = face.sy * face.scale / 1.2
  return { transform: `scale(${sx.toFixed(4)}, ${sy.toFixed(4)})` }
}
watch(() => props.mode, (mode) => {
  if (mode === 'jelly') resetJelly(selected.value)
  else stopJelly()
  if (mode !== 'dock') { if (dotRaf) cancelAnimationFrame(dotRaf); dotRaf = 0; dotReady.value = false }
  else void nextTick(() => settleDot())
})
resetJelly(selected.value)

/* ── expand: measure the real tab, including its animated label ───────── */
const barEl = ref<HTMLElement | null>(null)
const tile = reactive({ x: 5, w: 94 })
let tileObserver: ResizeObserver | null = null
let tileRaf = 0
let tileTimer = 0
let tilePoll = 0
function measureTile() {
  const button = itemEls.value[selected.value]
  const bar = barEl.value
  if (!button || !bar) return
  const b = bar.getBoundingClientRect()
  const r = button.getBoundingClientRect()
  tile.x = r.left - b.left
  tile.w = r.width
}
function observeTile() {
  if (!tileObserver) return
  tileObserver.disconnect()
  if (barEl.value) tileObserver.observe(barEl.value)
  const button = itemEls.value[selected.value]
  if (button) tileObserver.observe(button)
}
watch([selected, () => props.mode, items, effectiveCorner], () => {
  if (props.mode !== 'expand') return
  void nextTick(() => {
    measureTile()
    observeTile()
    // Follow the label as its 0fr → 1fr column opens, then stop.
    cancelAnimationFrame(tileRaf)
    const start = performance.now()
    const follow = (now: number) => {
      measureTile()
      if (now - start < 660) tileRaf = requestAnimationFrame(follow)
      else tileRaf = 0
    }
    tileRaf = requestAnimationFrame(follow)
    // Throttled tabs can pause both the transition and its rAF loop, leaving
    // the tile at the old width. Poll briefly so a late layout still lands.
    window.clearInterval(tilePoll)
    window.clearTimeout(tileTimer)
    tilePoll = window.setInterval(measureTile, 80)
    tileTimer = window.setTimeout(() => {
      window.clearInterval(tilePoll)
      tilePoll = 0
      measureTile()
    }, 1400)
  })
})
onMounted(() => {
  window.addEventListener('resize', measureTile)
  if (typeof ResizeObserver !== 'undefined') {
    tileObserver = new ResizeObserver(measureTile)
    observeTile()
    void nextTick(() => { if (props.mode === 'expand') measureTile() })
  }
})
onBeforeUnmount(() => {
  cancelAnimationFrame(tileRaf)
  window.clearTimeout(tileTimer)
  window.clearInterval(tilePoll)
  window.removeEventListener('resize', measureTile)
  tileObserver?.disconnect()
})
const tileStyle = computed<CSSProperties>(() => ({
  width: `${tile.w}px`,
  transform: `translateX(${tile.x}px)`,
  transition: `transform 600ms cubic-bezier(0.22, ${(1 + clamp(props.bounce, 0, 100) / 100 * 0.38).toFixed(2)}, 0.36, 1), width 600ms cubic-bezier(0.22, 1, 0.36, 1)`,
}))

/* ── dock: one capture-phase pointer reader for mouse and touch ───────── */
const hovered = ref<number | null>(null)
const lastHovered = ref(0)
const tip = reactive({ x: 0, w: 64 })
const tipReady = ref(false)
const tipWord = ref<HTMLElement | null>(null)
let pointerDown = false
let choseOnTouch = false
function nearest(clientX: number): number | null {
  const items = barEl.value?.querySelectorAll<HTMLElement>('.fv-nav-item')
  if (!items?.length) return null
  let best = 0
  let gap = Infinity
  items.forEach((el, i) => {
    const r = el.getBoundingClientRect()
    const distance = Math.abs(clientX - (r.left + r.width / 2))
    if (distance < gap) { gap = distance; best = i }
  })
  return best
}
function track(event: PointerEvent) {
  if (event.pointerType !== 'mouse' && !pointerDown) return
  hovered.value = nearest(event.clientX)
}
function placeTip() {
  const bar = barEl.value
  const item = itemEls.value[lastHovered.value]
  const word = tipWord.value
  if (!bar || !item || !word) return
  const width = Math.ceil(word.scrollWidth) + 24
  tip.w = width
  tip.x = item.offsetLeft + item.offsetWidth / 2 - width / 2
  if (!tipReady.value) requestAnimationFrame(() => { tipReady.value = true })
}
watch(hovered, (value) => {
  if (value === null || value === lastHovered.value) return
  lastHovered.value = value
})
watch([lastHovered, items], () => void nextTick(placeTip))
onMounted(() => void nextTick(placeTip))
onMounted(() => {
  window.addEventListener('resize', onBarResize)
  void nextTick(() => { if (props.mode === 'dock') settleDot() })
})
onBeforeUnmount(() => window.removeEventListener('resize', onBarResize))
const tipStyle = computed<CSSProperties>(() => ({
  width: `${tip.w}px`,
  transform: `translateX(${tip.x}px)`,
}))
function dockFactor(index: number) {
  const distance = hovered.value === null ? 99 : Math.abs(index - hovered.value)
  const spread = Math.max(0, props.spread)
  return distance > spread ? 0 : (1 + Math.cos(Math.PI * distance / (spread + 1))) / 2
}
function dockGlyphStyle(index: number): CSSProperties {
  const f = dockFactor(index)
  const scale = 1 + Math.max(0, props.magnify - 1) * f
  return { transform: `translateY(${-props.lift * f}px) scale(${scale})` }
}
/* One dot for the whole dock: it sprints to the chosen item and overshoots. */
const dot = { value: 0, target: 0, velocity: 0 }
const dotView = ref(0)
const dotReady = ref(false)
let dotRaf = 0
function dotCenter(index: number): number | null {
  const el = itemEls.value[index]
  return el ? el.offsetLeft + el.offsetWidth / 2 : null
}
function settleDot(index = selected.value) {
  const center = dotCenter(index)
  if (center === null) return
  dot.value = dot.target = center
  dot.velocity = 0
  dotView.value = center
  dotReady.value = true
}
function startDockDot() {
  const center = dotCenter(selected.value)
  if (center === null) return
  if (!dotReady.value || reducedMotion()) { settleDot(); return }
  dot.target = center
  if (dotRaf) cancelAnimationFrame(dotRaf)
  const tick = () => {
    aim(dot, dot.target, 0.13, 0.71)
    dotView.value = dot.value
    dotRaf = Math.abs(dot.target - dot.value) > 0.01 || Math.abs(dot.velocity) > 0.01
      ? requestAnimationFrame(tick)
      : 0
  }
  dotRaf = requestAnimationFrame(tick)
}
const dockDotStyle = computed<CSSProperties>(() => ({
  transform: `translateX(${(dotView.value - 1.5).toFixed(2)}px)`,
}))

function onDockDownCapture(event: PointerEvent) {
  pointerDown = true
  choseOnTouch = false
  hovered.value = nearest(event.clientX)
}
function onDockUpCapture(event: PointerEvent) {
  if (pointerDown && event.pointerType !== 'mouse') {
    const index = nearest(event.clientX)
    if (index !== null) {
      choseOnTouch = true
      choose(index)
    }
  }
  pointerDown = false
  if (event.pointerType !== 'mouse') hovered.value = null
}
function onDockCancel() { pointerDown = false; hovered.value = null }
function onDockLeave() { if (!pointerDown) hovered.value = null }
function onBarResize() {
  if (props.mode === 'dock') settleDot()
}

const rootStyle = computed<CSSProperties>(() => ({
  '--nv-r': `${clamp(effectiveCorner.value, 0, 30)}px`,
} as CSSProperties))
</script>

<template>
  <div
    class="fv-nav"
    :class="[`fv-nav--${mode}`]"
    :style="rootStyle"
    :data-mode="mode"
    data-testid="navigation-bar"
    :data-axis="axis"
    :data-surface="resolvedSurface"
    :data-theme="theme"
  >
    <p v-if="heading" class="fv-nav-label">{{ heading }}</p>

    <div
      ref="barEl"
      class="fv-nav-bar"
      :style="mode === 'stretch' ? barStyle : undefined"
      role="tablist"
      :aria-label="ariaLabel"
      :aria-orientation="vertical ? 'vertical' : 'horizontal'"
      data-testid="navigation-tablist"
      @pointerdown.capture="mode === 'dock' && onDockDownCapture($event)"
      @pointermove.capture="mode === 'dock' && track($event)"
      @pointerup.capture="mode === 'dock' && onDockUpCapture($event)"
      @pointercancel.capture="mode === 'dock' && onDockCancel()"
      @pointerleave="mode === 'dock' && onDockLeave()"
    >
      <template v-if="mode === 'stretch'">
        <span class="fv-nav-ind" :data-phase="phase" :style="indicatorStyle" aria-hidden="true" />
      </template>
      <template v-else-if="mode === 'expand'">
        <span class="fv-nav-tile" :style="tileStyle" aria-hidden="true" />
      </template>

      <component
        v-for="(item, index) in items"
        :key="ids[index]"
        :is="itemTag(item)"
        :ref="(el: unknown) => setItemEl(el as Element | null, index)"
        v-bind="itemProps(item, index)"
        :data-near="mode === 'dock' && hovered !== null && Math.abs(index - hovered) <= 1 ? Math.abs(index - hovered) : undefined"
        :style="mode === 'jelly' ? jellyItemStyle(index) : undefined"
      >
        <slot name="icon" :item="item" :index="index" :active="selected === index">
          <span
            class="fv-nav-glyph"
            :style="mode === 'jelly' ? jellyFaceStyle(index) : mode === 'dock' ? dockGlyphStyle(index) : undefined"
          >
            <NavigationGlyph v-if="item.icon" :name="item.icon" :size="mode === 'stretch' ? 19 : 20" />
            <span v-else class="fv-nav-face-text">{{ item.label }}</span>
          </span>
        </slot>

        <span v-if="mode === 'expand'" class="fv-nav-name" aria-hidden="true"><span>{{ item.label }}</span></span>
      </component>

      <span
        v-if="mode === 'dock'"
        class="fv-nav-dock-dot"
        :data-ready="dotReady"
        :style="dockDotStyle"
        aria-hidden="true"
      />

      <span
        v-if="mode === 'dock' && tooltips && items.length"
        class="fv-nav-tip"
        :data-on="hovered !== null"
        :data-ready="tipReady"
        :style="tipStyle"
        aria-hidden="true"
      ><span ref="tipWord">{{ items[lastHovered]?.label ?? '' }}</span></span>
    </div>
  </div>
</template>
