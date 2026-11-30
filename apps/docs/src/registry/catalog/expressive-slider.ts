import type { ComponentMeta } from '../types'

export const expressiveSlider: ComponentMeta = {
  slug: 'expressive-slider',
  name: 'Expressive Slider',
  packageName: 'expressive-slider',
  importPath: 'familiar-vue/sliders',
  importNames: ['ExpressiveSlider'],
  description: 'Elastic, Slosh, Wake and Liquid as one draggable range control.',
  longDescription:
    'Four behaviours share one value, one pointer gesture and one accessible slider. Elastic stretches the whole pill past its end, Slosh lets the fill lag and lean, Wake springs bars up behind a fast drag, and Liquid trails the thumb with a gooey silhouette and droplet tail.',
  category: 'Interface',
  tags: ['slider', 'drag', 'spring', 'liquid', 'gooey', 'range'],
  status: 'stable',
  sourceUrl: 'https://github.com',
  runtime: 'DOM',
  featured: true,
  props: [
    { name: 'mode', type: "'elastic' | 'slosh' | 'wake' | 'liquid'", defaultValue: "'elastic'", description: 'Which physical reading of the value to show.' },
    { name: 'modelValue', type: 'number', description: 'Controlled value, 0..100; use with v-model.' },
    { name: 'defaultValue', type: 'number', defaultValue: '62', description: 'Initial value when uncontrolled.' },
    { name: 'label', type: 'string', defaultValue: "'Value'", description: 'Accessible name and optional visible label.' },
    { name: 'width', type: 'number', defaultValue: '320', description: 'Track width in px.' },
    { name: 'palette', type: 'SliderPalette', description: 'Ink, slab, well and accent colors.' },
    { name: 'stretch', type: 'number', defaultValue: '50', description: 'Elastic: how far past an end the rubber stretches, 0..100.' },
    { name: 'bounce', type: 'number', defaultValue: '50', description: 'Elastic: snap-back liveliness, 0..100.' },
    { name: 'viscosity', type: 'number', defaultValue: '15', description: 'Slosh: fill softness, 0..100.' },
    { name: 'momentum', type: 'number', defaultValue: '55', description: 'Slosh: coast after release, 0..100.' },
    { name: 'tilt', type: 'number', defaultValue: '45', description: 'Slosh: leading-edge lean, 0..100.' },
    { name: 'bars', type: 'number', defaultValue: '36', description: 'Wake: number of bars, 12..64.' },
    { name: 'wake', type: 'number', defaultValue: '60', description: 'Wake: wake height, 0..100.' },
    { name: 'liquid', type: 'SliderLiquidTuning', description: 'Liquid: goo blur, contrast, fill, shadow and the thumb\'s own spring, stretch and droplet tuning.' },
  ],
  usage: `<script setup lang="ts">
import { ref } from 'vue'
import { ExpressiveSlider } from 'familiar-vue/sliders'
import type { SliderMode } from 'familiar-vue/sliders'

const mode = ref<SliderMode>('liquid')
const value = ref(62)
</script>

<template>
  <ExpressiveSlider v-model="value" :mode="mode" label="Opacity" />
</template>`,
  preview: { kind: 'sliders', accent: '#7fd7c4' },
  demo: () => import('../../demos/SliderDemo.vue'),
}
