<script setup lang="ts">
/* ══ Message Actions — the message becomes its own emoji picker ═════════
 *
 * One surface, two contents. Opening, the message's pill eases to the
 * width of the emoji row while its words fade and blur away and the emoji
 * rise in, one after another; closing runs it back. Nothing appears from
 * nowhere above the row — the thing you were reacting to is what offers
 * the reactions.
 *
 * A reaction travels: the chip it is going to is laid out first, with its
 * emoji held back, so the landing spot is a real measured place; then a
 * copy arcs there from where you picked it, and only when it lands does
 * the chip show it and the count roll.
 *
 * Chips others left sit plain; the ones you are in are tinted. Press a
 * chip to add yourself, or to take yourself off — at nobody left it
 * shrinks away.
 */
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type ComponentPublicInstance,
  type CSSProperties,
  type PropType,
} from 'vue'
import MessageDeck from '../messages/MessageDeck.vue'
import ReactionGlyph from './ReactionGlyph.vue'
import { MoreIcon, ReplyIcon, SmilePlusIcon } from './icons'
import { REACTION_SETS } from './sets'
import { ensureMessageActionsStyles } from './styles'
import type { MessageActionsPalette, MessageMenuSelect, MessageMenuItem, ReactionChange, ReactionChip } from './types'
import type { MessageQuickAction, MessageQuickActionSelect, ReactionOption, ReactionSetName } from './types'

defineOptions({ name: 'MessageActions' })
ensureMessageActionsStyles()

/* Runtime prop declarations keep the generated `.d.ts` self-contained:
 * every prop type is a named import or a built-in, so declaration emit never
 * has to name a local interface from inside this SFC. `./types` mirrors this
 * shape as the public `MessageActionsProps` interface. */
const props = defineProps({
  /** How much the emoji under the pointer swells, 0..100. */
  magnify: { type: Number, default: 50 },
  /** How springy the pill and the chip landings are, 0..100. */
  bounce: { type: Number, default: 45 },
  /** Built-in emoji set, or a name from a custom set. */
  set: { type: String as PropType<ReactionSetName | (string & {})>, default: 'Work' },
  /** Corner radius of the closed message pill, in px. */
  corner: { type: Number, default: 20 },
  /** The message people are reacting to. */
  message: { type: String, default: 'Shipped the new onboarding flow' },
  /** A custom emoji row; only used when the picker is on. */
  emoji: { type: Array as PropType<ReactionOption[]> },
  /** Show the optional emoji picker. */
  picker: { type: Boolean, default: false },
  /** Reactions present on first mount. */
  initial: { type: Array as PropType<ReactionChip[]> },
  /** Items of the customizable right-click menu. */
  menu: { type: Array as PropType<MessageMenuItem[]> },
  /** Quick actions revealed beside the message on hover. */
  quickActions: { type: Array as PropType<MessageQuickAction[]> },
  /** Ink, slab and accent colors. */
  palette: { type: Object as PropType<MessageActionsPalette> },
  /** Accessible name of the message actions group. */
  ariaLabel: { type: String, default: 'Message actions' },
  /** Which edge the message sits on. `end` mirrors the actions and chips. */
  align: { type: String as PropType<'start' | 'end'>, default: 'start' },
  /** Pictures shown as the message when there are no words, so a picture-only
   *  message still carries the hover actions, menu and reaction picker. */
  images: { type: Array as PropType<{ url: string; alt?: string }[]> },
})

const emit = defineEmits<{
  change: [event: ReactionChange]
  menuSelect: [event: MessageMenuSelect]
  quickAction: [event: MessageQuickActionSelect]
}>()

const EMO = 34
const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, Number.isFinite(value) ? value : low))

const emo = computed<ReactionOption[]>(() =>
  props.emoji ?? REACTION_SETS[props.set as ReactionSetName] ?? REACTION_SETS.Work,
)
/** Emoji are opt-in: without `picker` the message carries no emoji at all. */
const hasPicker = computed(() => props.picker === true && emo.value.length > 0)
const menu = computed<MessageMenuItem[]>(() => props.menu ?? [])

/** Two quick actions float beside the message on hover: a "more" button
 *  that opens the custom menu, and a reply arrow. Both are replaceable. */
