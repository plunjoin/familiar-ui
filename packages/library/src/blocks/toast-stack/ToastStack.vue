<script setup lang="ts">
/* ══ Toast Stack — three notifications, one spring ═══════════════════════
 *
 * The newest toast sits in front; the two before it are tucked behind with
 * a sliver showing above it, a step smaller each. Point at the stack and it
 * fans out into a list; move away and it gathers back up. Dismiss one and
 * it slides away while a fresh one rises in at the front, so the stack
 * never runs out. Pressing an action can turn that toast into its resolved
 * self in place.
 *
 * ── ONE SPRING, THREE PLACES ───────────────────────────────────────────
 * A toast's place is worked out from how far back it is and whether the
 * stack is open, and a spring moves it there. Opening, closing, a toast
 * leaving and the next arriving are all the same move — every toast
 * heading for its new place on the same spring, a touch under critical so
 * it settles with a hint of give. The source block's stiffness/damping
 * pair (380 / 34, mass 1) is kept exactly.
 *
 * ── THE FRAME IS THE OPEN LIST ─────────────────────────────────────────
 * The stack opens about its middle, so the front toast moves down when it
 * opens. Hovering the toasts themselves would let the list slide out from
 * under the pointer and close again; the frame is the list's own size, so
 * hovering the frame is hovering the list. Pointer over/out uses a
 * containment test rather than enter/leave, so scripted pointer events
 * (which may leave with no relatedTarget) behave the same way.
 */
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type CSSProperties,
} from 'vue'
import { defaultToastPool, defaultToasts } from './defaults'
import { CircleCheckIcon, CircleXIcon, InfoIcon, TriangleAlertIcon, XIcon } from './icons'
import { ensureToastStackStyles } from './styles'
import type {
  ToastKind,
  ToastStackAction,
  ToastStackDismiss,
  ToastStackItem,
  ToastStackPalette,
  ToastStackProps,
} from './types'

defineOptions({ name: 'ToastStack' })
ensureToastStackStyles()

const props = withDefaults(defineProps<ToastStackProps>(), {
  peek: 14,
  gap: 10,
  corner: 20,
  width: 300,
  stroke: false,
  ariaLabel: 'Notifications',
})

const emit = defineEmits<{
  dismiss: [event: ToastStackDismiss]
  action: [event: ToastStackAction]
}>()

/* ── geometry ─────────────────────────────────────────────────────────── */
const TOAST_HEIGHT = 64
const LEAVE_MS = 220
/* the source's spring: a touch under critical, no wobble */
const SPRING_STIFFNESS = 380
const SPRING_DAMPING = 34
const SPRING_MASS = 1

interface LiveToast extends ToastStackItem {
  uid: number
  kind: ToastKind
}

interface Spring {
  value: number
  velocity: number
  target: number
}

interface Place {
  y: number
  scale: number
}

const finite = (value: number, fallback: number) => (Number.isFinite(value) ? value : fallback)
const peek = computed(() => Math.max(0, finite(props.peek, 14)))
const gap = computed(() => Math.max(0, finite(props.gap, 10)))
const corner = computed(() => Math.max(0, finite(props.corner, 20)))
const width = computed(() => Math.max(0, finite(props.width, 300)))

let uidSeed = 0
let next = 0

function live(item: ToastStackItem): LiveToast {
  return { ...item, kind: item.kind ?? 'info', uid: uidSeed++ }
}

function sourceToasts(): ToastStackItem[] {
  return props.toasts && props.toasts.length ? props.toasts : defaultToasts
}

const stack = ref<LiveToast[]>(sourceToasts().map(live))
next = stack.value.length

/* Replacements: an explicit pool, else the supplied toasts, else the
 * source block's five-toast demo pool. */
const pool = computed<ToastStackItem[]>(() => {
  if (props.pool && props.pool.length) return props.pool
  if (props.toasts && props.toasts.length) return props.toasts
  return defaultToastPool
})

const count = computed(() => Math.max(1, stack.value.length))
const listHeight = computed(() => count.value * TOAST_HEIGHT + (count.value - 1) * gap.value)
const stackHeight = computed(() => TOAST_HEIGHT + (count.value - 1) * peek.value)

/** Where a toast sits, front first. Closed, the stack is centred in the
 *  list's frame; open, the list itself fills it. */
function place(index: number): Place {
  const n = count.value
  if (open.value) {
    /* the list fills the frame: front at the bottom, the rest above it */
    return { y: (n - 1 - index) * (TOAST_HEIGHT + gap.value), scale: 1 }
  }
  const top = (listHeight.value - stackHeight.value) / 2
  const depth = Math.min(index, n - 1)
  return { y: top + (n - 1 - depth) * peek.value, scale: 1 - depth * 0.05 }
}

/* ── one spring per toast, driven on one frame loop ───────────────────── */
const open = ref(false)
const leaving = ref<number | null>(null)
const entering = ref<number | null>(null)
const layout = ref<Record<number, Place>>({})
const springs = new Map<number, { y: Spring; scale: Spring }>()
let frame = 0
let previous = 0

