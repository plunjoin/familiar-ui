<script setup lang="ts">
/* ══ InputField — eleven ways to type, one component ═════════════════════
 *
 *   label         a field whose label lifts into the top edge on focus
 *   password      a password field that fills a bar and ticks off rules
 *   code          six cells that are one field; a right code fuses them
 *   tags          a tag field with a suggestion menu and springy chips
 *   autocomplete  a draft with its ending waiting in grey after the caret
 *   chat          a prompt pill that stretches into a box of tools
 *   command       a bar that fuses with its button through a goo
 *   error         an email field that unfolds its reason and shakes once
 *   invite        a share card whose chips fly up into the member faces
 *   counter       a number whose digits carry like an odometer, typed on
 *                 a double-click
 *   search        a lens that grows into its own field as one object
 *
 * All eleven share one root, one v-model and one palette. The variants keep
 * their own state because their gestures differ: a code is six digits, a
 * tag field is a list, an invite is a cast of people, a counter is one
 * integer. The animation loops write styles and park themselves at rest;
 * Vue only re-renders when the value, the phase or the pointer actually
 * changes.
 */
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
  useId,
  watch,
  type CSSProperties,
} from 'vue'
import LiquidRoot from '../gooey/Liquid.vue'
import LiquidItemRoot from '../gooey/LiquidItem.vue'
import { ensureInputStyles } from './styles'
import {
  IconAlert,
  IconArrowRight,
  IconArrowUp,
  IconAudioLines,
  IconCheck,
  IconChevronDown,
  IconEye,
  IconEyeOff,
  IconMic,
  IconMinus,
  IconPlus,
  IconRotate,
  IconX,
} from './icons'
import type { InputChange, InputFieldProps, InputVerify } from './types'

defineOptions({ name: 'InputField' })
ensureInputStyles()

const Liquid = LiquidRoot
const LiquidItem = LiquidItemRoot

const props = withDefaults(defineProps<InputFieldProps>(), {
  variant: 'label',
  corner: 20,
  labelText: 'Email',
  secret: false,
  showcase: false,
  minLength: 8,
  showRules: false,
  length: 6,
  answer: 'Accept',
  maxTags: 6,
  suggest: true,
  suggestions: () => [
    'Accessibility',
    'Animation',
    'CSS',
    'Figma',
    'Prototyping',
    'Research',
    'Typography',
    'WebGL',
  ],
  defaultTags: () => ['Design', 'Motion', 'React'],
  bounce: 40,
  draft: 'Hi Sam, quick update on the launch',
  firstWords: () => [' the ', 'landing ', 'page ', 'is ', 'ready ', 'for ', 'review.'],
  nextWords: () => [' and ', 'the ', 'team ', 'is ', 'ready ', 'for ', 'the ', 'next ', 'step.'],
  delay: 500,
  stream: 45,
  attach: true,
  modelMenu: true,
  effort: true,
  models: () => ['Claude Sonnet', 'Claude Opus', 'Claude Haiku'],
  efforts: () => ['Low', 'Medium', 'High'],
  chatBounce: 40,
  bridge: 3,
  edge: 22,
  autoClose: 3800,
  errorMessage: 'Enter a valid email address.',
  title: 'Share “Q4 roadmap”',
  members: () => ['M', 'Y', 'S'],
  initialInvites: () => ['leo@acme.co', 'ana@acme.co'],
  stagger: 70,
  start: 95,
  follow: true,
  give: 50,
  ball: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: string | string[]]
  change: [payload: InputChange]
  submit: [payload: { variant: string; value: string }]
  invite: [payload: { emails: string[] }]
  verify: [payload: InputVerify]
  error: [message: string]
}>()

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (a: number, b: number, v: number) => {
  const u = clamp((v - a) / (b - a), 0, 1)
  return u * u * (3 - 2 * u)
}
/** 0..100 into the pair a damped spring actually has. 50 is the bench's
 *  tuned middle; 0 arrives heavily without a ring, 100 overshoots twice. */
const springOf = (tune: number) => {
  const t = clamp(tune, 0, 100)
  return { k: 0.08 + (t / 100) * 0.16, d: 0.62 + (t / 100) * 0.2 }
}

