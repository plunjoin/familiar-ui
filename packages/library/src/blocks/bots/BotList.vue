<script setup lang="ts">
/* BotList.vue — a roster of bots, built around BotAvatar.

   Rows pair an avatar with a name, a one-line preview and optional trailing
   metadata, with single selection, hover and focus surfaces, unread badges,
   anchor rows, dark mode and arrow-key focus movement. The avatar is the
   same BotAvatar the family ships; every look is configurable per row. */

import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type CSSProperties,
} from 'vue'
import BotAvatar from './BotAvatar.vue'
import { ensureBotListStyles } from './styles'
import type { BotListProps, BotListSelect, BotListItem } from './list-types'

defineOptions({ name: 'BotList' })
ensureBotListStyles()

const props = withDefaults(defineProps<BotListProps>(), {
  ariaLabel: 'Bots',
  avatarSize: 48,
  theme: 'auto',
  surface: 'card',
  gap: 6,
  divided: false,
  compactAt: 190,
})

const emit = defineEmits<{
  select: [event: BotListSelect]
  'update:modelValue': [id: string]
}>()

interface Row {
  item: BotListItem
  index: number
  id: string
}

const rows = computed<Row[]>(() =>
  (props.items ?? []).map((item, index) => ({
    item,
    index,
    id: item.id ?? String(index),
  }))
)

const ids = computed(() => rows.value.map((row) => row.id))

const initialIndex = (() => {
  const initial = props.initial
  if (initial === undefined) return -1
  if (typeof initial === 'number') {
    return Number.isFinite(initial) ? Math.max(0, Math.trunc(initial)) : -1
  }
  const found = (props.items ?? []).findIndex((item, index) => (item.id ?? String(index)) === initial)
  return found
})()

const innerSelected = ref(initialIndex)

const selectedIndex = computed(() => {
  const last = rows.value.length - 1
  if (props.modelValue !== undefined) {
    const found = ids.value.indexOf(props.modelValue)
    return found >= 0 ? found : -1
  }
  return innerSelected.value >= 0 && innerSelected.value <= last ? innerSelected.value : -1
})

function onSelect(row: Row, event: MouseEvent) {
  if (row.item.disabled) {
    event.preventDefault()
    return
  }
  if (props.modelValue === undefined) innerSelected.value = row.index
  emit('update:modelValue', row.id)
  emit('select', { id: row.id, index: row.index, item: row.item })
}

/* Arrow keys, Home and End walk the focusable rows; Tab keeps its habit. */
function onKeydown(event: KeyboardEvent) {
  const target = event.target as HTMLElement | null
  if (!target || !target.classList.contains('fv-botlist-row')) return
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
  const list = event.currentTarget as HTMLElement | null
  if (!list) return
  const focusable = [...list.querySelectorAll<HTMLElement>('.fv-botlist-row')]
    .filter((row) => row.getAttribute('aria-disabled') !== 'true' && !row.hasAttribute('disabled'))
  if (!focusable.length) return
  const current = focusable.indexOf(target)
  let next = -1
  if (event.key === 'ArrowDown') next = Math.min(focusable.length - 1, Math.max(0, current + 1))
  else if (event.key === 'ArrowUp') next = Math.max(0, current - 1)
  else if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = focusable.length - 1
  if (next < 0) return
  event.preventDefault()
  focusable[next]?.focus()
}

/* ── surface theme ───────────────────────────────────────────────────── */
const resolvedTheme = ref<'light' | 'dark'>(props.theme === 'auto' ? 'light' : props.theme)
let themeQuery: MediaQueryList | null = null

/* ── narrow-rail collapse ──────────────────────────────────────────────
   The list watches its own width: at or below `compactAt` each row keeps
   only its avatar, so the same markup works as a full roster and as a
   rail inside a resizable sidebar. */
const rootEl = ref<HTMLElement | null>(null)
const compact = ref(false)
let sizeObserver: ResizeObserver | null = null

function readCompact() {
  const el = rootEl.value
  if (!el) return
  compact.value = props.compactAt > 0 && el.getBoundingClientRect().width <= props.compactAt
}