const springAt = (value: number): Spring => ({ value, velocity: 0, target: value })

function tick(spring: Spring, dtMs: number, instant: boolean): boolean {
  if (instant) {
    spring.value = spring.target
    spring.velocity = 0
    return true
  }
  const seconds = Math.min(Math.max(dtMs, 0), 50) / 1000
  const steps = Math.max(1, Math.ceil(seconds / 0.008))
  const h = seconds / steps
  for (let i = 0; i < steps; i++) {
    const acceleration =
      (-SPRING_STIFFNESS * (spring.value - spring.target) - SPRING_DAMPING * spring.velocity) / SPRING_MASS
    spring.velocity += acceleration * h
    spring.value += spring.velocity * h
  }
  if (Math.abs(spring.target - spring.value) < 0.05 && Math.abs(spring.velocity) < 0.5) {
    spring.value = spring.target
    spring.velocity = 0
    return true
  }
  return false
}

function syncLayout() {
  const nextLayout: Record<number, Place> = {}
  for (const toast of stack.value) {
    const spring = springs.get(toast.uid)
    if (spring) nextLayout[toast.uid] = { y: spring.y.value, scale: spring.scale.value }
  }
  layout.value = nextLayout
}

function retarget(seedUid?: number) {
  stack.value.forEach((toast, index) => {
    const target = place(index)
    let spring = springs.get(toast.uid)
    if (!spring) {
      spring = {
        y: springAt(seedUid === toast.uid ? target.y + 24 : target.y),
        scale: springAt(seedUid === toast.uid ? 1 : target.scale),
      }
      springs.set(toast.uid, spring)
    }
    spring.y.target = target.y
    spring.scale.target = target.scale
  })
  for (const uid of [...springs.keys()]) {
    if (!stack.value.some((toast) => toast.uid === uid)) springs.delete(uid)
  }
  if (still.value) {
    for (const spring of springs.values()) {
      for (const part of [spring.y, spring.scale]) {
        part.value = part.target
        part.velocity = 0
      }
    }
    syncLayout()
    return
  }
  syncLayout()
  if (typeof requestAnimationFrame === 'function' && !frame) {
    previous = 0
    frame = requestAnimationFrame(drive)
  }
}

function drive(now: number) {
  const dt = previous ? now - previous : 16.67
  previous = now
  let settled = true
  for (const spring of springs.values()) {
    if (!tick(spring.y, dt, still.value)) settled = false
    if (!tick(spring.scale, dt, still.value)) settled = false
  }
  syncLayout()
  if (settled) {
    frame = 0
    previous = 0
    return
  }
  frame = requestAnimationFrame(drive)
}

watch(open, () => retarget())
watch([peek, gap], () => retarget())
watch(() => props.toasts, (value) => {
  if (value) reset(value)
}, { deep: true })

/* ── stillness and theme, read from the page once ─────────────────────── */
const still = ref(false)
const theme = ref<'light' | 'dark'>('light')
let motionQuery: MediaQueryList | null = null
let themeQuery: MediaQueryList | null = null
let themeObserver: MutationObserver | null = null

function readMotion() {
  still.value = !!motionQuery?.matches
  if (!still.value) return
  for (const spring of springs.values()) {
    for (const part of [spring.y, spring.scale]) {
      part.value = part.target
      part.velocity = 0
    }
  }
  if (frame) {
    cancelAnimationFrame(frame)
    frame = 0
    previous = 0
  }
  syncLayout()
}

function readTheme() {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  const explicit =
    root.dataset.theme ??
    (root.classList.contains('dark') ? 'dark' : root.classList.contains('light') ? 'light' : '')
  if (explicit === 'dark' || explicit === 'light') theme.value = explicit
  else theme.value = themeQuery?.matches ? 'dark' : 'light'
}

/* ── dismissal and refill ─────────────────────────────────────────────── */
let leaveTimer = 0

function expose(toast: LiveToast): ToastStackItem {
  const { uid, ...item } = toast
  return item
}

function dismiss(toast: LiveToast) {
  if (leaving.value !== null) return
  const index = stack.value.findIndex((entry) => entry.uid === toast.uid)
  if (index < 0) return
  emit('dismiss', { toast: expose(toast), index })
  leaving.value = toast.uid
  leaveTimer = window.setTimeout(() => {
    leaveTimer = 0
    const rest = stack.value.filter((entry) => entry.uid !== toast.uid)
    const replacements = pool.value
    const pick = replacements[next % replacements.length] ?? replacements[0]
    next += 1
    const added = live(pick)
    stack.value = [added, ...rest]
    leaving.value = null
    entering.value = added.uid
    retarget(added.uid)
    /* Let the browser paint the seeded position once, then fade the new
       toast in while its spring rises it from below the front. */
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (entering.value === added.uid) entering.value = null
      })
    })
  }, LEAVE_MS)
}

function runAction(toast: LiveToast) {
  const index = stack.value.findIndex((entry) => entry.uid === toast.uid)
  emit('action', { toast: expose(toast), index })
  if (!toast.resolve) return
  const patch = toast.resolve
  stack.value = stack.value.map((entry) => {
    if (entry.uid !== toast.uid) return entry
    const merged = { ...entry, ...patch, uid: entry.uid, id: entry.id }
    if (!patch.kind) merged.kind = entry.kind
    return merged
  })
}