const quickActions = computed<MessageQuickAction[]>(() => props.quickActions ?? [
  { id: 'more', label: 'More actions', icon: 'more', opensMenu: true },
  { id: 'reply', label: 'Reply', icon: 'reply' },
])

/* Keep the quick actions alive briefly after the pointer leaves the message,
 * so the gap between the message and the buttons is forgiving. */
const actionsVisible = ref(false)
const actionsSide = ref<'right' | 'left'>(props.align === 'end' ? 'left' : 'right')
let actionsTimer = 0

/* Beside a right-aligned chat bubble there may be no room to the right.
 * Pick whichever side of the message has room for the whole button row. */
function updateActionsSide() {
  const root = rootEl.value
  const row = root?.querySelector('.fv-rxn-msg-row')
  const bubble = root?.querySelector('.fv-rxn-morph')
  const actions = root?.querySelector('.fv-rxn-actions') as HTMLElement | null
  if (!root || !row || !bubble || !actions || typeof window === 'undefined') return
  /* A message pinned to one edge of a conversation prefers the open side:
     the reader's own bubble puts its actions on the left, the other person's
     on the right. Only a wall closer than the buttons overrides that.
     Measure from the bubble itself: the row stretches to the far edge of a
     right-aligned message, so its left edge is not where the bubble starts. */
  const preferred: 'right' | 'left' = props.align === 'end' ? 'left' : 'right'
  const clipper = (root.closest('.chat-log, .demo-shell, .lab-stage, .fv-msg-log') ?? root.parentElement)?.getBoundingClientRect()
  const left = Math.max(0, clipper?.left ?? 0)
  const right = Math.min(window.innerWidth, clipper?.right ?? window.innerWidth)
  const box = bubble.getBoundingClientRect()
  const needed = actions.offsetWidth + 2
  const room = preferred === 'right' ? right - box.right : box.left - left
  actionsSide.value = room >= needed ? preferred : (preferred === 'right' ? 'left' : 'right')
}

function revealActions() {
  window.clearTimeout(actionsTimer)
  updateActionsSide()
  actionsVisible.value = true
  /* The side may swap the button row from one edge of the message to the
   * other; measure again with the final width and padding. */
  void nextTick(updateActionsSide)
}
function hideActionsSoon() {
  window.clearTimeout(actionsTimer)
  actionsTimer = window.setTimeout(() => { actionsVisible.value = false }, 220)
}

/* ── stillness and theme, read from the page once ─────────────────────── */
const still = ref(false)
const theme = ref<'light' | 'dark'>('light')
let motionQuery: MediaQueryList | null = null
let themeQuery: MediaQueryList | null = null
let themeObserver: MutationObserver | null = null

function readTheme() {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  const explicit =
    root.dataset.theme ??
    (root.classList.contains('dark') ? 'dark' : root.classList.contains('light') ? 'light' : '')
  if (explicit === 'dark' || explicit === 'light') theme.value = explicit
  else theme.value = themeQuery?.matches ? 'dark' : 'light'
}
function readMotion() {
  still.value = !!motionQuery?.matches
  if (!still.value) return
  stopFlight()
  flight.value = null
  chips.value = chips.value.map((chip) => ({ ...chip, landing: false }))
}

/* ── reactions ────────────────────────────────────────────────────────── */
interface Chip {
  emoji: string
  n: number
  mine: boolean
  landing: boolean
}

function initialChips(): Chip[] {
  const source: ReactionChip[] = props.initial ?? []
  return source
    .map((chip) => ({
      emoji: chip.emoji,
      n: Math.max(0, Math.floor(chip.count)),
      mine: !!chip.mine,
      landing: false,
    }))
    .filter((chip) => chip.n > 0)
}

const chips = ref<Chip[]>(initialChips())
const open = ref(false)
const hx = ref<number | null>(null)
const landed = ref<string | null>(null)

interface Flight {
  emoji: string
  fx: number
  fy: number
  tx: number
  ty: number
}
const flight = ref<Flight | null>(null)

let pending: { emoji: string; fx: number; fy: number } | null = null
let landTimer = 0

