<script setup lang="ts">
/* ══ Chat Message ═════════════════════════════════════════════════════════
 * A role-aware chat row. The user turn sits on the right by default; the
 * assistant stays on the left. The host owns the content slot, so markdown,
 * actions and errors can keep their existing appearance.
 */
import { computed } from 'vue'
import { ensureLayoutStyles } from './styles'
import type { ChatMessageProps } from './types'

defineOptions({ name: 'ChatMessage' })
ensureLayoutStyles()

const props = withDefaults(defineProps<ChatMessageProps>(), {
  role: 'assistant',
  name: '',
  detail: '',
  alignUserEnd: true,
  className: '',
})

const classes = computed(() => [
  'fv-chat-message',
  `fv-chat-message--${props.role}`,
  props.alignUserEnd && props.role === 'user' ? 'is-mine' : null,
  props.className,
])
</script>

<template>
  <article :class="classes">
    <slot name="avatar">
      <span v-if="name" class="fv-chat-message-avatar" aria-hidden="true">{{ name.slice(0, 1) }}</span>
    </slot>
    <div class="fv-chat-message-main">
      <div v-if="name || detail" class="fv-chat-message-name">
        <strong v-if="name">{{ name }}</strong>
        <span v-if="detail">{{ detail }}</span>
      </div>
      <slot />
    </div>
  </article>
</template>
