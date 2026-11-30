import type { ComponentMeta } from '../types'

export const cardDeck: ComponentMeta = {
  slug: 'card-deck',
  name: 'Card Deck',
  packageName: 'card-deck',
  importPath: 'familiar-vue/cards',
  importNames: ['CardDeck'],
  description: 'Card swap, card stack, carousel and swipe deck as one component with a mode prop.',
  longDescription:
    'Four ways of moving through the same pictures. Swap sends the front card to the back of a stack in depth, Stack fans a pile open under the pointer, Carousel turns the pictures on a ring you can drag, and Swipe throws the top card off so it comes back round behind.',
  category: 'Interface',
  tags: ['cards', 'drag', 'swipe', 'carousel', 'stack'],
  status: 'beta',
  sourceUrl: 'https://github.com',
  runtime: 'DOM',
  featured: false,
  props: [
    { name: 'mode', type: "'swap' | 'stack' | 'carousel' | 'swipe'", defaultValue: "'swap'", description: 'Which of the four behaviours to show.' },
    { name: 'cards', type: 'CardItem[]', description: 'Pictures to show. Defaults to five scenes the deck paints itself.' },
    { name: 'auto', type: 'boolean', defaultValue: 'false', description: 'Swap: cycle the front card on its own.' },
    { name: 'every', type: 'number', defaultValue: '4', description: 'Swap: seconds between automatic cycles.' },
    { name: 'spread', type: 'number', defaultValue: '85', description: 'Stack: how wide the fan opens, 0 to 100.' },
    { name: 'bounce', type: 'number', defaultValue: '5', description: 'Stack: how springy the fan is, 0 to 100.' },
    { name: 'scatter', type: 'number', defaultValue: '0', description: 'Stack: how much the pile disagrees with itself, 0 to 100.' },
    { name: 'count', type: 'number', defaultValue: '5', description: 'Stack: cards in the pile, 3 to 6.' },
    { name: 'orbit', type: 'number', defaultValue: '138', description: 'Carousel: how far the ring reaches sideways, in px.' },
    { name: 'depth', type: 'number', defaultValue: '100', description: 'Carousel: how much smaller the back of the ring is, 0 to 150.' },
    { name: 'float', type: 'number', defaultValue: '15', description: 'Carousel: idle drift, 0 to 100.' },
    { name: 'sink', type: 'number', defaultValue: '50', description: 'Carousel: how deep a pointer press sinks a card, 0 to 100.' },
    { name: 'settle', type: 'number', defaultValue: '50', description: 'Carousel: how quickly a swipe settles, 0 to 100.' },
    { name: 'spin', type: 'number', defaultValue: '0', description: 'Carousel: seconds for one full turn. 0 is off.' },
    { name: 'fan', type: 'number', defaultValue: '50', description: 'Swipe: how far the deck fans behind the top card, 0 to 100.' },
    { name: 'corner', type: 'number', defaultValue: '16', description: 'Corner radius in px.' },
  ],
  usage: `<script setup lang="ts">
import { CardDeck } from 'familiar-vue/cards'
</script>

<template>
  <CardDeck mode="swipe" :fan="50" :corner="20" />
</template>`,
  preview: { kind: 'cards', accent: '#e7a2b0' },
  demo: () => import('../../demos/CardsDemo.vue'),
}