function emitChange() {
  emit('change', {
    reactions: chips.value.map(({ emoji, n, mine }) => ({ emoji, count: n, mine })),
  })
}

/* ── opening and closing the pill ─────────────────────────────────────── */
const rootEl = ref<HTMLElement | null>(null)
const pillEl = ref<HTMLElement | null>(null)
const addEl = ref<HTMLButtonElement | null>(null)
let shutTimer = 0

function show() {
  window.clearTimeout(shutTimer)
  closeMenu()
  if (!open.value) open.value = true
}
function hide(ms = 0) {
  window.clearTimeout(shutTimer)
  if (ms <= 0) {
    open.value = false
    hx.value = null
    return
  }
  shutTimer = window.setTimeout(() => {
    open.value = false
    hx.value = null
  }, ms)
}
function onEscape() {
  if (menuOpen.value) {
    closeMenu(true)
    return
  }
  if (!open.value) return
  hide()
  addEl.value?.focus()
}

/* A press anywhere outside the button and the message shuts the pill. */
function onAway(event: PointerEvent) {
  const target = event.target as Node
  const wrap = rootEl.value?.querySelector('.fv-rxn-add-wrap')
  const msg = rootEl.value?.querySelector('.fv-rxn-morph')
  if (wrap && !wrap.contains(target) && !msg?.contains(target)) hide()
}
watch(open, (value) => {
  if (value) document.addEventListener('pointerdown', onAway, true)
  else document.removeEventListener('pointerdown', onAway, true)
})
watch(hasPicker, (value) => {
  if (!value && open.value) hide()
})

/* ── the customizable right-click menu ────────────────────────────────── */
const menuOpen = ref(false)
const menuPos = ref({ x: 0, y: 0 })
const menuEl = ref<HTMLElement | null>(null)
let menuAnchor = { x: 0, y: 0 }
let menuReturnFocus: HTMLElement | null = null

function placeMenu(x: number, y: number) {
  if (typeof window === 'undefined') return
  const pad = 8
  const width = menuEl.value?.offsetWidth || 184
  const height = menuEl.value?.offsetHeight || 160
  menuPos.value = {
    x: Math.max(pad, Math.min(x, window.innerWidth - width - pad)),
    y: Math.max(pad, Math.min(y, window.innerHeight - height - pad)),
  }
}

function openMenuAt(x: number, y: number) {
  if (!menu.value.length) return
  if (open.value) hide()
  /* A menu opened from another menu's item would otherwise be dismissed
   * by the first menu's capture-phase outside-pointerdown listener. */
  closeMenu()
  menuAnchor = { x, y }
  menuReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
  menuPos.value = { x, y }
  menuOpen.value = true
  void nextTick(() => {
    placeMenu(menuAnchor.x, menuAnchor.y)
    menuEl.value?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus()
  })
}

function openMenuFrom(el: HTMLElement) {
  const box = el.getBoundingClientRect()
  openMenuAt(box.right + 4, box.bottom + 6)
}

function closeMenu(restore = false) {
  if (!menuOpen.value) return
  menuOpen.value = false
  menuAnchor = { x: 0, y: 0 }
  if (restore && menuReturnFocus?.isConnected) menuReturnFocus.focus({ preventScroll: true })
  menuReturnFocus = null
}

function chooseMenuItem(item: MessageMenuItem) {
  if (item.disabled) return
  emit('menuSelect', { id: item.id, item })
  closeMenu(true)
}

function onContextMenu(event: MouseEvent) {
  if (!menu.value.length) return
  event.preventDefault()
  openMenuAt(event.clientX, event.clientY)
}

function onMenuAway(event: PointerEvent) {
  const target = event.target as Node | null
  if (!target) return
  if (menuEl.value?.contains(target)) return
  if (target instanceof Element && target.closest('.fv-rxn-action')) return
  closeMenu()
}

const closeMenuOnScroll = () => closeMenu()

