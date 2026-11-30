<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { paintScene, type ResolvedCard } from './engine/scenes'

const props = defineProps<{ card: ResolvedCard }>()

const canvas = ref<HTMLCanvasElement | null>(null)

/** Painted at a fixed size and scaled with CSS, the way the swipe deck
 *  drew its 250×300 pictures. */
const W = 250
const H = 300

function draw() {
  const el = canvas.value
  if (!el || props.card.src) return
  const ctx = el.getContext('2d')
  if (ctx) paintScene(ctx, props.card, W, H)
}

onMounted(draw)
watch(() => [props.card.id, props.card.src, props.card.scene, props.card.snow], draw)
</script>

<template>
  <img v-if="card.src" class="cd-face" :src="card.src" alt="" draggable="false" />
  <canvas v-else ref="canvas" class="cd-face" :width="W" :height="H" aria-hidden="true" />
</template>
