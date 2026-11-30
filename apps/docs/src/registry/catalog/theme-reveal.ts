import type { ComponentMeta } from '../types'

export const themeReveal: ComponentMeta = {
  slug: 'theme-reveal',
  name: 'Theme Reveal',
  packageName: 'theme-reveal',
  importPath: 'familiar-vue/theme-reveal',
  importNames: ['ThemeReveal'],
  description: 'A themed surface that swaps palettes inside a circle growing out of the point you clicked.',
  longDescription:
    'The incoming theme is uncovered by a circle that starts at the pointer, the centre or any corner, clipped to the surface\'s own snapshot so nothing outside it repaints. Duration, easing and direction are yours: grow the new theme in, or pull the old one out into the point. Emits change with the theme and the one it replaced. Browsers without View Transitions, and readers who ask for reduced motion, swap palettes in a single frame.',
  category: 'Interface',
  tags: ['theme', 'dark mode', 'reveal', 'view transition', 'clip-path', 'easing'],
  status: 'stable',
  sourceUrl: 'https://github.com',
  runtime: 'DOM',
  featured: false,
  props: [
    { name: 'theme', type: 'string', defaultValue: "'dark'", description: 'Controlled theme; use with v-model:theme.' },
    { name: 'themes', type: 'string[]', defaultValue: "['dark', 'light']", description: 'Themes toggle() cycles through.' },
    { name: 'defaultTheme', type: 'string', defaultValue: "'dark'", description: 'Theme on the surface when no v-model value is bound.' },
    { name: 'attribute', type: 'string', defaultValue: "'data-theme'", description: 'Attribute written on the surface with the current theme; pass an empty string to write none.' },
    { name: 'duration', type: 'number', defaultValue: '480', description: 'Reveal duration in milliseconds.' },
    { name: 'easing', type: 'string', defaultValue: "'cubic-bezier(0.22, 1, 0.36, 1)'", description: 'Any CSS easing for the circle.' },
    { name: 'origin', type: "'pointer' | 'center' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'", defaultValue: "'pointer'", description: 'Where the circle starts. Keyboard activations use the activated element\'s centre.' },
    { name: 'direction', type: "'expand' | 'collapse'", defaultValue: "'expand'", description: 'Grow the incoming theme out of the origin, or pull the outgoing theme into it.' },
    { name: 'disabled', type: 'boolean', defaultValue: 'false', description: 'Ignore toggle() and setTheme() calls.' },
    { name: 'respectReducedMotion', type: 'boolean', defaultValue: 'true', description: 'Swap in one frame when prefers-reduced-motion: reduce is set.' },
  ],
  usage: `<script setup lang="ts">
import { ref } from 'vue'
import { ThemeReveal } from 'familiar-vue/theme-reveal'

const theme = ref('dark')
</script>

<template>
  <ThemeReveal v-model:theme="theme" :duration="480" origin="pointer">
    <template #default="{ theme, toggle }">
      <section class="app" @click="toggle($event)">
        <button type="button" @click.stop="toggle($event)">
          {{ theme === 'dark' ? 'Light mode' : 'Dark mode' }}
        </button>
      </section>
    </template>
  </ThemeReveal>
</template>`,
  preview: { kind: 'theme', accent: '#b8e986' },
  demo: () => import('../../demos/ThemeRevealDemo.vue'),
}