function onMenuKey(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    closeMenu(true)
    return
  }
  if (event.key === 'Tab') {
    closeMenu()
    return
  }
  const items = [...(menuEl.value?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])]
  if (!items.length) return
  const current = items.indexOf(document.activeElement as HTMLButtonElement)
  let target = -1
  if (event.key === 'ArrowDown') target = current < 0 ? 0 : (current + 1) % items.length
  else if (event.key === 'ArrowUp') target = current <= 0 ? items.length - 1 : current - 1
  else if (event.key === 'Home') target = 0
  else if (event.key === 'End') target = items.length - 1
  if (target >= 0) {
    event.preventDefault()
    items[target]?.focus()
  }
}

watch(menuOpen, (value) => {
  if (value) {
    document.addEventListener('pointerdown', onMenuAway, true)
    window.addEventListener('resize', closeMenuOnScroll)
    window.addEventListener('scroll', closeMenuOnScroll, true)
  } else {
    document.removeEventListener('pointerdown', onMenuAway, true)
    window.removeEventListener('resize', closeMenuOnScroll)
    window.removeEventListener('scroll', closeMenuOnScroll, true)
  }
})

function onQuickAction(action: MessageQuickAction, event: MouseEvent) {
  if (action.opensMenu && menu.value.length) {
    if (menuOpen.value) {
      closeMenu(true)
      return
    }
    openMenuFrom(event.currentTarget as HTMLElement)
    return
  }
  emit('quickAction', { id: action.id, action })
}

/* ── the message's own width, so the pill can spring to and from it ───── */
const textEl = ref<HTMLElement | null>(null)
const textW = ref(0)
let textObserver: ResizeObserver | null = null

function measureText() {
  if (!textEl.value) return
  const styles = window.getComputedStyle(textEl.value)
  wrapping.value = styles.whiteSpace !== 'nowrap'
  if (wrapping.value) {
    /* A wrapping message already owns its width: let the pill size itself
     * from that text instead of pinning it to one measured line. */
    textW.value = 0
  } else {
    const natural = Math.max(textEl.value.scrollWidth, textEl.value.offsetWidth)
    if (natural > 0) textW.value = natural
  }
  /* Right-aligned chat bubbles need the action row on their left even before
   * the first hover; otherwise it is laid outside the conversation at rest. */
  updateActionsSide()
}
watch(() => props.message, async () => {
  await nextTick()
  measureText()
})
onMounted(() => {
  measureText()
  if (typeof ResizeObserver !== 'undefined' && textEl.value) {
    textObserver = new ResizeObserver(measureText)
    textObserver.observe(textEl.value)
  }
})

/* ── hover: one emoji at a time ───────────────────────────────────────── */
const on = computed(() => {
  if (hx.value === null) return -1
  return Math.max(0, Math.min(emo.value.length - 1, Math.floor((hx.value - 6) / EMO)))
})

/* A gentle lift, not a balloon: 1.17 at the default, 1.34 at the top. */
function swell(index: number) {
  return index === on.value && !still.value ? 1 + (clamp(props.magnify, 0, 100) / 100) * 0.34 : 1
}
function emoStyle(index: number): CSSProperties {
  return { '--s': swell(index), '--i': index } as CSSProperties
}

/* Where a finger is along the pill, in the pill's own pixels. */
function along(clientX: number): number | null {
  const pill = pillEl.value
  if (!pill) return null
  const box = pill.getBoundingClientRect()
  const scale = box.width / pill.offsetWidth || 1
  const x = (clientX - box.left) / scale
  return x < 0 || x > pill.offsetWidth ? null : x
}
function pillMove(event: PointerEvent) {
  const el = event.currentTarget as HTMLElement
  const box = el.getBoundingClientRect()
  const scale = box.width / el.offsetWidth || 1
  hx.value = (event.clientX - box.left) / scale
}
function onPillKey(event: KeyboardEvent) {
  const count = emo.value.length
  if (!count) return
  let target = -1
  if (event.key === 'ArrowRight') target = (on.value < 0 ? 0 : on.value + 1) % count
  else if (event.key === 'ArrowLeft') target = on.value <= 0 ? count - 1 : on.value - 1
  else if (event.key === 'Home') target = 0
  else if (event.key === 'End') target = count - 1
  if (target < 0) return
  event.preventDefault()
  hx.value = 6 + target * EMO + EMO / 2
  emoEls.value[target]?.focus()
}
const emoEls = ref<(HTMLElement | null)[]>([])
function setEmoEl(el: Element | ComponentPublicInstance | null, index: number) {
  emoEls.value[index] = el as HTMLElement | null
}