function readTheme() {
  if (props.theme !== 'auto') {
    resolvedTheme.value = props.theme
    return
  }
  if (typeof document === 'undefined') return
  const root = document.documentElement
  const explicit =
    root.dataset.theme ??
    (root.classList.contains('dark') ? 'dark' : root.classList.contains('light') ? 'light' : '')
  if (explicit === 'dark' || explicit === 'light') {
    resolvedTheme.value = explicit
  } else {
    resolvedTheme.value = themeQuery?.matches ? 'dark' : 'light'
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
  readCompact()
  if (typeof ResizeObserver === 'undefined') {
    window.addEventListener('resize', readCompact)
    return
  }
  sizeObserver = new ResizeObserver(readCompact)
  if (rootEl.value) sizeObserver.observe(rootEl.value)
})

onBeforeUnmount(() => {
  themeQuery?.removeEventListener?.('change', onThemeChange)
  themeObserver?.disconnect()
  sizeObserver?.disconnect()
  sizeObserver = null
  window.removeEventListener('resize', readCompact)
})

watch(() => props.theme, readTheme)
watch(() => props.compactAt, readCompact)

const rootStyle = computed<CSSProperties>(() => ({
  '--fv-botlist-gap': `${Number.isFinite(props.gap) ? Math.max(0, props.gap) : 6}px`,
  '--fv-botlist-avatar':
    typeof props.avatarSize === 'number' ? `${Math.max(1, props.avatarSize)}px` : props.avatarSize,
}))

function badgeText(unread: number): string {
  return unread > 99 ? '99+' : String(unread)
}
</script>

<template>
  <div
    ref="rootEl"
    class="fv-botlist"
    :data-theme="resolvedTheme"
    :data-surface="surface"
    :data-divided="divided ? 'true' : undefined"
    :data-compact="compact ? 'true' : undefined"
    :style="rootStyle"
  >
    <ul v-if="rows.length" class="fv-botlist-items" :aria-label="ariaLabel" @keydown="onKeydown">
      <li
        v-for="row in rows"
        :key="row.id"
        class="fv-botlist-item"
        :class="{ 'is-selected': row.index === selectedIndex }"
      >
        <component
          :is="row.item.href ? 'a' : 'button'"
          class="fv-botlist-row"
          :href="row.item.href"
          :type="row.item.href ? undefined : 'button'"
          :tabindex="row.item.href && row.item.disabled ? -1 : undefined"
          :disabled="row.item.href ? undefined : row.item.disabled"
          :aria-disabled="row.item.disabled ? 'true' : undefined"
          :aria-current="row.index === selectedIndex ? 'true' : undefined"
          :aria-label="row.item.name"
          :title="compact ? row.item.name : undefined"
          @click="onSelect(row, $event)"
        >
          <span class="fv-botlist-avatar">
            <slot name="avatar" :item="row.item" :index="row.index">
              <BotAvatar
                aria-hidden="true"
                v-bind="row.item.avatar"
                :size="avatarSize"
                :theme="resolvedTheme"
                :interactive="row.item.avatar?.interactive ?? false"
              />
            </slot>
            <span
              v-if="compact && row.item.unread && row.item.unread > 0"
              class="fv-botlist-dot"
              aria-hidden="true"
            />
          </span>

          <span class="fv-botlist-copy">
            <span class="fv-botlist-title">
              <span class="fv-botlist-name">{{ row.item.name }}</span>
              <span v-if="row.item.unread && row.item.unread > 0" class="fv-botlist-badge">
                {{ badgeText(row.item.unread) }}
              </span>
            </span>
            <span v-if="row.item.preview" class="fv-botlist-preview">{{ row.item.preview }}</span>
          </span>

          <span v-if="row.item.meta || $slots.trailing" class="fv-botlist-side">
            <span v-if="row.item.meta" class="fv-botlist-meta">{{ row.item.meta }}</span>
            <slot
              name="trailing"
              :item="row.item"
              :index="row.index"
              :selected="row.index === selectedIndex"
            />
          </span>
        </component>
      </li>
    </ul>

    <div v-else class="fv-botlist-empty">
      <slot name="empty">No bots yet.</slot>
    </div>
  </div>
</template>
