import type { ComponentMeta } from '../types'

export const layout: ComponentMeta = {
  slug: 'layout',
  name: 'Layout primitives',
  packageName: 'layout',
  importPath: 'familiar-vue/layout',
  importNames: ['MasonryGrid', 'SkeletonGrid', 'PillGroup', 'ChatMessage', 'SafeImage', 'DialogFooter'],
  description: 'The pieces a page is built from: a waterfall that does not shuffle, its loading twin, centred tag pills, a chat row that knows whose turn it is, an image that fails gracefully and a dialog footer that keeps the corner.',
  longDescription:
    'MasonryGrid places cards in JavaScript and draws the same columns in CSS, so the column count and the gap have one source of truth. Cards are assigned to the shortest column rather than reflowed, so loading more never moves the cards already on screen; the breakpoints only ever narrow the layout. SkeletonGrid shares that strategy, so the loading state looks like the finished wall and does not jump when the real cards arrive. PillGroup keeps alignment on the group, so one or two tags stay centred. ChatMessage puts the reader\'s own turn on the right and the assistant on the left, and leaves the content to the host. SafeImage falls back to a drawn placeholder instead of a broken image. DialogFooter rounds its own bottom corners, so a tinted footer never squares off a rounded modal.',
  category: 'Interface',
  tags: ['masonry', 'waterfall', 'grid', 'skeleton', 'loading', 'pill', 'tag', 'chat', 'message', 'image', 'fallback', 'dialog', 'footer'],
  status: 'beta',
  sourceUrl: 'https://github.com',
  runtime: 'DOM',
  featured: false,
  props: [
    { name: 'MasonryGrid.items', type: 'MasonryItem[]', description: 'The cards to place. Each carries an id and the aspect ratio the card reserves.' },
    { name: 'MasonryGrid.columns', type: 'number', defaultValue: '3', description: 'Column count at the widest breakpoint.' },
    { name: 'MasonryGrid.gap', type: 'number', defaultValue: '16', description: 'Gap between columns and between cards, in pixels.' },
    { name: 'MasonryGrid.ratio', type: 'string', defaultValue: "'4 / 5'", description: 'Fallback aspect ratio for a card that does not name its own.' },
    { name: 'MasonryGrid.layout', type: "'balanced' | 'order'", defaultValue: "'balanced'", description: 'Balanced fills the shortest column, which keeps appended cards from moving the ones on screen. Order fills strictly in turn.' },
    { name: 'MasonryGrid.breakpoints', type: 'MasonryBreakpoint[]', defaultValue: '[]', description: 'Responsive overrides, applied from the widest rule to the narrowest.' },
    { name: 'MasonryGrid.#card', type: 'MasonryItem', description: 'Slot that renders each card. The grid only needs its identity and the box it reserves.' },
    { name: 'SkeletonGrid.count', type: 'number', defaultValue: '9', description: 'How many placeholders to draw.' },
    { name: 'SkeletonGrid.label', type: 'string', defaultValue: "'Loading content'", description: 'Accessible name of the loading region.' },
    { name: 'PillGroup.align', type: "'start' | 'center' | 'end'", defaultValue: "'start'", description: 'How the pills are laid out. Alignment lives on the group, so one pill stays centred too.' },
    { name: 'ChatMessage.role', type: "'user' | 'assistant' | 'system'", defaultValue: "'assistant'", description: 'Whose turn this is. A user turn is drawn on the right.' },
    { name: 'ChatMessage.alignUserEnd', type: 'boolean', defaultValue: 'true', description: 'Keep the reader\'s own turn on the right.' },
    { name: 'ChatMessage.name', type: 'string', defaultValue: "''", description: 'Name shown above the message.' },
    { name: 'ChatMessage.detail', type: 'string', defaultValue: "''", description: 'Small note beside the name.' },
    { name: 'ChatMessage.#avatar', type: 'void', description: 'Slot for the avatar. The default is the first letter of the name.' },
    { name: 'SafeImage.src', type: 'string | null', description: 'The image URL.' },
    { name: 'SafeImage.fallback', type: "'image' | 'video' | 'music' | 'none'", defaultValue: "'image'", description: 'What to draw when the image cannot load.' },
    { name: 'SafeImage.fit', type: "'cover' | 'contain'", defaultValue: "'cover'", description: 'How the image fills its box.' },
    { name: 'SafeImage.loading', type: "'lazy' | 'eager'", defaultValue: "'lazy'", description: 'How the browser loads the image.' },
    { name: 'DialogFooter.align', type: "'start' | 'center' | 'end'", defaultValue: "'end'", description: 'How the actions are laid out.' },
    { name: 'DialogFooter.className', type: 'string', defaultValue: "''", description: 'Extra class names on the footer, for the host\'s own look.' },
  ],
  usage: `<script setup lang="ts">
import { ChatMessage, DialogFooter, MasonryGrid, PillGroup, SafeImage, SkeletonGrid } from 'familiar-vue/layout'

const items = [
  { id: 'one', ratio: '4 / 5' },
  { id: 'two', ratio: '1 / 1' },
  { id: 'three', ratio: '3 / 4' },
]
</script>

<template>
  <SkeletonGrid v-if="loading" :columns="3" :count="9" />
  <MasonryGrid v-else :items="items" :columns="3">
    <template #card="{ item }">
      <SafeImage :src="item.src" />
    </template>
  </MasonryGrid>

  <PillGroup align="center">
    <span>#poster</span>
    <span>#ink</span>
  </PillGroup>

  <ChatMessage role="user" name="You">
    <p>Write me a song.</p>
  </ChatMessage>

  <DialogFooter>
    <button type="button">Cancel</button>
    <button type="submit">Save</button>
  </DialogFooter>
</template>`,
  preview: { kind: 'layout', accent: '#4f7fd4' },
  demo: () => import('../../demos/LayoutDemo.vue'),
}
