import type { ComponentMeta } from '../types'

export const tooltip: ComponentMeta = {
  slug: 'tooltip',
  name: 'Tooltip',
  packageName: 'tooltip',
  importPath: 'familiar-vue/tooltip',
  importNames: ['Tooltip'],
  description: 'One host for the whole page: any element with a data-tip attribute shows that text on hover and on focus.',
  longDescription:
    'Mount the host once, near the root of the page. It listens on the document, finds the nearest element carrying a data-tip attribute, and shows that text after a short delay on hover or at once when the element receives keyboard focus. The bubble sits to the right of the target unless that would run off the viewport, in which case it flips to the left, and it stays centred vertically. It hides when the pointer leaves, on Escape, on a click, when the target scrolls off screen, and whenever the path prop changes — pass the current route so a navigation never leaves the bubble pointing at a page that has gone. Touch never opens it, and a target whose aria-expanded is true is skipped, so an open menu does not also show the tooltip of the button that opened it.',
  category: 'Interface',
  tags: ['tooltip', 'hint', 'hover', 'focus', 'data-tip'],
  status: 'beta',
  sourceUrl: 'https://github.com',
  runtime: 'DOM',
  featured: false,
  props: [
    { name: 'path', type: 'string', description: 'Hides the tooltip whenever this value changes. Pass the current route.' },
    { name: 'delay', type: 'number', defaultValue: '80', description: 'Delay before a hover shows the bubble, in ms. Focus shows it at once.' },
  ],
  usage: `<script setup lang="ts">
import { useRoute } from 'vue-router'
import { Tooltip } from 'familiar-vue/tooltip'

const route = useRoute()
</script>

<template>
  <Tooltip :path="route.fullPath" />
  <button type="button" data-tip="Rename">Rename</button>
</template>`,
  preview: { kind: 'tooltip', accent: '#2f6fd1' },
  demo: () => import('../../demos/TooltipDemo.vue'),
}
