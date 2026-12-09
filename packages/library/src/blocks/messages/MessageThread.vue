<script setup lang="ts">
/* ══ Message thread — one bubble per message, on the message-actions pill
 *
 * Each bubble is a MessageActions, so the hover actions, the right-click
 * menu and the reaction picker are that component's, not a second copy.
 * Pictures sit above the pill; the reader's own bubbles invert and move to
 * the right. The thread only reports what happened: which message, and
 * which action or reaction.
 */
import { computed, nextTick, ref } from 'vue'
import { MessageActions } from '../message-actions'
import MessageAvatar from './MessageAvatar.vue'
import MessageDeck from './MessageDeck.vue'
import { ensureMessagesStyles } from './styles'
import { usePageTheme } from './theme'
import type { MessagePerson, MessagesPalette, ThreadMessage } from './types'
import type {
  MessageMenuItem,
  MessageMenuSelect,
  MessageQuickAction,
  MessageQuickActionSelect,
  ReactionChange,
  ReactionOption,
} from '../message-actions/types'

defineOptions({ name: 'MessageThread' })
ensureMessagesStyles()

const props = defineProps({
  messages: { type: Array as () => ThreadMessage[], default: () => [] },
  person: { type: Object as () => MessagePerson | null, default: null },
  personHref: { type: String, default: '' },
  emptyLabel: { type: String, default: 'No messages yet.' },
  error: { type: String, default: '' },
  picker: { type: Boolean, default: false },
  emoji: { type: Array as () => ReactionOption[] | undefined, default: undefined },
  menu: { type: Array as () => MessageMenuItem[] | undefined, default: undefined },
  quickActions: { type: Array as () => MessageQuickAction[] | undefined, default: undefined },
  formatTime: { type: Function as unknown as () => ((createdAt: number) => string) | undefined, default: undefined },
  palette: { type: Object as () => MessagesPalette | undefined, default: undefined },
  ariaLabel: { type: String, default: 'Conversation' },
  replyLocateLabel: { type: String, default: 'Show the message this answers' },
})

const emit = defineEmits<{
  reaction: [event: { id: string } & ReactionChange]
  menuSelect: [event: { id: string } & MessageMenuSelect]
  quickAction: [event: { id: string } & MessageQuickActionSelect]
}>()

const theme = usePageTheme()
const log = ref<HTMLOListElement | null>(null)
const located = ref('')
let locatedTimer = 0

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

/** Bring the quoted message into view and mark it, so the jump is visible. */
function locate(id: string | undefined) {
  if (!id || !log.value) return
  // Message ids start with a digit, and CSS.escape rewrites that into a
  // selector that matches nothing, so compare the attribute as text instead.
  const row = Array.from(log.value.children).find((item) => item instanceof HTMLElement && item.dataset.id === id)
  if (!(row instanceof HTMLElement)) return
  row.scrollIntoView({ behavior: 'smooth', block: 'center' })
  located.value = id
  window.clearTimeout(locatedTimer)
  locatedTimer = window.setTimeout(() => {
    if (located.value === id) located.value = ''
  }, 1600)
}

/** Land on the newest message once the thread has been painted. */
function revealLatest() {
  nextTick(() => {
    const last = log.value?.lastElementChild
    if (last instanceof HTMLElement) last.scrollIntoView({ block: 'end' })
  })
}

defineExpose({ locate, revealLatest })

function time(createdAt: number | undefined): string {
  if (!createdAt) return ''
  if (props.formatTime) return props.formatTime(createdAt)
  try {
    return new Date(createdAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}
</script>

<template>
  <section class="fv-msg fv-msg-thread" :data-theme="theme" :style="paletteStyle" :aria-label="ariaLabel">
    <header v-if="person" class="fv-msg-head">
      <a v-if="personHref" :href="personHref">
        <slot name="person" :person="person"><MessageAvatar :name="person.name" :avatar="person.avatar" :size="28" /></slot>
        <strong class="fv-msg-name">{{ person.name }}</strong>
      </a>
      <template v-else>
        <slot name="person" :person="person"><MessageAvatar :name="person.name" :avatar="person.avatar" :size="28" /></slot>
        <strong class="fv-msg-name">{{ person.name }}</strong>
      </template>
    </header>
    <p v-if="error" class="fv-msg-error" role="alert">{{ error }}</p>
    <p v-if="!messages.length" class="fv-msg-empty">{{ emptyLabel }}</p>
    <ol v-else ref="log" class="fv-msg-log">
      <li v-for="message in messages" :key="message.id" class="fv-msg-row" :data-id="message.id" :class="{ 'is-mine': message.mine, 'is-located': located === message.id }">
        <slot name="avatar" :person="person" :message="message">
          <MessageAvatar v-if="!message.mine && person" :name="person.name" :avatar="person.avatar" :size="28" />
        </slot>
        <div class="fv-msg-bubble">
          <component :is="message.replyToId ? 'button' : 'span'" v-if="message.replyTo" class="fv-msg-quote" :type="message.replyToId ? 'button' : undefined" :aria-label="message.replyToId ? replyLocateLabel : undefined" @click="locate(message.replyToId)">{{ message.replyTo }}</component>
          <MessageDeck v-if="message.body && (message.images?.length || 0) > 1" :images="message.images" />
          <span v-else-if="message.body && message.images?.length" class="fv-msg-pictures">
            <img v-for="(image, index) in message.images" :key="index" :src="image.url" :alt="image.alt || ''" />
          </span>
          <MessageActions
            v-if="message.body || message.images?.length"
            :message="message.body || ''"
            :images="message.body ? undefined : message.images"
            :align="message.mine ? 'end' : 'start'"
            :picker="picker"
            :emoji="emoji"
            :initial="message.reactions"
            :menu="menu"
            :quick-actions="quickActions"
            :aria-label="message.body || (message.images?.length ? 'Picture' : '')"
            @change="emit('reaction', { ...$event, id: message.id })"
            @menu-select="emit('menuSelect', { ...$event, id: message.id })"
            @quick-action="emit('quickAction', { ...$event, id: message.id })"
          />
          <time v-if="time(message.createdAt)" class="fv-msg-time" :datetime="new Date(message.createdAt || 0).toISOString()">{{ time(message.createdAt) }}</time>
        </div>
      </li>
    </ol>
  </section>
</template>