/* ── picking ──────────────────────────────────────────────────────────── */
function local(rect: DOMRect) {
  const root = rootEl.value
  if (!root) return { x: 0, y: 0 }
  const box = root.getBoundingClientRect()
  const scale = box.width / root.offsetWidth || 1
  return {
    x: (rect.left + rect.width / 2 - box.left) / scale,
    y: (rect.top + rect.height / 2 - box.top) / scale,
  }
}

function pick(emoji: string, from: HTMLElement) {
  const at = local(from.getBoundingClientRect())
  open.value = false
  hx.value = null
  const had = chips.value.find((chip) => chip.emoji === emoji)
  if (had?.mine) return
  pending = { emoji, fx: at.x, fy: at.y }
  chips.value = had
    ? chips.value.map((chip) =>
        chip.emoji === emoji
          ? { ...chip, n: chip.n + 1, mine: true, landing: !still.value }
          : chip,
      )
    : [...chips.value, { emoji, n: 1, mine: true, landing: !still.value }]
  emitChange()
}

function onEmojiClick(option: ReactionOption, event: MouseEvent) {
  const from = (event.currentTarget as HTMLElement | null) ?? pillEl.value
  if (from) pick(option.emoji, from)
}

/* The chip is laid out now: measure where the emoji lands and send the
 * copy there. */
const chipEmojiEls = new Map<string, HTMLElement>()
function setChipEmoji(el: Element | ComponentPublicInstance | null, emoji: string) {
  if (el) chipEmojiEls.set(emoji, el as HTMLElement)
  else chipEmojiEls.delete(emoji)
}

watch(chips, () => {
  const p = pending
  if (!p) return
  pending = null
  if (still.value) {
    settleLanding(p.emoji)
    return
  }
  const el = chipEmojiEls.get(p.emoji)
  if (!el) {
    settleLanding(p.emoji)
    return
  }
  const to = local(el.getBoundingClientRect())
  flight.value = { emoji: p.emoji, fx: p.fx, fy: p.fy, tx: to.x, ty: to.y }
}, { flush: 'post' })

function settleLanding(emoji: string) {
  chips.value = chips.value.map((chip) =>
    chip.emoji === emoji ? { ...chip, landing: false } : chip,
  )
}

watch(() => props.initial, () => {
  chips.value = initialChips()
}, { deep: true })

/* ── the flight: an arc from the pill to the chip ─────────────────────── */
const flyEl = ref<HTMLElement | null>(null)
let flightAnim: Animation | null = null
let flightTimer = 0

function stopFlight() {
  window.clearTimeout(flightTimer)
  const anim = flightAnim
  flightAnim = null
  if (anim && anim.playState !== 'idle' && anim.playState !== 'finished') anim.cancel()
}

function flightKeyframes(f: Flight): Keyframe[] {
  return [
    {
      offset: 0,
      transform: `translate(${f.fx}px, ${f.fy}px) scale(1.4) rotate(0deg)`,
    },
    {
      offset: 0.45,
      transform: `translate(${(f.fx + f.tx) / 2}px, ${Math.min(f.fy, f.ty) - 46}px) scale(1.25) rotate(-14deg)`,
    },
    {
      offset: 1,
      transform: `translate(${f.tx}px, ${f.ty}px) scale(1) rotate(0deg)`,
    },
  ]
}

function startFlight(f: Flight) {
  stopFlight()
  const el = flyEl.value
  const throttled = typeof document !== 'undefined' && document.visibilityState === 'hidden'
  if (!el || still.value || throttled || typeof el.animate !== 'function') {
    land()
    return
  }
  flightAnim = el.animate(flightKeyframes(f), {
    duration: 600,
    easing: 'cubic-bezier(0.35, 0, 0.3, 1)',
    fill: 'forwards',
  })
  flightAnim.onfinish = () => land()
  flightTimer = window.setTimeout(() => {
    if (flight.value === f) land()
  }, 660)
}

