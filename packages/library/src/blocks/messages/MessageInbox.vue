<script setup lang="ts">
/* ══ Message inbox — one row per conversation ════════════════════════════
 *
 * A row is a button: the other person's face, their name, the latest line
 * and a count of what has not been opened. Choosing one emits its id; the
 * caller decides where that leads.
 */
import { computed } from 'vue'
import MessageAvatar from './MessageAvatar.vue'
import { ensureMessagesStyles } from './styles'
import { usePageTheme } from './theme'
import type { InboxConversation, MessagesPalette } from './types'

defineOptions({ name: 'MessageInbox' })
ensureMessagesStyles()

const props = defineProps({
  conversations: { type: Array as () => InboxConversation[], default: () => [] },
  active: { type: String, default: '' },
  emptyLabel: { type: String, default: 'No conversations yet.' },
  minePrefix: { type: String, default: 'You: ' },
  formatTime: { type: Function as unknown as () => ((updatedAt: number) => string) | undefined, default: undefined },
  palette: { type: Object as () => MessagesPalette | undefined, default: undefined },
  ariaLabel: { type: String, default: 'Conversations' },
})

const emit = defineEmits<{ select: [id: string] }>()

const theme = usePageTheme()

const paletteStyle = computed(() => {
  const palette = props.palette
  if (!palette) return undefined
  return {
    '--msg-ink': palette.ink,
    '--msg-slab': palette.slab,
    '--msg-accent': palette.accent,
    '--msg-accent-ink': palette.accentInk,
  }
})

function preview(item: InboxConversation): string {
  const text = item.last || ''
  return item.mine && text ? props.minePrefix + text : text
}
</script>

<template>
  <div class="fv-msg fv-msg-inbox" :data-theme="theme" :style="paletteStyle" role="list" :aria-label="ariaLabel">
    <p v-if="!conversations.length" class="fv-msg-empty">{{ emptyLabel }}</p>
    <button
      v-for="item in conversations"
      :key="item.id"
      type="button"
      role="listitem"
      class="fv-msg-conv"
      :class="{ 'is-active': item.with.id === active || item.id === active }"
      :aria-current="item.with.id === active || item.id === active ? 'true' : undefined"
      @click="emit('select', item.with.id || item.id)"
    >
      <slot name="avatar" :person="item.with"><MessageAvatar :name="item.with.name" :avatar="item.with.avatar" :size="36" /></slot>
      <span class="fv-msg-conv-text">
        <strong>{{ item.with.name }}</strong>
        <small>{{ preview(item) }}</small>
      </span>
      <em v-if="item.unread" class="fv-msg-unread">{{ item.unread }}</em>
    </button>
  </div>
</template>
