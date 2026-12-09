<script setup lang="ts">
/* A few pictures are a deck, not a row. One picture stays a plain image;
 * two or more use the card deck's swipe pile, scaled down to a bubble. */
import { computed } from 'vue'
import { CardDeck } from '../cards'
import { ensureMessagesStyles } from './styles'
import type { MessageImage } from './types'

defineOptions({ name: 'MessageDeck' })
ensureMessagesStyles()

const props = defineProps({
  images: { type: Array as () => MessageImage[], default: () => [] },
})

const cards = computed(() => props.images.map((image, index) => ({
  id: `${index}:${image.url}`,
  src: image.url,
})))
</script>

<template>
  <div class="fv-msg-deck">
    <CardDeck mode="swipe" :cards="cards" :fan="46" :corner="16" />
  </div>
</template>