function reset(items: ToastStackItem[] = sourceToasts()) {
  window.clearTimeout(leaveTimer)
  leaveTimer = 0
  leaving.value = null
  entering.value = null
  springs.clear()
  stack.value = items.map(live)
  next = stack.value.length
  retarget()
}

/* ── hover and focus keep the list open while the pointer stays inside ── */
const rootEl = ref<HTMLElement | null>(null)

function onPointerOver() {
  if (!open.value) open.value = true
}
function onPointerOut(event: PointerEvent) {
  const to = event.relatedTarget as Node | null
  if (!to || !rootEl.value?.contains(to)) open.value = false
}
function onFocusIn() {
  if (!open.value) open.value = true
}
function onFocusOut(event: FocusEvent) {
  const to = event.relatedTarget as Node | null
  if (!to || !rootEl.value?.contains(to)) open.value = false
}

/* ── presentation ─────────────────────────────────────────────────────── */
const ICONS = {
  success: CircleCheckIcon,
  info: InfoIcon,
  error: CircleXIcon,
  warning: TriangleAlertIcon,
} as const

function iconFor(kind: ToastKind) {
  return ICONS[kind]
}

const rootStyle = computed<CSSProperties>(() => {
  const style: Record<string, string> = {
    height: `${listHeight.value}px`,
    '--tst-r': `${corner.value}px`,
    '--tst-w': `${width.value}px`,
  }
  const palette: ToastStackPalette = props.palette ?? {}
  if (palette.ink) style['--tst-ink'] = palette.ink
  if (palette.slab) style['--tst-slab'] = palette.slab
  if (palette.accent) style['--tst-accent'] = palette.accent
  if (palette.success) style['--tst-success'] = palette.success
  if (palette.error) style['--tst-error'] = palette.error
  if (palette.warning) style['--tst-warning'] = palette.warning
  if (palette.info) style['--tst-info'] = palette.info
  return style as CSSProperties
})

function slotStyle(toast: LiveToast, index: number): CSSProperties {
  const placeAt = layout.value[toast.uid] ?? place(index)
  return {
    zIndex: String(stack.value.length - index),
    transform: `translate3d(0, ${placeAt.y.toFixed(3)}px, 0) scale(${placeAt.scale.toFixed(4)})`,
  }
}

/* ── lifecycle ────────────────────────────────────────────────────────── */
retarget()

onMounted(() => {
  motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null
  motionQuery?.addEventListener?.('change', readMotion)
  readMotion()

  themeQuery = window.matchMedia?.('(prefers-color-scheme: dark)') ?? null
  themeQuery?.addEventListener?.('change', readTheme)
  readTheme()
  if (typeof MutationObserver !== 'undefined') {
    themeObserver = new MutationObserver(readTheme)
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'class'],
    })
  }

  retarget()
})

onBeforeUnmount(() => {
  window.clearTimeout(leaveTimer)
  if (frame) cancelAnimationFrame(frame)
  motionQuery?.removeEventListener?.('change', readMotion)
  themeQuery?.removeEventListener?.('change', readTheme)
  themeObserver?.disconnect()
})

defineExpose({ reset })
</script>

<template>
  <div
    ref="rootEl"
    class="fv-tst"
    :data-theme="theme"
    :data-open="open ? 'true' : undefined"
    :data-stroke="stroke ? 'on' : undefined"
    :style="rootStyle"
    role="region"
    :aria-label="ariaLabel"
    @pointerover="onPointerOver"
    @pointerout="onPointerOut"
    @focusin="onFocusIn"
    @focusout="onFocusOut"
  >
    <div
      v-for="(toast, index) in stack"
      :key="toast.uid"
      class="fv-tst-slot"
      :data-front="index === 0 ? 'true' : undefined"
      :style="slotStyle(toast, index)"
      :aria-hidden="!open && index !== 0 ? 'true' : undefined"
    >
      <div
        class="fv-tst-toast"
        :data-kind="toast.kind"
        :data-leaving="leaving === toast.uid ? 'true' : undefined"
        :data-entering="entering === toast.uid ? 'true' : undefined"
      >
        <span class="fv-tst-icon"><component :is="iconFor(toast.kind)" /></span>
        <span class="fv-tst-text">
          <b>{{ toast.title }}</b>
          <span class="fv-tst-body">{{ toast.body }}</span>
        </span>
        <button
          v-if="toast.action"
          type="button"
          class="fv-tst-act"
          :tabindex="open || index === 0 ? 0 : -1"
          @click="runAction(toast)"
        >{{ toast.action }}</button>
        <button
          type="button"
          class="fv-tst-x"
          :aria-label="`Dismiss ${toast.title}`"
          :tabindex="open || index === 0 ? 0 : -1"
          @click="dismiss(toast)"
        >
          <XIcon />
        </button>
      </div>
    </div>
  </div>
</template>
