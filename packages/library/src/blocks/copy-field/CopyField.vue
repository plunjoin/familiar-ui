<script setup lang="ts">
/* ══ Copy Field — a snippet slab with a copy button ═════════════════════
 *
 * Two views. The code view is a slab with a hairline header (file name
 * left, copy glyph right) over an eleven-line, syntax-coloured snippet in
 * the bench's one monospace. The link view is the published pill field:
 * one line of the snippet with the copy glyph at its right.
 *
 * ── ONLY THE ICON MOVES ────────────────────────────────────────────────
 * Pressing the glyph writes the snippet to the clipboard, merges the
 * icon's two pages into a drawn check and passes a sheen through the
 * characters, left to right. Out it runs backwards, quicker.
 */
import { computed, onBeforeUnmount, onMounted, ref, type CSSProperties } from 'vue'
import { CopyGlyph } from './icons'
import { highlightCode } from './highlight'
import { ensureCopyFieldStyles } from './styles'
import { SNIPPET_LINES, SNIPPET_TEXT } from './snippet'
import type { CopyFieldCopied, CopyFieldProps } from './types'
import type { CopyFieldLine, CopyFieldToken } from './snippet'

defineOptions({ name: 'CopyField' })
ensureCopyFieldStyles()

const props = withDefaults(defineProps<CopyFieldProps>(), {
  view: 'code',
  text: undefined,
  highlight: false,
  corner: 20,
  width: 336,
  height: 330,
  stroke: false,
  fit: false,
  file: undefined,
})

const emit = defineEmits<{
  copied: [event: CopyFieldCopied]
}>()

/* ── the snippet, flattened for rendering; a custom `text` renders plain ─ */
interface CharVM { ch: string; i: number }
interface TokenVM { tok: CopyFieldToken; chars: CharVM[] }
interface LineVM { lead: string; tokens: TokenVM[] }

const BUILTIN: LineVM[] = (() => {
  let cursor = 0
  return SNIPPET_LINES.map((line, li) => ({
    lead: `${String(li + 1).padStart(2, ' ')}  `,
    tokens: line.map(([tok, value]) => ({
      tok,
      chars: Array.from(value).map((ch) => ({ ch, i: cursor++ })),
    })),
  }))
})()

const lines = computed<LineVM[]>(() => {
  if (props.text == null) return BUILTIN
  const tokenLines = props.highlight
    ? highlightCode(props.text)
    : props.text.split('\n').map((line) => [['p', line] as [CopyFieldToken, string]])
  let i = 0
  return tokenLines.map((line, li) => ({
    lead: `${String(li + 1).padStart(2, ' ')}  `,
    tokens: line.map(([tok, value]) => ({
      tok,
      chars: Array.from(value).map((ch) => ({ ch, i: i++ })),
    })),
  }))
})

const linkChars = computed(() =>
  Array.from((props.text ?? SNIPPET_TEXT).slice(0, 28)).map((ch, i) => ({ ch, i })))

const copyText = computed(() => props.text ?? SNIPPET_TEXT)

/* ── copy, check, sheen ───────────────────────────────────────────────── */
const done = ref(false)
const run = ref(0)
let timer = 0

async function copy() {
  try {
    await navigator.clipboard?.writeText(copyText.value)
  } catch {
    /* clipboard may be blocked */
  }
  emit('copied', { text: copyText.value, view: props.view ?? 'code' })
  run.value += 1
  done.value = true
  window.clearTimeout(timer)
  timer = window.setTimeout(() => {
    done.value = false
  }, 2200)
}

onBeforeUnmount(() => window.clearTimeout(timer))

const buttonLabel = computed(() =>
  props.copyLabel ?? (props.view === 'link' ? 'Copy link' : 'Copy snippet'),
)

const fileLabel = computed(() => props.file ?? 'Launch.tsx')

/* ── size and palette ─────────────────────────────────────────────────── */
const finite = (value: number, fallback: number) => (Number.isFinite(value) ? value : fallback)

const rootStyle = computed<CSSProperties>(() => {
  const style: Record<string, string> = {
    '--cpy-r': `${finite(props.corner, 20)}px`,
    '--cpy-w': `${finite(props.width, 336)}px`,
    '--cpy-h': `${finite(props.height, 330)}px`,
  }
  const palette = props.palette ?? {}
  if (palette.ink) style['--cpy-ink'] = palette.ink
  if (palette.slab) style['--cpy-slab'] = palette.slab
  return style as CSSProperties
})

/* ── theme: the page's word wins, else the OS ─────────────────────────── */
const theme = ref<'light' | 'dark'>('light')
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
})

onBeforeUnmount(() => {
  themeQuery?.removeEventListener?.('change', readTheme)
  themeObserver?.disconnect()
})

defineExpose({ copy, run })
</script>

<template>
  <div
    class="fv-cpy"
    :data-theme="theme"
    :data-done="done ? '' : undefined"
    :data-view="view"
    :data-fit="fit ? '' : undefined"
    :style="rootStyle"
  >
    <div v-if="view === 'link'" class="fv-cpy-field" :style="{ width: `${finite(width, 336) - 40}px` }">
      <span class="fv-cpy-line" aria-hidden="true">
        <span
          v-for="char in linkChars"
          :key="`${run}-${char.i}`"
          class="fv-cpy-ch"
          :style="{ '--i': String(char.i) }"
        >{{ char.ch }}</span>
      </span>
      <button class="fv-cpy-btn" type="button" :aria-label="buttonLabel" @click="copy">
        <CopyGlyph />
      </button>
    </div>

    <div v-else class="fv-cpy-code">
      <div class="fv-cpy-head">
        <span class="fv-cpy-file">{{ fileLabel }}</span>
        <button class="fv-cpy-btn" type="button" :aria-label="buttonLabel" @click="copy">
          <CopyGlyph />
        </button>
      </div>
      <div class="fv-cpy-lines">
        <div v-for="(line, li) in lines" :key="li" class="fv-cpy-ln">
          <span class="fv-cpy-lead">{{ line.lead }}</span>
          <span class="fv-cpy-line">
            <template v-for="(token, ti) in line.tokens" :key="ti">
              <span :data-tok="token.tok">
                <span
                  v-for="char in token.chars"
                  :key="`${run}-${char.i}`"
                  class="fv-cpy-ch"
                  :style="{ '--i': String(char.i) }"
                >{{ char.ch }}</span>
              </span>
            </template>
          </span>
        </div>
      </div>
    </div>
  </div>
</template>