function land() {
  const f = flight.value
  stopFlight()
  flight.value = null
  if (!f) return
  settleLanding(f.emoji)
  landed.value = f.emoji
  window.clearTimeout(landTimer)
  landTimer = window.setTimeout(() => {
    if (landed.value === f.emoji) landed.value = null
  }, 700)
}

watch(flight, (f) => {
  if (f) startFlight(f)
}, { flush: 'post' })

/* ── pressing a chip: in, or out ──────────────────────────────────────── */
function press(emoji: string) {
  const current = chips.value.find((chip) => chip.emoji === emoji)
  if (!current) return
  if (current.mine) {
    chips.value = chips.value
      .map((chip) => (chip.emoji === emoji ? { ...chip, n: chip.n - 1, mine: false } : chip))
      .filter((chip) => chip.n > 0)
  } else {
    chips.value = chips.value.map((chip) =>
      chip.emoji === emoji ? { ...chip, n: chip.n + 1, mine: true } : chip,
    )
    landed.value = emoji
    window.clearTimeout(landTimer)
    landTimer = window.setTimeout(() => {
      if (landed.value === emoji) landed.value = null
    }, 700)
  }
  emitChange()
}

/* A count whose digits roll. */
function shownCount(chip: Chip) {
  return Math.max(0, chip.landing ? chip.n - 1 : chip.n)
}
function countDigits(chip: Chip) {
  return String(shownCount(chip)).split('')
}
function stripStyle(digit: string): CSSProperties {
  return { transform: `translateY(${-Number(digit) * 1.4}em)` }
}

/* ── root style: palette, corner and the two spring curves ────────────── */
const rootStyle = computed<CSSProperties>(() => {
  const bounce = clamp(props.bounce, 0, 100)
  const style: Record<string, string> = {
    '--rxn-r': `${Math.max(0, Number(props.corner) || 0)}px`,
    '--rxn-spring': `cubic-bezier(0.24, ${(1 + bounce / 100 * 0.55).toFixed(3)}, 0.38, 1)`,
    '--rxn-quick': `cubic-bezier(0.24, ${(1 + bounce / 100 * 0.45).toFixed(3)}, 0.38, 1)`,
  }
  const palette = props.palette
  if (palette?.ink) style['--rxn-ink'] = palette.ink
  if (palette?.slab) style['--rxn-slab'] = palette.slab
  if (palette?.accent) style['--rxn-accent'] = palette.accent
  return style as CSSProperties
})

const wrapping = ref(false)

const morphStyle = computed<CSSProperties>(() => {
  const width = open.value
    ? EMO * emo.value.length + 12
    : (wrapping.value ? undefined : textW.value || undefined)
  return {
    width: width ? `${width}px` : (wrapping.value ? '100%' : 'max-content'),
    height: wrapping.value && !open.value ? 'auto' : '48px',
    minHeight: wrapping.value && !open.value ? '48px' : undefined,
    borderRadius: open.value ? '24px' : 'var(--rxn-r)',
    transitionDuration: still.value ? '0ms' : '220ms',
  }
})

/* ── lifecycle ────────────────────────────────────────────────────────── */
onMounted(() => {
  motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null
  motionQuery?.addEventListener?.('change', readMotion)
  themeQuery = window.matchMedia?.('(prefers-color-scheme: dark)') ?? null
  themeQuery?.addEventListener?.('change', readTheme)
  readTheme()
  readMotion()
  if (typeof MutationObserver !== 'undefined') {
    themeObserver = new MutationObserver(readTheme)
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'class'],
    })
  }
})

onBeforeUnmount(() => {
  window.clearTimeout(shutTimer)
  window.clearTimeout(landTimer)
  window.clearTimeout(hold.timer)
  window.clearTimeout(actionsTimer)
  stopFlight()
  document.removeEventListener('pointerdown', onAway, true)
  document.removeEventListener('pointerdown', onMenuAway, true)
  window.removeEventListener('resize', closeMenuOnScroll)
  window.removeEventListener('scroll', closeMenuOnScroll, true)
  motionQuery?.removeEventListener?.('change', readMotion)
  themeQuery?.removeEventListener?.('change', readTheme)
  themeObserver?.disconnect()
  textObserver?.disconnect()
})

