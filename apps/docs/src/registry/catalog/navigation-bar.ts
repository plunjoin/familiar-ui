import type { ComponentMeta } from '../types'

export const navigationBar: ComponentMeta = {
  slug: 'navigation-bar',
  name: 'Navigation Bar',
  packageName: 'navigation-bar',
  importPath: 'familiar-vue/navigation',
  importNames: ['NavigationBar'],
  description: 'Icon bar, Jelly tabs, expanding Tab bar and Magnifying dock as one adaptive navigation component.',
  longDescription:
    'Four navigation behaviours share one item list, one selection and one accessible tablist. Stretch dilates its pill between slots, Jelly settles four spring-driven pill faces, Expand measures a tile under the opening label, and Dock magnifies glyphs by their distance from the pointer.',
  category: 'Interface',
  tags: ['navigation', 'tabs', 'dock', 'spring', 'pointer'],
  status: 'beta',
  sourceUrl: 'https://github.com',
  runtime: 'DOM',
  featured: false,
  props: [
    { name: 'mode', type: "'stretch' | 'jelly' | 'expand' | 'dock'", defaultValue: "'stretch'", description: 'Which of the four navigation behaviours to show.' },
    { name: 'items', type: 'NavigationItem[]', description: 'Tabs to show. Each mode has its own tuned default set.' },
    { name: 'modelValue', type: 'string', description: 'Controlled selected item id; use with v-model.' },
    { name: 'initial', type: 'number', defaultValue: '0', description: 'Initially selected index for uncontrolled use.' },
    { name: 'label', type: 'string', description: 'Optional heading. Jelly defaults to Playback speed.' },
    { name: 'dilate', type: 'number', defaultValue: '100', description: 'Stretch: how far the pill spans the old and new slots, 0–100.' },
    { name: 'bounce', type: 'number', defaultValue: '50', description: 'Stretch / Expand: spring overshoot, 0–100.' },
    { name: 'speed', type: 'number', defaultValue: '50', description: 'Stretch: animation rate, 0–100.' },
    { name: 'corner', type: 'number', defaultValue: '20', description: 'Stretch / Expand: corner radius in px.' },
    { name: 'axis', type: "'row' | 'column'", defaultValue: "'row'", description: 'Stretch: horizontal or vertical layout.' },
    { name: 'wobble', type: 'number', defaultValue: '67', description: 'Jelly: how much the chosen pill jiggles, 0–100.' },
    { name: 'magnify', type: 'number', defaultValue: '1.32', description: 'Dock: maximum glyph scale under the pointer.' },
    { name: 'spread', type: 'number', defaultValue: '2', description: 'Dock: number of neighbours affected on each side.' },
    { name: 'lift', type: 'number', defaultValue: '8', description: 'Dock: how far the nearest glyph rises, in px.' },
    { name: 'tooltips', type: 'boolean', defaultValue: 'true', description: 'Dock: show the travelling name pill.' },
    { name: 'surface', type: "'auto' | 'glass' | 'flat'", defaultValue: "'auto'", description: 'Material of the navigation pane.' },
  ],
  usage: `<script setup lang="ts">
import { ref } from 'vue'
import { NavigationBar } from 'familiar-vue/navigation'

const section = ref('home')
</script>

<template>
  <NavigationBar
    v-model="section"
    mode="dock"
    :magnify="1.35"
    :spread="2"
    :lift="10"
  />
</template>`,
  preview: { kind: 'navigation', accent: '#b8e986' },
  demo: () => import('../../demos/NavigationDemo.vue'),
}
