import type { ComponentMeta } from '../types'

export const liquidGooey: ComponentMeta = {
  slug: 'liquid-gooey',
  name: 'Liquid Gooey',
  packageName: 'liquid-gooey',
  importPath: 'familiar-vue/gooey',
  importNames: ['Liquid', 'LiquidItem'],
  description: 'Morph, bend and melt effects that keep the live DOM crisp and interactive.',
  longDescription:
    'A gooey silhouette runs behind real DOM content. Morph merges touching pieces, Bend bows a card with velocity and Melt paints two cards through a dedicated SVG layer. The dragged-thumb move effect now lives in Expressive Slider.',
  category: 'Effect',
  tags: ['svg', 'filter', 'drag', 'morph', 'interaction'],
  status: 'stable',
  sourceUrl: 'https://github.com',
  runtime: 'SVG',
  featured: true,
  props: [
    { name: 'blur', type: 'number', defaultValue: '6', description: 'Goo filter blur in pixels.' },
    { name: 'contrast', type: 'number', defaultValue: '18', description: 'Silhouette contrast.' },
    { name: 'fill', type: 'string', description: 'CSS colour of the merged liquid surface.' },
    { name: 'waviness', type: 'number', defaultValue: '0', description: 'Edge wobble in pixels.' },
    { name: 'shadow', type: 'string', description: 'CSS box-shadow applied to the silhouette.' },
  ],
  usage: `<script setup lang="ts">
import { Liquid, LiquidItem } from 'familiar-vue/gooey'
</script>

<template>
  <Liquid :blur="6" :contrast="18" fill="#202020">
    <LiquidItem effect="morph">Content</LiquidItem>
  </Liquid>
</template>`,
  preview: { kind: 'gooey', accent: '#9cc7ff' },
  demo: () => import("../../demos/GooeyDemo.vue"),
};