/* ── a finger holds the button, then slides along the pill ────────────── */
const hold = { timer: 0, sliding: false, touch: false }
let suppressClick = false

function onAddDown(event: PointerEvent) {
  const touch = event.pointerType === 'touch' || event.pointerType === 'pen'
  hold.touch = touch
  if (!touch) return
  try {
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  } catch { /* a scripted pointer */ }
  window.clearTimeout(hold.timer)
  hold.sliding = false
  hold.timer = window.setTimeout(() => {
    hold.sliding = true
    show()
  }, 260)
}

function onAddMove(event: PointerEvent) {
  if (!hold.sliding) return
  hx.value = along(event.clientX)
}

function onAddUp(event: PointerEvent) {
  if (!hold.touch) return
  window.clearTimeout(hold.timer)
  try {
    (event.currentTarget as HTMLElement).releasePointerCapture(event.pointerId)
  } catch { /* never captured */ }
  hold.touch = false
  /* the browser sends a click after the lift; this gesture was handled here */
  suppressClick = true
  window.setTimeout(() => { suppressClick = false }, 0)
  if (hold.sliding) {
    /* Lifted: on an emoji picks it, anywhere else lets go. */
    hold.sliding = false
    const x = along(event.clientX)
    const index = x === null ? -1 : Math.floor((x - 6) / EMO)
    const el = index >= 0 ? pillEl.value?.querySelectorAll<HTMLElement>('.fv-rxn-emo')[index] : undefined
    if (el && emo.value[index]) pick(emo.value[index].emoji, el)
    else hide()
    return
  }
  /* A quick tap toggles, for anybody who does not know to hold. */
  if (open.value) hide()
  else show()
}

function onAddClick() {
  if (suppressClick) return
  if (open.value) hide()
  else show()
}
</script>

