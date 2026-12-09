<script setup lang="ts">
import { computed, ref } from 'vue'
import LabSection from '../components/LabSection.vue'
import { MessageComposer, MessageInbox, MessageSettings, MessageThread } from 'familiar-vue/messages'
import type {
  InboxConversation,
  MessageDraft,
  MessageSettingsValue,
  MessagesPalette,
  ThreadMessage,
} from 'familiar-vue/messages'
import type { MessageMenuItem } from 'familiar-vue/message-actions'
import { theme } from '../composables/theme'

const text = ref('')
const composer = ref<{ clear: () => void } | null>(null)
const active = ref('ada')
const picker = ref(false)
const allowImages = ref(true)

const people = {
  ada: { id: 'ada', name: 'Ada' },
  lin: { id: 'lin', name: 'Lin' },
}

const threads = ref<Record<string, ThreadMessage[]>>({
  ada: [
    { id: 'a1', body: 'The new onboarding flow is up for review.', createdAt: Date.now() - 1000 * 60 * 42 },
    { id: 'a2', body: 'Looking now. The first screen reads well.', mine: true, createdAt: Date.now() - 1000 * 60 * 6 },
  ],
  lin: [
    { id: 'l1', body: 'Can you take a look at the cover?', createdAt: Date.now() - 1000 * 60 * 90 },
  ],
})

const conversations = computed<InboxConversation[]>(() => [
  {
    id: 'ada',
    with: people.ada,
    last: threads.value.ada.at(-1)?.body || 'Picture',
    mine: !!threads.value.ada.at(-1)?.mine,
    updatedAt: threads.value.ada.at(-1)?.createdAt,
    unread: 0,
  },
  {
    id: 'lin',
    with: people.lin,
    last: threads.value.lin.at(-1)?.body || '',
    mine: !!threads.value.lin.at(-1)?.mine,
    updatedAt: threads.value.lin.at(-1)?.createdAt,
    unread: 1,
  },
])

const messages = computed(() => threads.value[active.value] ?? [])
const person = computed(() => people[active.value as 'ada' | 'lin'])

const menu: MessageMenuItem[] = [
  { id: 'reply', label: 'Reply', icon: '↩', shortcut: 'R' },
  { id: 'copy', label: 'Copy text', icon: '⧉', shortcut: 'Ctrl C' },
]

const settings = ref<MessageSettingsValue>({
  permission: 'followers',
  channels: [
    { id: 'reply', label: 'Replies', hint: 'Comments on your work.', enabled: true },
    { id: 'mention', label: 'Mentions', hint: 'When someone writes your name.', enabled: true },
    { id: 'like', label: 'Likes', hint: 'When someone saves your work.', enabled: false },
  ],
})

const palette = computed<MessagesPalette>(() => (theme.value === 'light'
  ? { ink: '#1c1c1e', slab: '#fbfaf7', accent: '#3f7226', accentInk: '#fbfaf7' }
  : { ink: '#f2f2ef', slab: '#242529', accent: '#b8e986', accentInk: '#1c1c1e' }))

function send(draft: MessageDraft) {
  const list = threads.value[active.value]
  if (!list) return
  list.push({
    id: String(Date.now()),
    body: draft.body,
    images: draft.images,
    mine: true,
    createdAt: Date.now(),
  })
  text.value = ''
  composer.value?.clear()
}
</script>

<template>
  <LabSection
    id="messages"
    index="11"
    title="Messages"
    package-name="messages"
    description="A conversation, the box that writes into it, and the settings that decide who may write. Each bubble is a Message Actions, so hover actions, the right-click menu and the emoji picker come along. Pictures and emoji are added in the composer."
    source-url="https://github.com"
  >
    <template #stage>
      <div class="messages-stage">
        <MessageInbox
          class="messages-inbox"
          :conversations="conversations"
          :active="active"
          :palette="palette"
          @select="active = $event"
        />
        <div class="messages-talk">
          <MessageThread
            :messages="messages"
            :person="person"
            :picker="picker"
            :menu="menu"
            :palette="palette"
          />
          <MessageComposer
            ref="composer"
            v-model="text"
            :allow-images="allowImages"
            :palette="palette"
            @submit="send"
          />
        </div>
      </div>
      <MessageSettings v-model="settings" class="messages-settings" :palette="palette" />
    </template>

    <template #controls>
      <p class="panel-label">Message controls</p>
      <div class="switch-row">
        <span>Emoji reactions</span>
        <input v-model="picker" type="checkbox" aria-label="Emoji reactions" />
      </div>
      <div class="switch-row">
        <span>Pictures</span>
        <input v-model="allowImages" type="checkbox" aria-label="Allow pictures" />
      </div>
    </template>
  </LabSection>
</template>

<style scoped>
.messages-stage {
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr);
  gap: 16px;
  width: 100%;
  min-height: 420px;
  box-sizing: border-box;
  padding: 16px;
  border-radius: 18px;
  background:
    radial-gradient(circle at 38% 30%, color-mix(in srgb, var(--accent) 12%, transparent), transparent 46%),
    linear-gradient(135deg, var(--surface-2), var(--surface-sunken));
}
.messages-talk { display: flex; flex-direction: column; min-width: 0; }
.messages-settings { margin-top: 16px; }
@media (max-width: 720px) {
  .messages-stage { grid-template-columns: 1fr; }
}
</style>
