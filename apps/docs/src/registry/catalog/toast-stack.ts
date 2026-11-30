import type { ComponentMeta } from '../types'

export const toastStack: ComponentMeta = {
  slug: 'toast-stack',
  name: 'Toast Stack',
  packageName: 'toast-stack',
  importPath: 'familiar-vue/toast-stack',
  importNames: ['ToastStack'],
  description: 'Three notifications gathered at an edge, fanning into a list on hover. Dismiss one and the next rises in front.',
  longDescription:
    'The newest toast sits in front; the two before it are tucked behind with a sliver of each showing above it, a step smaller each. Point at the stack and it fans out into a list, and a spring carries every toast to its new place — opening, closing, a toast leaving and the next arriving are all the same move, a touch under critical so it settles with a hint of give. The frame is the open list’s own size, so the whole list is the hover target and the toasts cannot slide out from under the pointer. Dismiss one and it slides away while a fresh toast rises in at the front from the pool, so the stack never runs out; pressing an action can turn that toast into its resolved self in place. Status icons keep their own solid colours, and reduced motion settles every spring immediately.',
  category: 'Status',
  tags: ['toast', 'notification', 'stack', 'hover', 'spring', 'dismiss', 'action', 'retry', 'status'],
  status: 'stable',
  sourceUrl: 'https://github.com',
  runtime: 'DOM',
  featured: false,
  props: [
    { name: 'peek', type: 'number', defaultValue: '14', description: 'How much of each tucked toast shows above the one in front, in px.' },
    { name: 'gap', type: 'number', defaultValue: '10', description: 'Gap between toasts when the stack is open, in px.' },
    { name: 'corner', type: 'number', defaultValue: '20', description: 'Corner radius of a toast, in px.' },
    { name: 'width', type: 'number', defaultValue: '300', description: 'Natural width of the stack in px; it never exceeds its container.' },
    { name: 'toasts', type: 'ToastStackItem[]', defaultValue: 'the demo trio', description: 'Toasts present on first mount, front first. Each has kind, title, body, an optional action and an optional resolve.' },
    { name: 'pool', type: 'ToastStackItem[]', defaultValue: 'built-in five', description: 'Toasts that rise in at the front as others are dismissed. Defaults to `toasts` when supplied.' },
    { name: 'palette', type: 'ToastStackPalette', description: 'Ink, slab, accent and the four status colours.' },
    { name: 'stroke', type: 'boolean', defaultValue: 'false', description: 'Draw a hairline around every toast. Off by default, as in the source block.' },
    { name: 'ariaLabel', type: 'string', defaultValue: "'Notifications'", description: 'Accessible name of the notifications region.' },
    { name: '@dismiss', type: 'ToastStackDismiss', description: 'Fires when a toast is dismissed, with the toast and its index at that moment.' },
    { name: '@action', type: 'ToastStackAction', description: 'Fires when an inline action is pressed. When the item has a `resolve`, that same toast turns into it in place.' },
  ],
  usage: `<script setup lang="ts">
import { ref } from 'vue'
import { ToastStack } from 'familiar-vue/toast-stack'
import type {
  ToastStackAction,
  ToastStackDismiss,
  ToastStackItem,
} from 'familiar-vue/toast-stack'

const toasts: ToastStackItem[] = [
  {
    kind: 'error',
    title: 'Payment declined',
    body: 'Try another card.',
    action: 'Retry',
    resolve: { kind: 'success', title: 'Payment complete', body: 'Your card was charged.' },
  },
  { kind: 'info', title: 'Kai joined your bench', body: 'They can comment and copy.' },
  { kind: 'success', title: 'brand-kit.zip uploaded', body: 'Saved to Launch week.' },
]

const last = ref('—')

function onDismiss(event: ToastStackDismiss) {
  last.value = \`Dismissed \${event.toast.title}\`
}
function onAction(event: ToastStackAction) {
  last.value = \`Action \${event.toast.action}\`
}
</script>

<template>
  <ToastStack
    :toasts="toasts"
    :peek="14"
    :gap="10"
    :corner="20"
    @dismiss="onDismiss"
    @action="onAction"
  />
  <p>Last event: {{ last }}</p>
</template>`,
  preview: { kind: 'toast-stack', accent: '#e09a12' },
  demo: () => import('../../demos/ToastStackDemo.vue'),
}