<template>
  <div
    ref="rootEl"
    class="fv-rxn"
    :data-theme="theme"
    :data-align="align === 'end' ? 'end' : 'start'"
    :data-still="still ? 'true' : undefined"
    :data-picker="open ? 'true' : undefined"
    :style="rootStyle"
    role="group"
    :aria-label="ariaLabel"
    @keydown.escape.stop="onEscape"
    @contextmenu="onContextMenu"
  >
    <div
      class="fv-rxn-msg"
      @pointerenter="revealActions"
      @pointerleave="hideActionsSoon"
      @focusin="revealActions"
      @focusout="hideActionsSoon"
    >
      <div class="fv-rxn-msg-row">
        <!-- the message, and the picker it turns into: one pill whose
             width and corner spring between the two -->
        <div class="fv-rxn-morph" :style="morphStyle">
          <span
            ref="textEl"
            class="fv-rxn-text"
            :class="{ 'is-hidden': open, 'is-pictures': !message && images?.length, 'is-deck': !message && (images?.length || 0) > 1 }"
            :aria-hidden="open || undefined"
          >
            <template v-if="message">{{ message }}</template>
            <MessageDeck v-else-if="(images?.length || 0) > 1" :images="images" />
            <span v-else-if="images?.length" class="fv-rxn-pictures">
              <img v-for="(image, index) in images" :key="index" :src="image.url" :alt="image.alt || ''" />
            </span>
          </span>
          <div
            v-if="open"
            ref="pillEl"
            class="fv-rxn-pill"
            role="menu"
            :aria-label="ariaLabel"
            @pointerleave="hx = null"
            @pointermove="pillMove"
            @keydown="onPillKey"
            @contextmenu.stop.prevent
          >
            <button
              v-for="(option, index) in emo"
              :key="option.emoji"
              :ref="(el) => setEmoEl(el, index)"
              type="button"
              role="menuitem"
              class="fv-rxn-emo"
              :aria-label="option.label"
              :style="emoStyle(index)"
              @click="onEmojiClick(option, $event)"
              @focus="hx = 6 + index * EMO + EMO / 2"
            >
              <span><ReactionGlyph :emoji="option.emoji" :play="index === on" /></span>
            </button>
            <span
              v-if="on >= 0"
              class="fv-rxn-tip"
              :style="{ left: `${6 + on * EMO + EMO / 2}px` }"
            >{{ emo[on]?.label }}</span>
          </div>
        </div>

        <!-- quick actions rise beside the message on hover or focus -->
        <div
          v-if="quickActions.length"
          class="fv-rxn-actions"
          :data-side="actionsSide"
          :data-open="menuOpen || undefined"
          :data-visible="actionsVisible || undefined"
          @pointerenter="revealActions"
          @pointerleave="hideActionsSoon"
        >
          <button
            v-for="action in quickActions"
            :key="action.id"
            type="button"
            class="fv-rxn-action"
            :aria-label="action.label"
            :title="action.label"
            @click="onQuickAction(action, $event)"
            @contextmenu.stop
          >
            <MoreIcon v-if="action.icon === 'more'" :size="16" />
            <ReplyIcon v-else-if="action.icon === 'reply'" :size="16" />
            <span v-else class="fv-rxn-action-text">{{ action.icon || action.label.charAt(0) }}</span>
          </button>
        </div>
      </div>
    </div>

    <TransitionGroup
      v-if="chips.length || hasPicker"
      name="fv-rxn-chip"
      tag="div"
      class="fv-rxn-row"
    >
      <button
        v-for="chip in chips"
        :key="chip.emoji"
        type="button"
        class="fv-rxn-chip"
        :data-emoji="chip.emoji"
        :data-mine="chip.mine || undefined"
        :aria-pressed="chip.mine"
        :aria-label="`${chip.emoji} ${chip.n}`"
        @click="press(chip.emoji)"
      >
        <span
          :ref="(el) => setChipEmoji(el, chip.emoji)"
          class="fv-rxn-chip-e"
          :data-landing="chip.landing || undefined"
        ><ReactionGlyph :emoji="chip.emoji" :play="landed === chip.emoji" /></span>
        <span class="fv-rxn-count" aria-hidden="true">
          <span
            v-for="(digit, index) in countDigits(chip)"
            :key="countDigits(chip).length - index"
            class="fv-rxn-col"
          >
            <span class="fv-rxn-strip" :style="stripStyle(digit)">
              <span v-for="x in '0123456789'" :key="x">{{ x }}</span>
            </span>
          </span>
        </span>
      </button>

      <span v-if="hasPicker" key="__add" class="fv-rxn-add-wrap">
        <button
          ref="addEl"
          type="button"
          class="fv-rxn-add"
          :aria-label="open ? 'Close the reaction picker' : 'Add a reaction'"
          :aria-expanded="open"
          aria-haspopup="menu"
          @pointerdown="onAddDown"
          @pointermove="onAddMove"
          @pointerup="onAddUp"
          @pointercancel="onAddUp"
          @contextmenu.stop.prevent
          @click="onAddClick"
        >
          <SmilePlusIcon :size="18" />
        </button>
      </span>
    </TransitionGroup>

    <!-- the reaction on its way: an arc from the pill to its chip -->
    <span v-if="flight" ref="flyEl" class="fv-rxn-fly" aria-hidden="true">{{ flight.emoji }}</span>

    <!-- the customizable menu, opened by right-click or the more button;
         teleported to body so ancestor overflow/transform never clips it,
         and no Vue transition so throttled frames cannot leave it at opacity 0 -->
    <Teleport to="body">
      <div
        v-if="menuOpen && menu.length"
        ref="menuEl"
        class="fv-rxn-menu"
        :data-theme="theme"
        :style="[rootStyle, { left: `${menuPos.x}px`, top: `${menuPos.y}px` }]"
        role="menu"
        @keydown="onMenuKey"
        @contextmenu.prevent
      >
        <button
          v-for="item in menu"
          :key="item.id"
          type="button"
          role="menuitem"
          :disabled="item.disabled || undefined"
          :data-danger="item.danger || undefined"
          @click="chooseMenuItem(item)"
        >
          <span v-if="item.icon" class="fv-rxn-menu-icon" aria-hidden="true">{{ item.icon }}</span>
          <span class="fv-rxn-menu-label">{{ item.label }}</span>
          <span v-if="item.shortcut" class="fv-rxn-menu-key" aria-hidden="true">{{ item.shortcut }}</span>
        </button>
      </div>
    </Teleport>
  </div>
</template>