const uid = (prefix: string) => `${prefix}-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

/* ── shared state ─────────────────────────────────────────────────────── */
const initialText = typeof props.modelValue === 'string' ? props.modelValue : ''
const initialList = Array.isArray(props.modelValue) ? [...props.modelValue] : null

const theme = ref<'light' | 'dark'>('light')
const reduceMotion = ref(false)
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

const rootStyle = computed<CSSProperties>(() => {
  const palette = props.palette
  if (!palette) return {}
  const style: Record<string, string> = {}
  if (palette.ink) style['--fi-ink'] = palette.ink
  if (palette.slab) style['--fi-slab'] = palette.slab
  if (palette.ground) style['--fi-ground'] = palette.ground
  if (palette.accent) style['--fi-accent'] = palette.accent
  return style as CSSProperties
})

function emitValue(value: string | string[]) {
  emit('update:modelValue', value)
  emit('change', { variant: props.variant, value })
}

watch(
  () => props.modelValue,
  (value) => {
    if (typeof value === 'string') {
      if (props.variant === 'label') labelValue.value = value
      else if (props.variant === 'password') passwordValue.value = value
      else if (props.variant === 'code') codeValue.value = value.replace(/\D/g, '').slice(0, codeN.value)
      else if (props.variant === 'autocomplete') {
        // The emitted value is draft + taken words, so an echo of our own
        // emit compares equal to the composed text and must not be fed back
        // into the draft (that would duplicate the ending every round).
        if (value !== acText.value) {
          acDraft.value = value
          acTaken.value = []
          acShown.value = 0
          acSuggesting.value = false
        }
      }
      else if (props.variant === 'chat') chatText.value = value
      else if (props.variant === 'command') cmdText.value = value
      else if (props.variant === 'error') errText.value = value
      else if (props.variant === 'counter') {
        const parsed = parseCount(value)
        if (parsed !== null && parsed !== countValue.value) setCount(parsed, false)
      }
      else if (props.variant === 'search') searchValue.value = value
    } else if (Array.isArray(value)) {
      // Only the active list owns the array. Updating both would let a tag
      // list leak into the invite card as members' chips, and the other way.
      if (props.variant === 'tags') tags.value = [...value]
      else if (props.variant === 'invite') invitees.value = [...value]
    }
  },
)

/* ══ label — the floating label ═════════════════════════════════════════ */
const LABEL_W = 280
const LABEL_H = 52
const LABEL_S = 0.78
const STROKE_IN = 0.75

const labelId = uid('fv-inp-label')
const labelValue = ref(initialText)
const labelFocus = ref(false)
const labelReveal = ref(false)
const labelFlip = ref(0)
const labelQuiet = ref(false)
const labelEl = ref<HTMLElement | null>(null)
const labelInput = ref<HTMLInputElement | null>(null)
const labelWidth = ref(40)

const labelName = computed(() => props.labelText || 'Email')
const labelChars = computed(() => Array.from(labelName.value))
const labelRadius = computed(() => clamp(props.corner, 0, LABEL_H / 2))
const labelUp = computed(() => labelFocus.value || labelValue.value.length > 0)

const ring = computed(() => {
  const r = labelRadius.value
  const lx = Math.max(14, r + 4)
  const x0 = Math.max(r * 0.6, lx - 5)
  const x1 = lx + labelWidth.value * LABEL_S + 5
  const a = r - STROKE_IN
  const R = LABEL_W - STROKE_IN
  const B = LABEL_H - STROKE_IN
  const mid = LABEL_W / 2
  const nm = (x0 + x1) / 2
  const right =
    r > 0
      ? `M${x1},${STROKE_IN} L${LABEL_W - r},${STROKE_IN} A${a},${a} 0 0 1 ${R},${r} L${R},${LABEL_H - r} A${a},${a} 0 0 1 ${LABEL_W - r},${B} L${mid},${B}`
      : `M${x1},${STROKE_IN} L${R},${STROKE_IN} L${R},${B} L${mid},${B}`
  const left =
    r > 0
      ? `M${x0},${STROKE_IN} L${r},${STROKE_IN} A${a},${a} 0 0 0 ${STROKE_IN},${r} L${STROKE_IN},${LABEL_H - r} A${a},${a} 0 0 0 ${r},${B} L${mid},${B}`
      : `M${x0},${STROKE_IN} L${STROKE_IN},${STROKE_IN} L${STROKE_IN},${B} L${mid},${B}`
  return {
    right,
    left,
    gapL: `M${nm},${STROKE_IN} L${x0},${STROKE_IN}`,
    gapR: `M${nm},${STROKE_IN} L${x1},${STROKE_IN}`,
    lx,
  }
})

const labelBoxStyle = computed<CSSProperties>(() => ({
  width: `${LABEL_W}px`,
  height: `${LABEL_H}px`,
  borderRadius: `${labelRadius.value}px`,
  '--fi-lbi-x': `${ring.value.lx}px`,
}) as CSSProperties)

const labelType = computed(() => {
  if (props.showcase) return 'text'
  if (props.secret) return labelReveal.value ? 'text' : 'password'
  return labelName.value.toLowerCase() === 'email' ? 'email' : 'text'
})

const labelFieldStyle = computed<CSSProperties>(() => {
  const style: Record<string, string> = {
    paddingRight: props.secret ? '48px' : `${ring.value.lx}px`,
  }
  if (props.showcase && props.secret && !labelReveal.value) style['-webkit-text-security'] = 'disc'
  return style as CSSProperties
})

function onLabelInput(event: Event) {
  labelValue.value = (event.target as HTMLInputElement).value
  emitValue(labelValue.value)
}

function toggleReveal() {
  labelReveal.value = !labelReveal.value
  labelFlip.value++
}

async function measureLabel() {
  await nextTick()
  if (labelEl.value) labelWidth.value = labelEl.value.offsetWidth
}

watch(labelName, measureLabel)

/* ══ password — strength rules ══════════════════════════════════════════ */
const passwordValue = ref(initialText)
const passwordShow = ref(false)

const passwordMet = computed(() => {
  const v = passwordValue.value
  return [
    v.length >= props.minLength,
    /[A-Z]/.test(v),
    /\d/.test(v),
    /[^A-Za-z0-9]/.test(v),
  ]
})
const passwordScore = computed(() => passwordMet.value.filter(Boolean).length)
const passwordWord = computed(() => ['', 'Weak', 'Fair', 'Good', 'Strong'][passwordScore.value])
const passwordRules = computed(() => [
  `At least ${props.minLength} characters`,
  'An uppercase letter',
  'A number',
  'A symbol',
])
const passwordStyle = computed<CSSProperties>(() => {
  const r = clamp(props.corner, 0, 23)
  return { '--fi-pws-r': `${r}px`, '--fi-pws-out': `${r}px` } as CSSProperties
})

function onPasswordInput(event: Event) {
  passwordValue.value = (event.target as HTMLInputElement).value
  emitValue(passwordValue.value)
}

/* ══ code — six cells, one field ════════════════════════════════════════ */
const CELL_W = 36
const CELL_H = 44
const CELL_GAP = 7
const CAPSULE_W = 128
const POP_MS = 260
const SHAKE_MS = 620
const MERGE_SPRING = (() => {
  const k = 0.075
  const zeta = 0.42
  return { k, d: 1 - 2 * zeta * Math.sqrt(k) }
})()

const gooId = uid('fv-inp-goo')
const codeN = computed(() => (props.length === 4 ? 4 : 6))
const codeValue = ref(initialText.replace(/\D/g, '').slice(0, codeN.value))
const codePhase = ref<'type' | 'check' | 'ok' | 'no'>('type')
const codeFocus = ref(false)
const codeInput = ref<HTMLInputElement | null>(null)
const codeRadius = computed(() => clamp(props.corner, 0, CELL_H / 2))
const codeRowWidth = computed(() => codeN.value * CELL_W + (codeN.value - 1) * CELL_GAP)
const codeIndices = computed(() => Array.from({ length: codeN.value }, (_, i) => i))

const caret = reactive({ x: CELL_W / 2, v: 0 })
const merge = reactive({ m: 0, v: 0, to: 0 })
const popAt: number[] = []
let shook = 0
let raf = 0
const tick = ref(0)
const timers: number[] = []

const frameNow = computed(() => {
  void tick.value
  return typeof performance === 'undefined' ? 0 : performance.now()
})
const mergeRaw = computed(() => {
  void tick.value
  return merge.m
})
const mergeM = computed(() => clamp(mergeRaw.value, 0, 1))

const cellRadius = computed(() => mix(codeRadius.value, CELL_H / 2, smooth(0.15, 0.7, mergeM.value)))

const cellLayout = computed(() => {
  void tick.value
  const f = frameNow.value
  const n = codeN.value
  const m = mergeM.value
  const since = f - shook
  const shaking = codePhase.value === 'no' && since < SHAKE_MS && !reduceMotion.value
  const xs: number[] = []
  const scales: number[] = []
  for (let i = 0; i < n; i++) {
    const shake = shaking
      ? 5 * Math.exp(-since / 190) * Math.sin((since / 1000) * Math.PI * 2 * 10 + i * 0.55)
      : 0
    xs.push(mix(i * (CELL_W + CELL_GAP), (codeRowWidth.value - CELL_W) / 2, m) + shake)
    const at = popAt[i]
    let scale = 1
    if (at !== undefined) {
      const u = (f - at) / POP_MS
      if (u > 0 && u < 1) scale = 1 + 0.04 * Math.sin(Math.PI * u)
    }
    if (codePhase.value === 'check' && !reduceMotion.value) {
      const u = ((f % 900) / 900) * (n + 2) - i
      scale = u > 0 && u < 2 ? 1 - 0.07 * Math.sin((u / 2) * Math.PI) : 1
    }
    scales.push(scale)
  }
  return { xs, scales }
})

const capsule = computed(() => {
  const raw = mergeRaw.value
  const m = clamp(raw, 0, 1)
  const over = raw - 1
  const width = CAPSULE_W * smooth(0.3, 1, m) * (1 + Math.max(-0.12, over) * 0.9)
  return {
    visible: width > 0.5,
    width,
    sy: 1 - Math.max(-0.12, over) * 0.55,
    x: (codeRowWidth.value - width) / 2,
  }
})

const capsuleStyle = computed<CSSProperties>(() => ({
  width: `${capsule.value.width}px`,
  borderRadius: `${CELL_H / 2}px`,
  transform: `translateX(${capsule.value.x.toFixed(2)}px) scaleY(${capsule.value.sy.toFixed(3)})`,
}))

const codeCellStyle = (i: number): CSSProperties => ({
  width: `${CELL_W}px`,
  borderRadius: `${cellRadius.value}px`,
  transform: `translateX(${cellLayout.value.xs[i].toFixed(2)}px) scale(${cellLayout.value.scales[i].toFixed(3)})`,
})

const codeSlotStyle = (i: number): CSSProperties => ({
  width: `${CELL_W}px`,
  transform: `translateX(${cellLayout.value.xs[i].toFixed(2)}px)`,
  opacity: 1 - smooth(0, 0.45, mergeM.value),
})

const digitOut = (i: number) => {
  if (codePhase.value !== 'no' || reduceMotion.value) return 0
  const since = frameNow.value - shook
  return smooth(0, 1, (since - 300 - (codeN.value - 1 - i) * 45) / 220)
}

const digitStyle = (i: number): CSSProperties => ({
  translate: `0 ${(digitOut(i) * 8).toFixed(2)}px`,
  opacity: 1 - digitOut(i),
})

const caretStyle = computed<CSSProperties>(() => ({
  transform: `translateX(${(caret.x - 1).toFixed(2)}px) scaleX(${(1 + Math.min(5, Math.abs(caret.v) * 0.9)).toFixed(3)})`,
}))

const okStyle = computed<CSSProperties>(() => {
  const o = smooth(0.72, 1, mergeM.value)
  return { opacity: o, scale: `${mix(0.92, 1, o)}` }
})

const codeTyping = computed(
  () => codePhase.value === 'type' && codeFocus.value && codeValue.value.length < codeN.value && mergeM.value < 0.08,
)

function later(fn: () => void, ms: number) {
  timers.push(window.setTimeout(fn, ms))
}

function wake() {
  if (raf) return
  let prev = 0
  const step = (t: number) => {
    const dt = prev ? clamp((t - prev) / 16.67, 0, 2.5) : 1
    prev = t
    let busy = false
    const value = codeValue.value
    const n = codeN.value

    const target = Math.min(value.length, n - 1) * (CELL_W + CELL_GAP) + CELL_W / 2
    if (reduceMotion.value) {
      caret.x = target
      caret.v = 0
    } else {
      caret.v += (target - caret.x) * 0.2 * dt
      caret.v *= Math.pow(0.62, dt)
      caret.x += caret.v * dt
      if (Math.abs(target - caret.x) < 0.05 && Math.abs(caret.v) < 0.05) {
        caret.x = target
        caret.v = 0
      } else busy = true
    }

    if (merge.m !== merge.to || merge.v !== 0) {
      if (reduceMotion.value) {
        merge.m = merge.to
        merge.v = 0
      } else {
        merge.v += (merge.to - merge.m) * MERGE_SPRING.k * dt
        merge.v *= Math.pow(MERGE_SPRING.d, dt)
        merge.m += merge.v * dt
        if (Math.abs(merge.to - merge.m) < 0.0008 && Math.abs(merge.v) < 0.0008) {
          merge.m = merge.to
          merge.v = 0
        } else busy = true
      }
    }

    if (t - shook < SHAKE_MS + 200) busy = true
    tick.value++
    if (popAt.some((at) => t - at < POP_MS)) busy = true
    raf = busy ? requestAnimationFrame(step) : 0
  }
  raf = requestAnimationFrame(step)
}

function fuse(to: 0 | 1) {
  merge.to = to
  wake()
}

function onCodeInput(event: Event) {
  if (codePhase.value !== 'type') return
  const raw = (event.target as HTMLInputElement).value
  const next = raw.replace(/\D/g, '').slice(0, codeN.value)
  if (!reduceMotion.value && next.length > codeValue.value.length) {
    const t0 = performance.now()
    for (let i = codeValue.value.length; i < next.length; i++) {
      popAt[i] = t0 + (i - codeValue.value.length) * 45
    }
    wake()
  }
  codeValue.value = next
  emitValue(next)
  if (next.length < codeN.value) return
  codePhase.value = 'check'
  later(
    () => {
      if (props.answer !== 'Reject') {
        codePhase.value = 'ok'
        fuse(1)
        codeInput.value?.blur()
        emit('verify', { code: next, ok: true })
      } else {
        codePhase.value = 'no'
        shook = performance.now()
        wake()
        emit('verify', { code: next, ok: false })
        later(
          () => {
            codeValue.value = ''
            codePhase.value = 'type'
            emitValue('')
          },
          SHAKE_MS + codeN.value * 45 + 160,
        )
      }
    },
    reduceMotion.value ? 0 : 420,
  )
}

function reopenCode() {
  if (codePhase.value !== 'ok') return
  codeValue.value = ''
  codePhase.value = 'type'
  fuse(0)
  emitValue('')
  nextTick(() => codeInput.value?.focus())
}

watch(codeN, () => {
  codeValue.value = ''
  codePhase.value = 'type'
  merge.m = 0
  merge.v = 0
  merge.to = 0
  popAt.length = 0
  emitValue('')
})
watch([codeValue, codeN, codePhase], () => wake())

/* ══ tags — chips and suggestions ═══════════════════════════════════════ */
const tags = ref<string[]>(
  props.variant === 'tags' && initialList ? [...initialList] : [...props.defaultTags],
)
const tagText = ref('')
const tagFocus = ref(false)
const tagArmed = ref<string | null>(null)
const tagCursor = ref(0)
const tagInput = ref<HTMLInputElement | null>(null)
let tagBlurTimer: number | null = null

const tagLimit = computed(() => Math.round(clamp(props.maxTags, 3, 10)))
const tagMatches = computed(() =>
  props.suggestions
    .filter((tag) => !tags.value.includes(tag) && tag.toLowerCase().includes(tagText.value.trim().toLowerCase()))
    .slice(0, 4),
)
const tagMenu = computed(
  () => props.suggest && tagFocus.value && tags.value.length < tagLimit.value && tagMatches.value.length > 0,
)
const tagStyle = computed<CSSProperties>(() => ({
  '--fi-tgi-r': `${clamp(props.corner, 0, 22)}px`,
  '--fi-tgi-in': '15px',
  '--fi-over': `${1 + props.bounce / 100}`,
}) as CSSProperties)

function addTag(raw: string) {
  const tag = raw.trim()
  if (!tag || tags.value.length >= tagLimit.value) return
  if (tags.value.some((t) => t.toLowerCase() === tag.toLowerCase())) return
  tags.value = [...tags.value, tag]
  tagText.value = ''
  tagArmed.value = null
  tagCursor.value = 0
  emitValue([...tags.value])
}

function removeTag(tag: string) {
  tags.value = tags.value.filter((t) => t !== tag)
  tagArmed.value = null
  emitValue([...tags.value])
}

function onTagKey(event: KeyboardEvent) {
  if (event.key === 'Enter' || event.key === ',') {
    event.preventDefault()
    const pick = tagMenu.value && tagCursor.value < tagMatches.value.length
      ? tagMatches.value[tagCursor.value]
      : tagText.value
    addTag(pick)
  } else if (event.key === 'ArrowDown' && tagMenu.value) {
    event.preventDefault()
    tagCursor.value = (tagCursor.value + 1) % tagMatches.value.length
  } else if (event.key === 'ArrowUp' && tagMenu.value) {
    event.preventDefault()
    tagCursor.value = (tagCursor.value + tagMatches.value.length - 1) % tagMatches.value.length
  } else if (event.key === 'Backspace' && !tagText.value) {
    event.preventDefault()
    const last = tags.value[tags.value.length - 1]
    if (last === undefined) return
    if (tagArmed.value === last) removeTag(last)
    else tagArmed.value = last
  } else if (event.key === 'Escape') {
    tagFocus.value = false
    tagInput.value?.blur()
  }
}

function onTagFocus() {
  if (tagBlurTimer !== null) window.clearTimeout(tagBlurTimer)
  tagFocus.value = true
}
function onTagBlur() {
  tagBlurTimer = window.setTimeout(() => { tagFocus.value = false }, 120)
}

/* ══ autocomplete — the sentence waiting in grey ════════════════════════ */
const acDraft = ref(initialText || props.draft)
const acWords = ref<string[]>([...props.firstWords])
const acTaken = ref<string[]>([])
const acShown = ref(props.firstWords.length)
const acSuggesting = ref(true)
const acStreaming = ref(false)
const acLeaving = ref<string | null>(null)
const acFocus = ref(false)
const acPick = ref<number | null>(null)
const acField = ref<HTMLTextAreaElement | null>(null)
const acCaretEl = ref<HTMLElement | null>(null)
let acLeaveTimer: number | null = null
let acStreamTimer: number | null = null
let acCaretX: number | null = null

const acGhosts = computed(() =>
  acSuggesting.value ? acWords.value.slice(acTaken.value.length, acTaken.value.length + acShown.value) : [],
)
const acText = computed(() => acDraft.value + acTaken.value.join(''))
const acCanReset = computed(
  () => acTaken.value.length > 0 || acDraft.value !== props.draft || !acSuggesting.value,
)

watch([acSuggesting, acStreaming, acShown, () => acWords.value.length], () => {
  if (acStreamTimer !== null) {
    window.clearTimeout(acStreamTimer)
    acStreamTimer = null
  }
  if (!acSuggesting.value || !acStreaming.value || acShown.value >= acWords.value.length) return
  const next = props.stream === 0
    ? acWords.value.length
    : Math.min(acWords.value.length, acShown.value + 1)
  acStreamTimer = window.setTimeout(
    () => { acShown.value = next },
    acShown.value === 0 ? props.delay : props.stream,
  )
})

watch(acText, (value) => emitValue(value))

watch([() => acTaken.value.length, acShown, acDraft, acWords, acLeaving], async () => {
  await nextTick()
  const el = acCaretEl.value
  if (!el) return
  const x = el.getBoundingClientRect().left
  if (acCaretX !== null && Math.abs(acCaretX - x) > 0.5) {
    const dx = acCaretX - x
    el.style.transition = 'none'
    el.style.transform = `translateX(${dx}px)`
    requestAnimationFrame(() => {
      el.style.transition = ''
      el.style.transform = 'translateX(0px)'
    })
  }
  acCaretX = x
}, { flush: 'post' })

function acTake(n: number) {
  if (!acSuggesting.value || acGhosts.value.length === 0) return
  const count = n < 0 ? acGhosts.value.length : Math.min(Math.max(n, 1), acGhosts.value.length)
  const left = acShown.value - count
  acTaken.value = acWords.value.slice(0, acTaken.value.length + count)
  acShown.value = Math.max(0, left)
  acStreaming.value = false
  acPick.value = null
  if (n < 0 || left <= 0) acSuggesting.value = false
}

function acDismiss() {
  if (acSuggesting.value && acGhosts.value.length > 0) {
    acLeaving.value = acGhosts.value.join('')
    if (acLeaveTimer !== null) window.clearTimeout(acLeaveTimer)
    acLeaveTimer = window.setTimeout(() => { acLeaving.value = null }, 190)
  }
  acSuggesting.value = false
  acShown.value = 0
  acStreaming.value = false
  acPick.value = null
}

function acTyped(value: string) {
  if (value === acDraft.value) return
  acDismiss()
  acDraft.value = value
  acTaken.value = []
  acWords.value = value === props.draft ? [...props.firstWords] : [...props.nextWords]
  acShown.value = 0
  acSuggesting.value = true
  acStreaming.value = true
}

function acReset() {
  if (acLeaveTimer !== null) window.clearTimeout(acLeaveTimer)
  if (acStreamTimer !== null) window.clearTimeout(acStreamTimer)
  acDraft.value = props.draft
  acWords.value = [...props.firstWords]
  acTaken.value = []
  acShown.value = props.firstWords.length
  acSuggesting.value = true
  acStreaming.value = false
  acLeaving.value = null
  acPick.value = null
  nextTick(() => acField.value?.focus())
}

function onAcKey(event: KeyboardEvent) {
  if (event.key === 'Tab') {
    event.preventDefault()
    acTake(-1)
  } else if (event.key === 'ArrowRight') {
    event.preventDefault()
    acTake(1)
  } else if (event.key === 'Escape') {
    event.preventDefault()
    acDismiss()
  }
}

/* ══ chat — the prompt bar ══════════════════════════════════════════════ */
const chatOpen = ref(false)
const chatText = ref(initialText)
const chatPick = ref(0)
const chatMenu = ref(false)
const chatEffort = ref(0)
const chatInput = ref<HTMLInputElement | null>(null)
const chatBox = ref<HTMLElement | null>(null)

const chatPop = computed(
  () => `cubic-bezier(0.24, ${1 + (0.85 * props.chatBounce) / 100}, 0.38, 1)`,
)
const chatStyle = computed<CSSProperties>(() => ({
  '--fi-aci-r': '24px',
  '--fi-aci-pop': chatPop.value,
}) as CSSProperties)

function openChat() {
  if (chatOpen.value) return
  chatOpen.value = true
  nextTick(() => chatInput.value?.focus())
}

function submitChat() {
  if (!chatText.value) return
  const value = chatText.value
  chatText.value = ''
  emitValue('')
  emit('submit', { variant: props.variant, value })
}

function onChatKey(event: KeyboardEvent) {
  if (event.key === 'Enter' && chatText.value) submitChat()
}

function onChatInput(event: Event) {
  chatText.value = (event.target as HTMLInputElement).value
  emitValue(chatText.value)
}

function onDocumentPointer(event: PointerEvent) {
  if (!chatOpen.value) return
  if (chatBox.value && !chatBox.value.contains(event.target as Node)) {
    chatOpen.value = false
    chatMenu.value = false
  }
}

function cycleEffort() {
  chatEffort.value = (chatEffort.value + 1) % 3
}

/* ══ command — bar and button, one liquid body ══════════════════════════ */
const cmdOpen = ref(false)
const cmdText = ref(initialText)
const cmdInput = ref<HTMLInputElement | null>(null)
let cmdTimer: number | null = null

const cmdStyle = computed<CSSProperties>(() => ({
  width: '300px',
  height: '56px',
  '--fi-cmd-r': `${clamp(props.corner, 0, 28)}px`,
  '--fi-cmd-bridge': `${props.bridge}px`,
}) as CSSProperties)
const cmdBlur = computed(() => Math.max(2, 8 - props.bridge / 2))
const cmdFill = computed(() => props.palette?.slab ?? (theme.value === 'dark' ? '#262626' : '#ffffff'))
const cmdMorph = computed(() => ({
  shape: true,
  advanced: { evolve: { travel: props.bridge } },
}))

function armCmdClose() {
  if (cmdTimer !== null) window.clearTimeout(cmdTimer)
  cmdTimer = window.setTimeout(() => {
    cmdOpen.value = false
    cmdText.value = ''
    emitValue('')
  }, props.autoClose)
}

function openCmd() {
  if (cmdOpen.value) return
  cmdOpen.value = true
  nextTick(() => cmdInput.value?.focus())
  armCmdClose()
}

function submitCmd() {
  const value = cmdText.value
  cmdOpen.value = false
  if (cmdTimer !== null) window.clearTimeout(cmdTimer)
  cmdText.value = ''
  emitValue('')
  if (value) emit('submit', { variant: props.variant, value })
}

function onCmdKey(event: KeyboardEvent) {
  if (event.key === 'Enter') submitCmd()
}

function onCmdInput(event: Event) {
  cmdText.value = (event.target as HTMLInputElement).value
  emitValue(cmdText.value)
}

/* ══ error — the reason beneath the field ═══════════════════════════════ */
const errMsgId = uid('fv-inp-fer')
const errText = ref(initialText)
const errError = ref(false)
const errShake = ref(0)
const errSent = ref(false)
let errTimer: number | null = null

const errStyle = computed<CSSProperties>(() => ({
  '--fi-fer-r': `${clamp(props.corner, 0, 26)}px`,
}) as CSSProperties)

function submitEmail() {
  const value = errText.value
  const good = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
  errError.value = !good
  if (good) {
    errSent.value = true
    if (errTimer !== null) window.clearTimeout(errTimer)
    errTimer = window.setTimeout(() => { errSent.value = false }, 1600)
    emit('submit', { variant: props.variant, value })
  } else {
    errShake.value++
    emit('error', props.errorMessage)
  }
}

function onErrInput(event: Event) {
  errText.value = (event.target as HTMLInputElement).value
  if (errError.value) errError.value = false
  emitValue(errText.value)
}

function onErrKey(event: KeyboardEvent) {
  if (event.key === 'Enter') submitEmail()
}

/* ══ invite — the share card ════════════════════════════════════════════ */
const ORBS = [
  'radial-gradient(circle at 32% 28%,#7fa8ff,#3a39c9)',
  'radial-gradient(circle at 32% 28%,#ffc26b,#ef7e48)',
  'radial-gradient(circle at 32% 28%,#8cf0ad,#18ba73)',
  'radial-gradient(circle at 32% 28%,#ff8f91,#e32151)',
]

const invitees = ref<string[]>(
  props.variant === 'invite' && initialList ? [...initialList] : [...props.initialInvites],
)
const inviteText = ref('')
const inviteSent = ref(false)
const inviteFlying = ref(false)
const inviteInput = ref<HTMLInputElement | null>(null)
let inviteTimer: number | null = null

const inviteCount = computed(
  () => props.members.length + (inviteSent.value ? props.initialInvites.length : 0),
)
const inviteOver = computed(() => 1 + props.bounce / 250)
const inviteChipTransition = (i: number) =>
  `transform 420ms cubic-bezier(.24,${inviteOver.value},.38,1) ${i * props.stagger}ms, opacity 420ms ease ${i * props.stagger}ms`
const inviteChipStyle = (i: number): CSSProperties => ({
  transition: inviteChipTransition(i),
  transform: inviteFlying.value ? 'translateY(-76px) scale(.6)' : undefined,
  opacity: inviteFlying.value ? 0 : 1,
})

function addInvite() {
  const value = inviteText.value.trim()
  if (!value || !value.includes('@')) return
  const next = [...invitees.value, value]
  invitees.value = next
  inviteText.value = ''
  inviteSent.value = false
  emitValue([...next])
}

function removeInvite(email: string) {
  invitees.value = invitees.value.filter((c) => c !== email)
  emitValue([...invitees.value])
}

function sendInvites() {
  if (invitees.value.length === 0 || inviteSent.value) return
  const emails = [...invitees.value]
  inviteFlying.value = true
  if (inviteTimer !== null) window.clearTimeout(inviteTimer)
  inviteTimer = window.setTimeout(() => {
    inviteFlying.value = false
    inviteSent.value = true
    invitees.value = []
    emitValue([])
  }, 420 + props.stagger * 2)
  emit('invite', { emails })
}

function undoInvites() {
  inviteSent.value = false
  invitees.value = [...props.initialInvites]
  emitValue([...invitees.value])
}

function onInviteKey(event: KeyboardEvent) {
  if (event.key === 'Enter' || event.key === ',') {
    event.preventDefault()
    addInvite()
  }
}

/* ══ counter — an odometer you can also type into ═══════════════════════ */
/* A column's target is not its digit but the number of whole tens,
   hundreds… in the value, so 9 → 10 moves the ones forward one step and
   the tens forward one — never a strip running back to zero. Each column
   gets its own spring and starts a little after the one to its right, so
   a carry reads as a carry. Double-clicking the number swaps the strips
   for a real input; anything pasted in is read as a number, so "1,284"
   and "￥1 284" both land on 1284. */

const COUNT_PLACES = 5
const COUNT_MAX = 10 ** COUNT_PLACES - 1
const COUNT_CELL = 46
const COUNT_PX = 12
const COUNT_PAD = 5
const COUNT_H = COUNT_CELL + COUNT_PAD * 2
const COUNT_ORDER = Array.from({ length: COUNT_PLACES }, (_, i) => COUNT_PLACES - 1 - i)
const COUNT_DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0]

/** Full-width digits and the minus sign people actually type. */
function asciiDigits(raw: string) {
  return raw
    .replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/[−–—]/g, '-')
}

/** Read a typed or pasted value as the integer the counter holds.
 *  Separators (comma, space, underscore, apostrophe) are ignored, a
 *  decimal is truncated, a leading minus clamps to zero, and the result
 *  is kept inside 0..99999. Returns null when there is no number at all. */
function parseCount(raw: string): number | null {
  if (typeof raw !== 'string') return null
  const text = asciiDigits(raw)
  const negative = /^\s*-/.test(text)
  /* separators go before the match, or "1,284" would be read as 1 */
  const cleaned = text.replace(/[^\d.,\s'’_]/g, '').replace(/[,\s'’_]/g, '')
  const match = cleaned.match(/\d+(?:\.\d+)?/)
  if (!match) return null
  const n = Math.trunc(Number(match[0]))
  if (!Number.isFinite(n)) return null
  return clamp(negative ? 0 : n, 0, COUNT_MAX)
}

/** What the edit field shows while typing: digits and separators only.
 *  A sixth digit is read as a number immediately, so pasting 123456
 *  becomes the top of the range instead of silently losing a digit. */
function smartCountText(raw: string): string {
  const text = asciiDigits(raw).replace(/[^\d.,\s'’_]/g, '')
  const digits = text.replace(/\D/g, '')
  return digits.length > COUNT_PLACES ? String(parseCount(text) ?? COUNT_MAX) : text
}

const countBound = typeof props.modelValue === 'string' ? parseCount(props.modelValue) : null
const countStart = countBound ?? clamp(Math.round(props.start), 0, COUNT_MAX)
const countValue = ref(countStart)
const countEditing = ref(false)
const countEditText = ref(String(countStart))
const countNum = ref<HTMLElement | null>(null)
const countEditInput = ref<HTMLInputElement | null>(null)
const countStrips = ref<Array<HTMLElement | null>>([])
const countDrag = ref<{ y: number; acc: number; v: number; t: number } | null>(null)
const countHold = { t: 0, since: 0 }
let countRaf = 0
let countFling = 0

const countCols: Array<{ pos: number; vel: number; target: number; due: number[]; next: number[] }> =
  Array.from({ length: COUNT_PLACES }, (_, p) => {
    const n = Math.floor(countStart / 10 ** p)
    return { pos: n, vel: 0, target: n, due: [], next: [] }
  })

const countShown = computed(() => Math.max(1, String(countValue.value).length))
const countStyle = computed<CSSProperties>(() => {
  const r = clamp(props.corner, 0, COUNT_H / 2)
  return {
    '--fi-rct-r': `${r}px`,
    '--fi-rct-in': `${Math.max(0, r - COUNT_PAD)}px`,
    '--fi-rct-cell': `${COUNT_CELL}px`,
  } as CSSProperties
})

function setCountStrip(el: unknown, p: number) {
  countStrips.value[p] = (el as HTMLElement | null) ?? null
}

function paintCount() {
  countCols.forEach((col, p) => {
    const el = countStrips.value[p]
    if (!el) return
    const m = ((col.pos % 10) + 10) % 10
    const smear = Math.min(3, Math.abs(col.vel) * 2.4)
    el.style.transform = `translateY(${-m * COUNT_CELL}px)`
    el.style.filter = smear > 0.15 ? `blur(${smear.toFixed(2)}px)` : ''
  })
}

function runCount() {
  if (countRaf) return
  let prev = 0
  const tick = (t: number) => {
    const dt = prev ? clamp((t - prev) / 16.67, 0, 2.5) : 1
    prev = t
    const { k, d } = springOf(props.bounce)
    const now = performance.now()
    let busy = false
    for (const col of countCols) {
      while (col.due.length && col.due[0] <= now) {
        col.due.shift()
        col.target = col.next.shift()!
      }
      if (col.due.length) busy = true
      const gap = col.target - col.pos
      if (Math.abs(gap) > 24) col.pos += Math.round((gap - Math.sign(gap) * 24) / 10) * 10
      col.vel += (col.target - col.pos) * k * dt
      col.vel *= Math.pow(d, dt)
      col.pos += col.vel * dt
      if (Math.abs(col.target - col.pos) < 0.004 && Math.abs(col.vel) < 0.004) {
        col.pos = col.target
        col.vel = 0
      } else busy = true
    }
    paintCount()
    countRaf = busy ? requestAnimationFrame(tick) : 0
  }
  countRaf = requestAnimationFrame(tick)
}

function setCount(next: number, animate = true) {
  const value = clamp(Math.round(Number.isFinite(next) ? next : 0), 0, COUNT_MAX)
  if (value === countValue.value) return
  countValue.value = value
  emitValue(String(value))
  if (!animate || reduceMotion.value) {
    countCols.forEach((col, p) => {
      const to = Math.floor(value / 10 ** p)
      col.pos = col.target = to
      col.vel = 0
      col.due = []
      col.next = []
    })
    paintCount()
    return
  }
  const now = performance.now()
  countCols.forEach((col, p) => {
    col.due.push(now + p * clamp(props.stagger, 0, 120))
    col.next.push(Math.floor(value / 10 ** p))
  })
  runCount()
}

function bumpCount(step: number) {
  setCount(countValue.value + step)
}

function releaseCount() {
  if (countHold.t) window.clearTimeout(countHold.t)
  countHold.t = 0
}

function pressCount(dir: 1 | -1) {
  releaseCount()
  bumpCount(dir)
  countHold.since = performance.now()
  const repeat = () => {
    const held = performance.now() - countHold.since
    bumpCount(dir * (held > 1500 ? 10 : 1))
    countHold.t = window.setTimeout(repeat, held > 900 ? 55 : 90)
  }
  countHold.t = window.setTimeout(repeat, 380)
}

function countSteps(acc: number) {
  const n = acc > 0 ? Math.floor(acc / COUNT_PX) : Math.ceil(acc / COUNT_PX)
  if (n) bumpCount(n)
  return acc - n * COUNT_PX
}

function onCountDown(event: PointerEvent) {
  if (countEditing.value || event.detail > 1) {
    countDrag.value = null
    return
  }
  if (countFling) cancelAnimationFrame(countFling)
  countFling = 0
  try { (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId) } catch { /* scripted */ }
  countDrag.value = { y: event.clientY, acc: 0, v: 0, t: performance.now() }
}

function onCountMove(event: PointerEvent) {
  const drag = countDrag.value
  if (!drag) return
  const now = performance.now()
  const dy = drag.y - event.clientY
  drag.y = event.clientY
  const dt = Math.max(1, now - drag.t)
  drag.t = now
  drag.v = drag.v * 0.6 + (dy / dt) * 0.4
  drag.acc = countSteps(drag.acc + dy)
}

function onCountUp(event: PointerEvent) {
  const drag = countDrag.value
  countDrag.value = null
  try { (event.currentTarget as HTMLElement).releasePointerCapture(event.pointerId) } catch { /* never captured */ }
  if (!drag || reduceMotion.value) return
  let v = performance.now() - drag.t > 90 ? 0 : drag.v * 16.67
  if (Math.abs(v) < 2) return
  let acc = drag.acc
  const coast = () => {
    acc = countSteps(acc + v)
    v *= 0.94
    if (Math.abs(v) > 0.4) countFling = requestAnimationFrame(coast)
  }
  countFling = requestAnimationFrame(coast)
}

function openCountEdit() {
  if (countEditing.value) return
  releaseCount()
  countEditing.value = true
  countEditText.value = String(countValue.value)
  nextTick(() => {
    countEditInput.value?.focus()
    countEditInput.value?.select()
  })
}

function commitCountEdit() {
  if (!countEditing.value) return
  countEditing.value = false
  const parsed = parseCount(countEditText.value)
  if (parsed !== null) setCount(parsed)
}

function cancelCountEdit() {
  if (!countEditing.value) return
  countEditing.value = false
  countEditInput.value?.blur()
}

function onCountEditInput(event: Event) {
  const el = event.target as HTMLInputElement
  const clean = smartCountText(el.value)
  if (clean !== el.value) el.value = clean
  countEditText.value = clean
}

function onCountEditBlur() {
  if (!countEditing.value) return
  commitCountEdit()
}

function onCountEditKey(event: KeyboardEvent) {
  /* the number's own arrow keys must not also fire while the input owns
     the caret */
  event.stopPropagation()
  if (event.key === 'Enter') {
    event.preventDefault()
    commitCountEdit()
    nextTick(() => countNum.value?.focus())
  } else if (event.key === 'Escape') {
    event.preventDefault()
    cancelCountEdit()
    nextTick(() => countNum.value?.focus())
  } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    event.preventDefault()
    const base = parseCount(countEditText.value) ?? countValue.value
    const next = clamp(base + (event.key === 'ArrowUp' ? 1 : -1), 0, COUNT_MAX)
    countEditText.value = String(next)
  }
}

watch(() => props.variant, (next, previous) => {
  if (next === 'counter' && previous !== 'counter') nextTick(paintCount)
  if (previous === 'counter' && next !== 'counter') {
    countEditing.value = false
    releaseCount()
    countDrag.value = null
  }
  if (next === 'search' && previous !== 'search') {
    searchOpen.value = false
    searchW.value = SEARCH_SHUT
    searchVel = 0
    searchLean.x = 0
    searchLean.y = 0
    homeBall()
  }
  if (previous === 'search' && next !== 'search') homeBall()
})

/* ══ search — a lens that grows into the field ═════════════════════════ */
/* One object, not two. The closed width IS the height, the lens keeps a
   fixed inset from the left edge, and the box grows from its middle, so
   the lens crossing the page is the box growing around a mark that never
   moved. The width is the only state; the field's reveal is derived from
   how far through that spring it is. */

const SEARCH_SHUT = 64
const SEARCH_LENS = 28
const SEARCH_INSET = (SEARCH_SHUT - SEARCH_LENS) / 2
const SEARCH_WIDE = 270
const SEARCH_SNUG = 240
const SEARCH_FRAME_PAD = 26

const searchValue = ref(initialText)
const searchOpen = ref(false)
const searchPress = ref(false)
const searchBusy = ref(false)
const searchW = ref(SEARCH_SHUT)
const searchLean = reactive({ x: 0, y: 0 })
const searchFrame = ref<HTMLElement | null>(null)
const searchField = ref<HTMLInputElement | null>(null)
const searchSnug = ref(false)
const searchTouch = ref(false)
let searchVel = 0
let searchRaf = 0
let searchBeat: number | null = null
let searchRest: number | null = null
let searchRoomQuery: MediaQueryList | null = null
let searchCoarseQuery: MediaQueryList | null = null

const searchSpan = computed(() => props.searchWidth ?? (searchSnug.value ? SEARCH_SNUG : SEARCH_WIDE))
const searchTarget = computed(() => (searchOpen.value ? Math.max(SEARCH_SHUT, searchSpan.value) : SEARCH_SHUT))
const searchProgress = computed(() =>
  clamp((searchW.value - SEARCH_SHUT) / Math.max(1, Math.max(SEARCH_SHUT, searchSpan.value) - SEARCH_SHUT), 0, 1),
)
const searchSay = computed(() => clamp((searchProgress.value - 0.55) / 0.45, 0, 1))
const searchStyle = computed<CSSProperties>(() => ({
  '--fi-sek-w': `${searchW.value.toFixed(2)}px`,
  '--fi-sek-say': searchSay.value.toFixed(3),
  '--fi-sek-lx': `${searchLean.x.toFixed(2)}px`,
  '--fi-sek-ly': `${searchLean.y.toFixed(2)}px`,
  '--fi-sek-frame': `${Math.max(SEARCH_SHUT, searchSpan.value) + SEARCH_FRAME_PAD}px`,
  '--fi-sek-frameh': `${SEARCH_SHUT + 40}px`,
  '--fi-sek-inset': `${SEARCH_INSET}px`,
  '--fi-sek-lens': `${SEARCH_LENS}px`,
  '--fi-sek-ball': `${SEARCH_SHUT}px`,
}) as CSSProperties)

/* ── search: the drag ball ──────────────────────────────────────────────
   The block wall's Dragging ball, folded in as an opt-in. The shut lens is
   no longer pinned to the middle: grab it and it follows the pointer with
   no lag at all, while a second body chases it a beat behind, so the goo
   between them stretches into a tail while you move and rounds back into
   one circle the moment you stop. Let go and the pair springs home.

   The trail is the slider's liquid construction: two circles painted by
   one goo filter, which merges them into a single silhouette. The crisp
   skin rides on top of the merged body so the lens stays sharp — anything
   under an alpha threshold loses its edges to the contrast step. The skin
   is pinned by CSS variables and the silhouettes
   by direct transforms; Vue only re-renders when the held/at-rest flags
   change. A drag is not a click: travel past a few pixels suppresses the
   open that would otherwise follow the release. Off while the field is
   open, and under reduced motion. */
const searchGooId = uid('fv-inp-sek-goo')
const searchBallHeld = ref(false)
const searchBallLive = ref(false)
const searchBlob = ref<HTMLElement | null>(null)
const searchTail = ref<HTMLElement | null>(null)

let ballX = 0
let ballY = 0
let ballVX = 0
let ballVY = 0
let tailX = 0
let tailY = 0
let tailVX = 0
let tailVY = 0
let ballRaf = 0
let ballPointer: number | null = null
let ballGrabX = 0
let ballGrabY = 0
let ballTravel = 0
let ballMovedAt = 0
let ballPaint = ''

const searchBall = computed(
  () => props.ball === true && props.variant === 'search' && !searchOpen.value && !reduceMotion.value,
)

/** How far the ball's centre can travel before its edge meets the frame. */
function ballReach() {
  const el = searchFrame.value
  const w = el?.offsetWidth ?? 0
  const h = el?.offsetHeight ?? 0
  return {
    x: Math.max(0, (w - SEARCH_SHUT) / 2),
    y: Math.max(0, (h - SEARCH_SHUT) / 2),
  }
}

function paintBall(force = false) {
  const el = searchFrame.value
  if (!el) return
  const key = `${ballX.toFixed(2)},${ballY.toFixed(2)},${tailX.toFixed(2)},${tailY.toFixed(2)}`
  if (!force && key === ballPaint) return
  ballPaint = key
  el.style.setProperty('--fi-sek-bx', `${ballX.toFixed(2)}px`)
  el.style.setProperty('--fi-sek-by', `${ballY.toFixed(2)}px`)
  if (searchBlob.value) {
    searchBlob.value.style.transform = `translate(${ballX.toFixed(2)}px, ${ballY.toFixed(2)}px)`
  }
  if (searchTail.value) {
    searchTail.value.style.transform = `translate(${tailX.toFixed(2)}px, ${tailY.toFixed(2)}px)`
  }
}

function runBall() {
  if (ballRaf) return
  let prev = 0
  const step = (t: number) => {
    const dt = prev ? clamp((t - prev) / 16.67, 0, 2.5) : 1
    prev = t
    /* pinned while held; the same spring that grows the field brings it
       home once the hand lets go */
    if (!searchBallHeld.value) {
      const { k, d } = springOf(props.bounce)
      ballVX = (ballVX + (0 - ballX) * k * dt) * Math.pow(d, dt)
      ballVY = (ballVY + (0 - ballY) * k * dt) * Math.pow(d, dt)
      ballX += ballVX * dt
      ballY += ballVY * dt
      if (
        Math.abs(ballX) < 0.02 && Math.abs(ballY) < 0.02 &&
        Math.abs(ballVX) < 0.02 && Math.abs(ballVY) < 0.02
      ) {
        ballX = 0
        ballY = 0
        ballVX = 0
        ballVY = 0
      }
    }
    /* deliberately looser than the ball's return spring: the follower has
       to fall behind a moving hand, not just ease home with it. At a brisk
       drag this holds it about a third of a ball-length behind — the goo
       necks instead of letting it go entirely. */
    tailVX = (tailVX + (ballX - tailX) * 0.07 * dt) * Math.pow(0.72, dt)
    tailVY = (tailVY + (ballY - tailY) * 0.07 * dt) * Math.pow(0.72, dt)
    tailX += tailVX * dt
    tailY += tailVY * dt
    /* a dead-band, not zero: the follower's last hundredth of a pixel is
       invisible and would otherwise keep the loop (and the cursor) awake */
    const idle =
      Math.abs(ballX - tailX) < 0.08 &&
      Math.abs(ballY - tailY) < 0.08 &&
      Math.abs(tailVX) < 0.08 &&
      Math.abs(tailVY) < 0.08 &&
      Math.abs(ballVX) < 0.08 &&
      Math.abs(ballVY) < 0.08
    if (idle) {
      if (!searchBallHeld.value) {
        ballX = 0
        ballY = 0
        ballVX = 0
        ballVY = 0
      }
      tailX = ballX
      tailY = ballY
      tailVX = 0
      tailVY = 0
      paintBall()
      ballRaf = 0
      if (!searchBallHeld.value) searchBallLive.value = false
      return
    }
    paintBall()
    ballRaf = requestAnimationFrame(step)
  }
  ballRaf = requestAnimationFrame(step)
}

function wakeBall() {
  if (!searchBall.value) return
  searchBallLive.value = true
  runBall()
}

function homeBall() {
  if (ballRaf) cancelAnimationFrame(ballRaf)
  ballRaf = 0
  ballX = 0
  ballY = 0
  ballVX = 0
  ballVY = 0
  tailX = 0
  tailY = 0
  tailVX = 0
  tailVY = 0
  ballPointer = null
  ballTravel = 0
  ballMovedAt = 0
  searchBallHeld.value = false
  searchBallLive.value = false
  ballPaint = ''
  const el = searchFrame.value
  if (el) {
    el.style.setProperty('--fi-sek-bx', '0px')
    el.style.setProperty('--fi-sek-by', '0px')
  }
  if (searchBlob.value) searchBlob.value.style.transform = ''
  if (searchTail.value) searchTail.value.style.transform = ''
}

function ballDown(event: PointerEvent) {
  if (!searchBall.value || event.button !== 0) return
  const el = searchFrame.value
  if (!el) return
  const box = el.getBoundingClientRect()
  const scale = box.width / (el.offsetWidth || box.width) || 1
  /* grab where it was taken, not by its centre: a hand on the edge of the
     ball must not snap it to the pointer */
  ballGrabX = ballX - (event.clientX - (box.left + box.width / 2)) / scale
  ballGrabY = ballY - (event.clientY - (box.top + box.height / 2)) / scale
  ballTravel = 0
  ballPointer = event.pointerId
  searchBallHeld.value = true
  try { (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId) } catch { /* scripted */ }
  wakeBall()
}

function ballMove(event: PointerEvent) {
  if (!searchBallHeld.value || ballPointer !== event.pointerId) return
  const el = searchFrame.value
  if (!el) return
  const box = el.getBoundingClientRect()
  const scale = box.width / (el.offsetWidth || box.width) || 1
  const reach = ballReach()
  const nx = clamp((event.clientX - (box.left + box.width / 2)) / scale + ballGrabX, -reach.x, reach.x)
  const ny = clamp((event.clientY - (box.top + box.height / 2)) / scale + ballGrabY, -reach.y, reach.y)
  ballTravel += Math.hypot(nx - ballX, ny - ballY)
  if (ballTravel > 4) ballMovedAt = performance.now()
  ballX = nx
  ballY = ny
  wakeBall()
}

function ballUp(event: PointerEvent) {
  if (!searchBallHeld.value || ballPointer !== event.pointerId) return
  ballPointer = null
  searchBallHeld.value = false
  try { (event.currentTarget as HTMLElement).releasePointerCapture(event.pointerId) } catch { /* never captured */ }
  wakeBall()
}

watch(searchBall, (on) => {
  if (on) {
    ballPaint = ''
    paintBall(true)
  } else {
    homeBall()
  }
})

function runSearchSpring() {
  if (searchRaf) cancelAnimationFrame(searchRaf)
  const target = searchTarget.value
  if (reduceMotion.value) {
    searchW.value = target
    searchVel = 0
    searchRaf = 0
    return
  }
  let prev = 0
  const tick = (t: number) => {
    const dt = prev ? clamp((t - prev) / 16.67, 0, 2.5) : 1
    prev = t
    const { k, d } = springOf(props.bounce)
    searchVel += (target - searchW.value) * k * dt
    searchVel *= Math.pow(d, dt)
    searchW.value += searchVel * dt
    if (Math.abs(target - searchW.value) < 0.02 && Math.abs(searchVel) < 0.02) {
      searchW.value = target
      searchVel = 0
      searchRaf = 0
      return
    }
    searchRaf = requestAnimationFrame(tick)
  }
  searchRaf = requestAnimationFrame(tick)
}

watch([searchTarget, () => props.bounce], runSearchSpring)

function readSearchQueries() {
  searchSnug.value = !!searchRoomQuery?.matches
  searchTouch.value = !!searchCoarseQuery?.matches
}

function startSearch() {
  if (searchOpen.value) return
  /* a drag that ends over the skin is not a click on it. The click arrives
     a few milliseconds after the last move, so a short window catches it
     without swallowing the next honest press. */
  if (searchBall.value && performance.now() - ballMovedAt < 400) return
  searchPress.value = true
  if (searchBeat !== null) window.clearTimeout(searchBeat)
  searchBeat = window.setTimeout(() => {
    searchPress.value = false
    searchOpen.value = true
    nextTick(() => searchField.value?.focus())
  }, reduceMotion.value ? 0 : 90)
}

function awaySearch() {
  if (searchValue.value.trim()) return
  searchOpen.value = false
}

function onSearchInput(event: Event) {
  searchValue.value = (event.target as HTMLInputElement).value
  emitValue(searchValue.value)
  searchBusy.value = true
  if (searchRest !== null) window.clearTimeout(searchRest)
  searchRest = window.setTimeout(() => { searchBusy.value = false }, 340)
}

function onSearchKey(event: KeyboardEvent) {
  if (event.key !== 'Escape') return
  event.preventDefault()
  searchValue.value = ''
  searchOpen.value = false
  searchField.value?.blur()
}

function onSearchPointerMove(event: PointerEvent) {
  /* `!== false`, not `!follow`: a caller who leaves the prop out (or a
     stale hot compile that has not picked it up) still gets the magnet. */
  /* the ball owns the pointer while it is on; a magnet on top of it would
     pull the skin out of the hand */
  if (props.ball === true || props.follow === false || props.variant !== 'search' || searchOpen.value || reduceMotion.value) return
  const el = searchFrame.value
  if (!el) return
  const box = el.getBoundingClientRect()
  const scale = box.width / (el.offsetWidth || box.width) || 1
  const dx = (event.clientX - (box.left + box.width / 2)) / scale
  const dy = (event.clientY - (box.top + box.height / 2)) / scale
  const d = Math.hypot(dx, dy)
  const radius = 110
  if (d > radius) {
    searchLean.x = 0
    searchLean.y = 0
    return
  }
  const give = typeof props.give === 'number' ? props.give : 50
  /* A few pixels, never a drag: at 50 the circle leans about seven. */
  const pull = Math.pow(1 - d / radius, 1.4) * (3 + (give / 100) * 8)
  searchLean.x = (dx / (d || 1)) * pull
  searchLean.y = (dy / (d || 1)) * pull
}

function resetSearchLean() {
  searchLean.x = 0
  searchLean.y = 0
}

watch(() => props.follow, (on) => {
  if (!on) resetSearchLean()
})

/* ══ lifecycle ══════════════════════════════════════════════════════════ */
onMounted(() => {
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
  reduceMotion.value = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (props.showcase) {
    labelQuiet.value = !!window.matchMedia?.('(pointer: coarse)').matches
  }
  searchRoomQuery = window.matchMedia?.('(max-width: 760px)') ?? null
  searchCoarseQuery = window.matchMedia?.('(pointer: coarse)') ?? null
  readSearchQueries()
  searchRoomQuery?.addEventListener?.('change', readSearchQueries)
  searchCoarseQuery?.addEventListener?.('change', readSearchQueries)
  measureLabel()
  document.fonts?.ready?.then(measureLabel).catch(() => {})
  if (props.variant === 'counter') nextTick(paintCount)
  window.addEventListener('pointerdown', onDocumentPointer)
  window.addEventListener('pointermove', onSearchPointerMove, { passive: true })
  document.addEventListener('pointerleave', resetSearchLean)
})

onBeforeUnmount(() => {
  themeQuery?.removeEventListener?.('change', readTheme)
  themeObserver?.disconnect()
  window.removeEventListener('pointerdown', onDocumentPointer)
  window.removeEventListener('pointermove', onSearchPointerMove)
  document.removeEventListener('pointerleave', resetSearchLean)
  searchRoomQuery?.removeEventListener?.('change', readSearchQueries)
  searchCoarseQuery?.removeEventListener?.('change', readSearchQueries)
  if (raf) cancelAnimationFrame(raf)
  raf = 0
  if (countRaf) cancelAnimationFrame(countRaf)
  countRaf = 0
  if (countFling) cancelAnimationFrame(countFling)
  countFling = 0
  releaseCount()
  if (searchRaf) cancelAnimationFrame(searchRaf)
  searchRaf = 0
  if (ballRaf) cancelAnimationFrame(ballRaf)
  ballRaf = 0
  if (searchBeat !== null) window.clearTimeout(searchBeat)
  if (searchRest !== null) window.clearTimeout(searchRest)
  timers.forEach((id) => window.clearTimeout(id))
  if (acLeaveTimer !== null) window.clearTimeout(acLeaveTimer)
  if (acStreamTimer !== null) window.clearTimeout(acStreamTimer)
  if (tagBlurTimer !== null) window.clearTimeout(tagBlurTimer)
  if (cmdTimer !== null) window.clearTimeout(cmdTimer)
  if (errTimer !== null) window.clearTimeout(errTimer)
  if (inviteTimer !== null) window.clearTimeout(inviteTimer)
})
</script>

<template>
  <div class="fv-inp" :data-variant="variant" :data-theme="theme" :style="rootStyle">
    <!-- ══ label ═══════════════════════════════════════════════════════ -->
    <div
      v-if="variant === 'label'"
      class="fv-inp-lbi"
      :data-up="labelUp"
      :data-focus="labelFocus"
      :data-filled="labelValue.length > 0"
    >
      <div class="fv-inp-lbi-box" :style="labelBoxStyle">
        <svg class="fv-inp-lbi-ring" :width="280" :height="52" viewBox="0 0 280 52" aria-hidden="true">
          <path :d="ring.right" />
          <path :d="ring.left" />
          <path class="fv-inp-lbi-gap" :d="ring.gapL" pathLength="1" />
          <path class="fv-inp-lbi-gap" :d="ring.gapR" pathLength="1" />
        </svg>

        <label ref="labelEl" class="fv-inp-lbi-label" :for="labelId">
          <span v-for="(ch, i) in labelChars" :key="i" :style="{ '--i': i } as CSSProperties">{{ ch }}</span>
        </label>

        <input
          :id="labelId"
          ref="labelInput"
          class="fv-inp-lbi-field"
          :data-flip="labelFlip % 2"
          :type="labelType"
          :name="showcase ? 'search-preview' : undefined"
          :data-1p-ignore="showcase || undefined"
          :data-lpignore="showcase ? 'true' : undefined"
          :data-bwignore="showcase || undefined"
          :data-form-type="showcase ? 'other' : undefined"
          :value="labelValue"
          :disabled="disabled"
          :inputmode="labelQuiet ? 'none' : undefined"
          :style="labelFieldStyle"
          autocomplete="off"
          autocorrect="off"
          autocapitalize="off"
          spellcheck="false"
          :aria-label="labelName"
          @input="onLabelInput"
          @focus="labelFocus = true"
          @blur="labelFocus = false"
        />

        <button
          v-if="secret"
          class="fv-inp-lbi-eye"
          type="button"
          :data-show="labelReveal"
          :aria-label="labelReveal ? 'Hide password' : 'Show password'"
          @pointerdown.prevent
          @click="toggleReveal"
        >
          <IconEye :size="16" />
          <IconEyeOff :size="16" />
        </button>
      </div>
    </div>

    <!-- ══ password ════════════════════════════════════════════════════ -->
    <div v-else-if="variant === 'password'" class="fv-inp-pws" :style="passwordStyle">
      <label class="fv-inp-pws-field">
        <input
          class="fv-inp-pws-input"
          :type="passwordShow ? 'text' : 'password'"
          :value="passwordValue"
          :disabled="disabled"
          :placeholder="placeholder ?? 'Password'"
          autocomplete="new-password"
          spellcheck="false"
          aria-label="Password"
          @input="onPasswordInput"
        />
        <button
          class="fv-inp-pws-eye"
          type="button"
          :aria-label="passwordShow ? 'Hide' : 'Show'"
          @click="passwordShow = !passwordShow"
        >
          <IconEyeOff v-if="passwordShow" :size="18" :stroke="1.8" />
          <IconEye v-else :size="18" :stroke="1.8" />
        </button>
      </label>

      <div v-if="showRules" class="fv-inp-pws-panel">
        <div class="fv-inp-pws-meter">
          <div class="fv-inp-pws-bar">
            <span v-for="i in 4" :key="i" class="fv-inp-pws-seg">
              <i :style="{ '--i': String(i - 1) } as CSSProperties" :data-on="i - 1 < passwordScore ? '' : undefined" />
            </span>
          </div>
          <span class="fv-inp-pws-word">
            <span :style="{ '--i': String(passwordScore) } as CSSProperties" :data-on="passwordScore > 0 ? '' : undefined">
              {{ passwordWord }}
            </span>
          </span>
        </div>
      </div>

      <ul v-if="showRules" class="fv-inp-pws-rules">
        <li v-for="(rule, i) in passwordRules" :key="rule" :data-met="passwordMet[i] ? '' : undefined">
          <svg class="fv-inp-pws-tick" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <circle cx="9" cy="9" r="8" />
            <path d="M5.5 9.2 L8 11.6 L12.5 6.4" />
          </svg>
          {{ rule }}
        </li>
      </ul>
    </div>

    <!-- ══ code ════════════════════════════════════════════════════════ -->
    <div v-else-if="variant === 'code'" class="fv-inp-otp" :data-phase="codePhase">
      <div class="fv-inp-otp-row" :style="{ width: `${codeRowWidth}px`, height: `${CELL_H}px` }">
        <div class="fv-inp-otp-goo" aria-hidden="true" :style="{ filter: reduceMotion ? undefined : `url(#${gooId})` }">
          <span v-for="i in codeIndices" :key="`cell-${i}`" class="fv-inp-otp-cell" :style="codeCellStyle(i)" />
          <span v-if="capsule.visible" class="fv-inp-otp-cell" :style="capsuleStyle" />
        </div>

        <span v-for="i in codeIndices" :key="`slot-${i}`" class="fv-inp-otp-slot" :style="codeSlotStyle(i)">
          <span
            v-if="codeValue[i]"
            :key="`${i}-${codeValue[i]}`"
            class="fv-inp-otp-digit"
            :style="digitStyle(i)"
          >{{ codeValue[i] }}</span>
        </span>

        <i class="fv-inp-otp-caret" :data-on="codeTyping ? 'true' : undefined" :style="caretStyle" />

        <span class="fv-inp-otp-ok" :style="okStyle">
          <IconCheck :size="14" />
          Verified
        </span>

        <input
          ref="codeInput"
          class="fv-inp-otp-field"
          :value="codeValue"
          :disabled="disabled"
          inputmode="numeric"
          autocomplete="one-time-code"
          data-1p-ignore
          data-lpignore="true"
          data-bwignore
          data-form-type="other"
          :maxlength="codeN"
          spellcheck="false"
          :aria-label="codePhase === 'ok' ? 'Verified. Press to enter a new code' : `${codeN}-digit code`"
          @input="onCodeInput"
          @focus="codeFocus = true"
          @blur="codeFocus = false"
          @pointerdown="reopenCode"
        />
      </div>

      <svg class="fv-inp-defs" aria-hidden="true" focusable="false">
        <defs>
          <filter :id="gooId" x="-50%" y="-50%" width="200%" height="200%" color-interpolation-filters="sRGB">
            <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="smear" />
            <feColorMatrix
              in="smear"
              type="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -12"
            />
          </filter>
        </defs>
      </svg>
    </div>

    <!-- ══ tags ════════════════════════════════════════════════════════ -->
    <div v-else-if="variant === 'tags'" class="fv-inp-tgi" :style="tagStyle">
      <div class="fv-inp-tgi-field" :style="{ borderRadius: `${clamp(corner, 0, 22)}px`, minHeight: '84px' }" @click="tagInput?.focus()">
        <span
          v-for="tag in tags"
          :key="tag"
          class="fv-inp-tgi-chip"
          :data-armed="tagArmed === tag ? '' : undefined"
        >
          {{ tag }}
          <button class="fv-inp-tgi-x" type="button" :aria-label="`Remove ${tag}`" @click.stop="removeTag(tag)">
            <IconX :size="15" :stroke="1.8" />
          </button>
        </span>

        <input
          ref="tagInput"
          class="fv-inp-tgi-input"
          :value="tagText"
          :disabled="disabled || tags.length >= tagLimit"
          :placeholder="placeholder ?? 'Add tag'"
          aria-label="Add tag"
          :style="{ flexBasis: '100%', height: '30px' }"
          @focus="onTagFocus"
          @blur="onTagBlur"
          @input="tagText = ($event.target as HTMLInputElement).value; tagArmed = null; tagCursor = 0"
          @keydown="onTagKey"
        />

        <ul v-if="tagMenu" class="fv-inp-tgi-menu" role="listbox" aria-label="Tag suggestions">
          <li
            v-for="(tag, i) in tagMatches"
            :key="tag"
            role="option"
            :aria-selected="i === tagCursor"
            :data-on="i === tagCursor ? '' : undefined"
            @pointerdown.prevent="addTag(tag)"
            @pointerenter="tagCursor = i"
          >{{ tag }}</li>
        </ul>
      </div>
    </div>

    <!-- ══ autocomplete ════════════════════════════════════════════════ -->
    <div v-else-if="variant === 'autocomplete'" class="fv-inp-aac" :data-focus="acFocus ? '' : undefined">
      <div class="fv-inp-aac-body" @pointerdown="acField?.focus()">
        <textarea
          ref="acField"
          class="fv-inp-aac-field"
          :value="acDraft"
          aria-label="Draft"
          spellcheck="false"
          @input="acTyped(($event.target as HTMLTextAreaElement).value)"
          @focus="acFocus = true"
          @blur="acFocus = false"
          @keydown="onAcKey"
        />
        <p class="fv-inp-aac-text">
          {{ acDraft }}<span v-for="(w, i) in acTaken" :key="`t${i}`" class="fv-inp-aac-in">{{ w }}</span><span ref="acCaretEl" class="fv-inp-aac-caret" /><span
            v-for="(w, i) in acGhosts"
            :key="`g${i}`"
            class="fv-inp-aac-ghost"
            :data-pick="acPick === i ? '' : undefined"
            :data-last="i === acGhosts.length - 1 ? '' : undefined"
            @mouseenter="acPick = i"
            @mouseleave="acPick = null"
            @pointerdown.prevent="acTake(i + 1)"
          >{{ w }}</span><span v-if="acLeaving !== null" class="fv-inp-aac-leave">{{ acLeaving }}</span>
        </p>
      </div>

      <div class="fv-inp-aac-foot">
        <span class="fv-inp-aac-hint"><kbd>Tab</kbd> Accept</span>
        <span class="fv-inp-aac-hint"><kbd>→</kbd> Word</span>
        <button
          class="fv-inp-aac-again"
          type="button"
          aria-label="Start over"
          :disabled="!acCanReset"
          @pointerdown.prevent
          @click="acReset"
        >
          <IconRotate :size="15" :stroke="1.8" />
        </button>
      </div>
    </div>

    <!-- ══ chat ════════════════════════════════════════════════════════ -->
    <div v-else-if="variant === 'chat'" class="fv-inp-aci" :style="chatStyle">
      <div
        ref="chatBox"
        class="fv-inp-aci-box"
        :data-open="chatOpen ? '' : undefined"
        @click="openChat"
      >
        <input
          ref="chatInput"
          class="fv-inp-aci-field"
          :value="chatText"
          :disabled="disabled"
          :placeholder="placeholder ?? 'Ask anything...'"
          aria-label="Prompt"
          @input="onChatInput"
          @keydown="onChatKey"
        />

        <div class="fv-inp-aci-tools">
          <button
            v-if="attach"
            class="fv-inp-aci-tool fv-inp-aci-icon"
            type="button"
            aria-label="Attach files"
            :style="{ '--n': '0' } as CSSProperties"
            @click.stop
          >
            <IconPlus :size="18" :stroke="1.8" />
          </button>

          <span v-if="modelMenu" class="fv-inp-aci-pick" :style="{ '--n': '1' } as CSSProperties">
            <button
              class="fv-inp-aci-tool"
              :aria-expanded="chatMenu"
              @click.stop="chatMenu = !chatMenu"
            >
              {{ models[chatPick] }}
              <IconChevronDown :size="14" />
            </button>
            <div class="fv-inp-aci-menu" :data-on="chatMenu ? '' : undefined">
              <button
                v-for="(model, i) in models"
                :key="model"
                class="fv-inp-aci-opt"
                :data-on="i === chatPick ? '' : undefined"
                @click.stop="chatPick = i; chatMenu = false"
              >
                {{ model }}
                <IconCheck v-if="i === chatPick" :size="14" />
              </button>
            </div>
          </span>

          <button
            v-if="effort"
            class="fv-inp-aci-tool"
            type="button"
            :style="{ '--n': '2' } as CSSProperties"
            @click.stop="cycleEffort"
          >
            <span class="fv-inp-aci-bars">
              <i v-for="i in 3" :key="i" :data-on="i - 1 <= chatEffort ? '' : undefined" />
            </span>
            {{ efforts[chatEffort] }}
          </button>
        </div>

        <button
          class="fv-inp-aci-go"
          type="button"
          :data-full="chatText ? '' : undefined"
          :aria-label="chatText ? 'Send' : 'Voice input'"
          @click.stop="submitChat"
        >
          <IconMic class="fv-inp-aci-mic" :size="16" :stroke="1.8" />
          <IconArrowUp class="fv-inp-aci-up" :size="16" />
        </button>
      </div>
    </div>

    <!-- ══ command ═════════════════════════════════════════════════════ -->
    <div v-else-if="variant === 'command'" class="fv-inp-cmd-goo" :style="cmdStyle">
      <Liquid
        class="fv-inp-cmd-goo-layer"
        :blur="cmdBlur"
        :contrast="edge"
        :fill="cmdFill"
        :filter-padding="40"
      >
        <LiquidItem effect="morph" :morph="cmdMorph">
          <div class="fv-inp-cmd" :data-has="cmdOpen ? 'true' : 'false'" @pointerdown="openCmd">
            <input
              ref="cmdInput"
              :value="cmdText"
              :disabled="disabled"
              :placeholder="placeholder ?? 'Ask anything...'"
              aria-label="Command"
              @input="onCmdInput"
              @keydown="onCmdKey"
            />
            <button
              type="button"
              class="fv-inp-cmd-mic"
              :data-show="cmdOpen ? 'true' : 'false'"
              aria-label="Voice input"
              @pointerdown.stop
            >
              <IconAudioLines :size="18" :stroke="1.9" />
            </button>
            <button
              type="button"
              class="fv-inp-cmd-go"
              :data-on="cmdOpen ? 'true' : 'false'"
              :data-armed="cmdText ? 'true' : 'false'"
              :aria-label="cmdText ? 'Send command' : 'Command'"
              @pointerdown.stop="cmdOpen ? (cmdText ? submitCmd() : undefined) : openCmd()"
            >
              <IconArrowUp :size="18" />
            </button>
          </div>
        </LiquidItem>
      </Liquid>
    </div>

    <!-- ══ error ═══════════════════════════════════════════════════════ -->
    <div v-else-if="variant === 'error'" class="fv-inp-fer-frame">
      <div class="fv-inp-fer" :data-error="errError ? '' : undefined" :style="errStyle">
        <div class="fv-inp-fer-stack">
          <div :key="errShake" class="fv-inp-fer-field" :data-shake="errShake ? '' : undefined">
            <input
              class="fv-inp-fer-input"
              type="email"
              :value="errText"
              :disabled="disabled"
              :placeholder="placeholder ?? 'you@studio.com'"
              :aria-invalid="errError"
              :aria-describedby="errMsgId"
              @input="onErrInput"
              @keydown="onErrKey"
            />
            <button class="fv-inp-fer-go" type="button" aria-label="Submit email" @click="submitEmail">
              <span class="fv-inp-fer-word" :data-on="!errSent ? '' : undefined">
                <IconArrowRight :size="18" />
              </span>
              <span class="fv-inp-fer-word" :data-on="errSent ? '' : undefined">✓</span>
            </button>
          </div>
          <div class="fv-inp-fer-drop">
            <div class="fv-inp-fer-clip">
              <div :id="errMsgId" class="fv-inp-fer-msg" role="alert">
                <IconAlert :size="15" :stroke="1.8" />
                {{ errorMessage }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ══ invite ══════════════════════════════════════════════════════ -->
    <div v-else-if="variant === 'invite'" class="fv-inp-inv">
      <h3 class="fv-inp-inv-title">{{ title }}</h3>

      <div class="fv-inp-inv-row">
        <div class="fv-inp-inv-faces">
          <span v-for="(name, i) in members" :key="name" class="fv-inp-inv-face">
            <span class="fv-inp-inv-orb" :style="{ background: ORBS[i % ORBS.length] }">
              <span class="fv-inp-inv-letter">{{ name }}</span>
            </span>
          </span>
          <template v-if="inviteSent">
            <span
              v-for="(email, i) in initialInvites"
              :key="email"
              class="fv-inp-inv-face"
              :style="{ animation: `fv-inp-face-in 420ms cubic-bezier(.24,${inviteOver},.38,1) ${i * stagger}ms both` }"
            >
              <span class="fv-inp-inv-orb" :style="{ background: ORBS[(i + 3) % ORBS.length] }">
                <span class="fv-inp-inv-letter">{{ email[0].toUpperCase() }}</span>
              </span>
            </span>
          </template>
        </div>
        <span class="fv-inp-inv-count">
          <span :key="inviteCount" class="fv-inp-inv-num">{{ inviteCount }} members</span>
        </span>
      </div>

      <div class="fv-inp-inv-bar">
        <div
          class="fv-inp-inv-field"
          :data-one="invitees.length <= 2 ? '' : undefined"
          @click="inviteInput?.focus()"
        >
          <span
            v-for="(email, i) in invitees"
            :key="email"
            class="fv-inp-inv-chip"
            :data-fly="inviteFlying ? '' : undefined"
            :style="inviteChipStyle(i)"
          >
            <span class="fv-inp-inv-face fv-inp-inv-face-chip">
              <span class="fv-inp-inv-letter">{{ email[0].toUpperCase() }}</span>
            </span>
            <span class="fv-inp-inv-email">{{ email }}</span>
            <button
              class="fv-inp-inv-x"
              type="button"
              :aria-label="`Remove ${email}`"
              @click.stop="removeInvite(email)"
            >
              <IconX :size="12" />
            </button>
          </span>

          <button v-if="inviteSent" class="fv-inp-inv-undo" type="button" @click="undoInvites">Undo</button>
          <input
            v-else
            ref="inviteInput"
            class="fv-inp-inv-input"
            :value="inviteText"
            :disabled="disabled"
            :placeholder="placeholder ?? 'Add people…'"
            aria-label="Add people"
            @input="inviteText = ($event.target as HTMLInputElement).value"
            @keydown="onInviteKey"
          />
        </div>

        <button
          class="fv-inp-inv-go"
          type="button"
          :data-ready="invitees.length ? '' : undefined"
          :data-sent="inviteSent ? '' : undefined"
          @click="sendInvites"
        >
          <span :key="inviteSent ? 'sent' : 'ready'" class="fv-inp-inv-go-label">
            {{ inviteSent ? 'Invited' : 'Invite' }}
          </span>
        </button>
      </div>
    </div>

    <!-- ══ counter ═════════════════════════════════════════════════════ -->
    <div v-else-if="variant === 'counter'" class="fv-inp-rct" :style="countStyle">
      <button
        class="fv-inp-rct-btn"
        type="button"
        aria-label="Less"
        @pointerdown="pressCount(-1)"
        @pointerup="releaseCount"
        @pointerleave="releaseCount"
        @pointercancel="releaseCount"
        @keydown.enter.prevent="bumpCount(-1)"
        @keydown.space.prevent="bumpCount(-1)"
      >
        <IconMinus :size="16" :stroke="2.2" />
      </button>

      <div
        ref="countNum"
        class="fv-inp-rct-num"
        :data-editing="countEditing ? '' : undefined"
        :role="countEditing ? undefined : 'spinbutton'"
        :aria-valuenow="countEditing ? undefined : countValue"
        :aria-valuemin="countEditing ? undefined : 0"
        :aria-valuemax="countEditing ? undefined : COUNT_MAX"
        :aria-label="countEditing ? undefined : 'Count. Drag to change, or double-click to type a value.'"
        :tabindex="countEditing ? undefined : 0"
        :title="countEditing ? undefined : 'Double-click to type a value'"
        @keydown.up.prevent="bumpCount(1)"
        @keydown.down.prevent="bumpCount(-1)"
        @pointerdown="onCountDown"
        @pointermove="onCountMove"
        @pointerup="onCountUp"
        @pointercancel="onCountUp"
        @dblclick="openCountEdit"
      >
        <input
          v-if="countEditing"
          ref="countEditInput"
          class="fv-inp-rct-edit"
          type="text"
          inputmode="numeric"
          autocomplete="off"
          spellcheck="false"
          :value="countEditText"
          aria-label="Type a count"
          @input="onCountEditInput"
          @keydown="onCountEditKey"
          @blur="onCountEditBlur"
          @pointerdown.stop
        />
        <template v-else>
          <span v-for="p in COUNT_ORDER" :key="p" class="fv-inp-rct-pair">
            <span class="fv-inp-rct-col" :data-on="p < countShown ? '' : undefined">
              <span class="fv-inp-rct-strip" :ref="(el) => setCountStrip(el, p)">
                <span v-for="(digit, j) in COUNT_DIGITS" :key="j">{{ digit }}</span>
              </span>
            </span>
            <span v-if="p === 3" class="fv-inp-rct-sep" :data-on="countShown > 3 ? '' : undefined">,</span>
          </span>
        </template>
      </div>

      <button
        class="fv-inp-rct-btn"
        type="button"
        aria-label="More"
        @pointerdown="pressCount(1)"
        @pointerup="releaseCount"
        @pointerleave="releaseCount"
        @pointercancel="releaseCount"
        @keydown.enter.prevent="bumpCount(1)"
        @keydown.space.prevent="bumpCount(1)"
      >
        <IconPlus :size="16" :stroke="2.2" />
      </button>
    </div>

    <!-- ══ search ══════════════════════════════════════════════════════ -->
    <div
      v-else-if="variant === 'search'"
      ref="searchFrame"
      class="fv-inp-sek"
      :data-open="searchOpen ? '' : undefined"
      :data-press="searchPress ? '' : undefined"
      :data-busy="searchBusy ? '' : undefined"
      :data-ball="ball ? '' : undefined"
      :data-ball-live="searchBallLive ? '' : undefined"
      :style="searchStyle"
    >
      <!-- The merged silhouette: two circles, one goo. The tail is painted
           first and the body second, though the filter merges their order. -->
      <div
        v-if="ball"
        class="fv-inp-sek-goo"
        aria-hidden="true"
        :style="{ filter: reduceMotion ? undefined : `url(#${searchGooId})` }"
      >
        <span ref="searchTail" class="fv-inp-sek-blob" />
        <span ref="searchBlob" class="fv-inp-sek-blob" />
      </div>

      <div class="fv-inp-sek-skin">
        <svg class="fv-inp-sek-lens" viewBox="0 0 18 18" aria-hidden="true">
          <circle cx="7.6" cy="7.6" r="5.4" />
          <path d="M11.6 11.6 L15.4 15.4" />
        </svg>

        <input
          ref="searchField"
          class="fv-inp-sek-field"
          type="text"
          :value="searchValue"
          :placeholder="placeholder ?? 'Search'"
          aria-label="Search"
          :inputmode="searchTouch ? 'none' : undefined"
          :tabindex="searchOpen ? 0 : -1"
          autocomplete="off"
          spellcheck="false"
          @input="onSearchInput"
          @blur="awaySearch"
          @keydown="onSearchKey"
        />

        <button
          v-if="!searchOpen"
          class="fv-inp-sek-hit"
          type="button"
          aria-label="Search"
          :title="ball ? 'Drag the ball, or press to search' : undefined"
          @click="startSearch"
          @pointerdown="ballDown"
          @pointermove="ballMove"
          @pointerup="ballUp"
          @pointercancel="ballUp"
        />
      </div>

      <svg v-if="ball" class="fv-inp-defs" aria-hidden="true" focusable="false">
        <defs>
          <filter :id="searchGooId" x="-50%" y="-50%" width="200%" height="200%" color-interpolation-filters="sRGB">
            <feGaussianBlur in="SourceGraphic" stdDeviation="4.5" result="smear" />
            <feColorMatrix
              in="smear"
              type="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 16 -6.17"
            />
          </filter>
        </defs>
      </svg>
    </div>
  </div>
</template>
