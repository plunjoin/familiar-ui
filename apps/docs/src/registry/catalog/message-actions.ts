import type { ComponentMeta } from '../types'

export const messageActions: ComponentMeta = {
  slug: 'message-actions',
  name: 'Message Actions',
  packageName: 'message-actions',
  importPath: 'familiar-vue/message-actions',
  importNames: ['MessageActions'],
  description: 'A message with optional emoji reactions, hover quick actions and a customizable right-click menu.',
  longDescription:
    'With emoji on, one surface has two contents: the message’s pill eases to the width of the emoji row while its words blur away, then a picked emoji arcs down to a measured chip landing, the digit strip rolls up, and the pill turns back into the message. Hovering swells a single emoji, a hold on touch slides along the row, and pressing a chip joins or leaves it. Emoji are opt-in: without `picker` the message stays bare. Hovering it reveals quick action icons, and a right-click opens a menu you define.',
  category: 'Interface',
  tags: ['message', 'actions', 'emoji', 'reactions', 'picker', 'chips', 'spring', 'flight', 'pointer', 'touch', 'menu'],
  status: 'beta',
  sourceUrl: 'https://github.com',
  runtime: 'DOM',
  featured: false,
  props: [
    { name: 'magnify', type: 'number', defaultValue: '50', description: 'How much the emoji under the pointer swells, 0–100.' },
    { name: 'bounce', type: 'number', defaultValue: '45', description: 'How springy the message pill and the chip landings are, 0–100.' },
    { name: 'set', type: "'Work' | 'Classic' | 'Hearts'", defaultValue: "'Work'", description: 'Which built-in emoji row to offer when the picker is on.' },
    { name: 'corner', type: 'number', defaultValue: '20', description: 'Corner radius of the closed message pill, in px.' },
    { name: 'message', type: 'string', defaultValue: "'Shipped the new onboarding flow'", description: 'The message people are reacting to.' },
    { name: 'emoji', type: 'ReactionOption[]', description: 'A custom row of emoji; overrides `set`. Only used when `picker` is on.' },
    { name: 'picker', type: 'boolean', defaultValue: 'false', description: 'Opt in to emoji. Off by default: the message has quick actions and a menu, but no picker.' },
    { name: 'initial', type: 'ReactionChip[]', description: 'Reactions present on first mount. Empty by default; supply chips to show existing reactions.' },
    { name: 'menu', type: 'MessageMenuItem[]', description: 'Items of the right-click menu; omit for the browser’s own menu. Each item has id, label, icon, shortcut, danger and disabled.' },
    { name: 'quickActions', type: 'MessageQuickAction[]', defaultValue: 'more + reply', description: 'Icons revealed beside the message on hover. `more` opens `menu`; `reply` emits quick-action.' },
    { name: 'palette', type: 'MessageActionsPalette', description: 'Ink, slab and accent colors.' },
    { name: 'ariaLabel', type: 'string', defaultValue: "'Message actions'", description: 'Accessible name of the message actions group.' },
    { name: '@change', type: 'ReactionChange', description: 'Fires whenever a reaction is added, joined or removed.' },
    { name: '@menu-select', type: 'MessageMenuSelect', description: 'Fires when a right-click menu item is chosen; the menu then closes.' },
    { name: '@quick-action', type: 'MessageQuickActionSelect', description: 'Fires when a quick action that does not open the menu is pressed.' },
  ],
  usage: `<script setup lang="ts">
import { ref } from 'vue'
import { MessageActions } from 'familiar-vue/message-actions'
import type {
  MessageMenuItem,
  MessageMenuSelect,
  ReactionChange,
} from 'familiar-vue/message-actions'

const reactions = ref('🚀 3   🔥 2')
const action = ref('—')

const initial = [
  { emoji: '🚀', count: 3 },
  { emoji: '🔥', count: 2 },
]

const menu: MessageMenuItem[] = [
  { id: 'reply', label: 'Reply', icon: '↩', shortcut: 'R' },
  { id: 'copy', label: 'Copy text', icon: '⧉', shortcut: 'Ctrl C' },
  { id: 'delete', label: 'Delete', icon: '🗑', danger: true },
]

function onChange(event: ReactionChange) {
  reactions.value = event.reactions.map((r) => \`\${r.emoji} \${r.count}\`).join('   ')
}
function onMenu(event: MessageMenuSelect) {
  action.value = event.item.label
}
</script>

<template>
  <!-- Emoji reactions are opt-in: the picker prop adds the picker. -->
  <MessageActions
    picker
    set="Work"
    :initial="initial"
    :magnify="60"
    :bounce="45"
    :corner="20"
    message="Shipped the new onboarding flow"
    :menu="menu"
    @change="onChange"
    @menu-select="onMenu"
  />
  <!-- No emoji at all: just the message, quick actions and menu. -->
  <MessageActions message="Plain message" :menu="menu" />
</template>`,
  preview: { kind: 'message-actions', accent: '#f5a524' },
  demo: () => import('../../demos/MessageActionsDemo.vue'),
}
