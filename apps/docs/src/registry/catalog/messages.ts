import type { ComponentMeta } from '../types'

export const messages: ComponentMeta = {
  slug: 'messages',
  name: 'Messages',
  packageName: 'messages',
  importPath: 'familiar-vue/messages',
  importNames: ['MessageThread', 'MessageComposer', 'MessageInbox', 'MessageSettings'],
  description: 'A conversation thread, the box that writes into it, an inbox of conversations, and the settings for who may write.',
  longDescription:
    'MessageThread draws one bubble per message and hands each bubble to MessageActions, so the hover actions, the right-click menu and the optional emoji picker are that component\'s. Pictures sit above the bubble and the reader\'s own bubbles invert. MessageComposer adds pictures and a row of emoji to the text, MessageInbox lists conversations with unread counts, and MessageSettings chooses who may start a conversation and which reminders arrive.',
  category: 'Interface',
  tags: ['message', 'chat', 'thread', 'composer', 'inbox', 'emoji', 'images', 'notifications', 'settings'],
  status: 'beta',
  sourceUrl: 'https://github.com',
  runtime: 'DOM',
  featured: false,
  props: [
    { name: 'messages', type: 'ThreadMessage[]', description: 'The messages of a thread, oldest first. Each has id, body, images, mine, createdAt and reactions.' },
    { name: 'person', type: 'MessagePerson', description: 'The other person, named in the thread header and drawn as an avatar.' },
    { name: 'picker', type: 'boolean', defaultValue: 'false', description: 'Offer the emoji reaction picker on each bubble. Off by default.' },
    { name: 'menu', type: 'MessageMenuItem[]', description: 'Right-click menu of each bubble, passed through to MessageActions.' },
    { name: 'v-model', type: 'string', description: 'On MessageComposer, the text being written.' },
    { name: 'maxImages', type: 'number', defaultValue: '4', description: 'Most pictures one message may carry.' },
    { name: 'allowImages', type: 'boolean', defaultValue: 'true', description: 'Allow attaching pictures.' },
    { name: 'allowEmoji', type: 'boolean', defaultValue: 'true', description: 'Allow inserting emoji.' },
    { name: '@submit', type: 'MessageDraft', description: 'Fires when the composer sends. The draft keeps its text and pictures until the caller clears it.' },
    { name: 'conversations', type: 'InboxConversation[]', description: 'The conversations MessageInbox lists, newest first.' },
    { name: 'v-model (settings)', type: 'MessageSettingsValue', description: 'Who may message, and which reminder channels are on.' },
  ],
  usage: `<script setup lang="ts">
import { ref } from 'vue'
import { MessageThread, MessageComposer } from 'familiar-vue/messages'
import type { MessageDraft, ThreadMessage } from 'familiar-vue/messages'

const text = ref('')
const messages = ref<ThreadMessage[]>([
  { id: '1', body: 'The new flow is up.', createdAt: Date.now() - 60000 },
  { id: '2', body: 'Looking now.', mine: true, createdAt: Date.now() },
])

function send(draft: MessageDraft) {
  messages.value.push({ id: String(Date.now()), body: draft.body, images: draft.images, mine: true, createdAt: Date.now() })
  text.value = ''
}
</script>

<template>
  <MessageThread
    :messages="messages"
    :person="{ id: 'ada', name: 'Ada' }"
    picker
  />
  <MessageComposer v-model="text" @submit="send" />
</template>`,
  preview: { kind: 'messages', accent: '#5b8def' },
  demo: () => import('../../demos/MessagesDemo.vue'),
}
