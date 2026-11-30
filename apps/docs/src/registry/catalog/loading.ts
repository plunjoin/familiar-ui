import type { ComponentMeta } from '../types'

export const loading: ComponentMeta = {
  slug: 'loading',
  name: 'Loading',
  packageName: 'loading',
  importPath: 'familiar-vue/loading',
  importNames: ['Loading', 'BreathingRing', 'CloudLoading'],
  description: 'A spinner for inline loading, a breathing light band that circles a button or input, and a full-screen overlay where procedural clouds gather over the page and evaporate when the work ends.',
  longDescription:
    'The plain Loading is an SVG ring — indeterminate or driven by a 0–100 progress, in three sizes, with a label. BreathingRing wraps any button or input and runs a light band around its edge: a bright arc with a long tail laps the border while the whole band brightens and dims on a regular breath. It picks up the child\'s border radius automatically, so it hugs a pill button or a rounded input without measuring anything yourself; set the colour, lap speed, breathing duration and band thickness, or bind active to switch it on only while the work runs. CloudLoading is the theatrical one: while v-model is true, procedural clouds stream in from every edge of the screen until it is completely fogged, the label and spinner surface, and when the work ends the fog evaporates off the page — blown upward and outward like weather passing — before the overlay leaves the DOM. The fog tints itself to the page background so it melts into any theme, drifting the whole time so the pause never looks frozen. Without WebGL a CSS fog takes over; reduced motion snaps straight to covered and clear.',
  category: 'Status',
  tags: ['loading', 'spinner', 'progress', 'breath', 'pulse', 'glow', 'ring', 'border', 'button', 'input', 'clouds', 'fog', 'overlay', 'webgl', 'noise'],
  status: 'beta',
  sourceUrl: 'https://github.com',
  runtime: 'WebGL',
  featured: false,
  props: [
    { name: 'modelValue', type: 'boolean', defaultValue: 'true', description: 'v-model — true while the work runs; the clouds gather when it turns true and dissipate when it turns false.' },
    { name: 'label', type: 'string', defaultValue: "'Loading'", description: 'Text shown once the screen is covered; the percentage is appended when progress is set.' },
    { name: 'progress', type: 'number | null', defaultValue: 'null', description: 'Completion 0–100; shows a thin meter and the percentage. Omit for an indeterminate load.' },
    { name: 'size', type: "'sm' | 'md' | 'lg'", defaultValue: "'md'", description: 'Loading spinner size.' },
    { name: 'active', type: 'boolean', defaultValue: 'true', description: 'BreathingRing only — light the band while true; bind it to your busy flag.' },
    { name: 'duration', type: 'number', defaultValue: '2.6', description: 'BreathingRing only — seconds for one breath (brightness cycle).' },
    { name: 'thickness', type: 'number', defaultValue: '2', description: 'BreathingRing only — band thickness in pixels.' },
    { name: 'radius', type: 'string | number', defaultValue: 'child radius', description: 'BreathingRing only — corner radius as a px number or CSS length; defaults to the wrapped child\'s own border-radius.' },
    { name: 'glow', type: 'number', defaultValue: '6', description: 'BreathingRing only — outer glow blur in pixels.' },
    { name: 'showSpinner', type: 'boolean', defaultValue: 'true', description: 'Draw the spinner above the fog.' },
    { name: 'fullscreen', type: 'boolean', defaultValue: 'true', description: 'Cover the whole viewport, or the nearest positioned ancestor when false.' },
    { name: 'zIndex', type: 'number', defaultValue: '2000', description: 'Stack height of the overlay.' },
    { name: 'lockScroll', type: 'boolean', defaultValue: 'true', description: 'Freeze page scrolling while the clouds are up.' },
    { name: 'gatherDuration', type: 'number', defaultValue: '1600', description: 'Clouds stream in over this many milliseconds.' },
    { name: 'dissipateDuration', type: 'number', defaultValue: '1400', description: 'The fog evaporates over this many milliseconds.' },
    { name: 'speed', type: 'number', defaultValue: '2.6 / 0.5', description: 'BreathingRing: seconds for one lap around the child. CloudLoading: cloud drift speed (0 to 5).' },
    { name: 'density', type: 'number', defaultValue: '2.2', description: 'How sharply cloud shapes condense (0 to 16).' },
    { name: 'scale', type: 'number', defaultValue: '1', description: 'Cloud pattern scale; lower values make bigger clouds (0.3 to 3).' },
    { name: 'opacity', type: 'number', defaultValue: '0.96', description: 'Peak fog opacity once covered (0 to 1).' },
    { name: 'quality', type: 'number', defaultValue: '0.66', description: 'Render resolution fraction (0.2 to 1).' },
    { name: 'color', type: 'string', defaultValue: "'#8ab4ff' / 'auto'", description: 'BreathingRing band colour as any CSS color, or the CloudLoading tint (auto resolves the page background so the fog melts into it).' },
    { name: 'respectReducedMotion', type: 'boolean', defaultValue: 'true', description: 'Skip the animations when prefers-reduced-motion: reduce is set.' },
  ],
  usage: `<script setup lang="ts">
import { ref } from 'vue'
import { BreathingRing, CloudLoading } from 'familiar-vue/loading'

const saving = ref(false)
const searching = ref(false)
const query = ref('')
const busy = ref(false)

async function save() {
  saving.value = true
  await persist()
  saving.value = false
}
</script>

<template>
  <BreathingRing :active="saving" color="#8ab4ff" radius="999px">
    <button type="button" :disabled="saving" @click="save">
      {{ saving ? 'Saving…' : 'Save changes' }}
    </button>
  </BreathingRing>

  <BreathingRing :active="searching" color="#8ee6c0" :speed="3" :duration="2.4">
    <input v-model="query" type="search" placeholder="Search projects" />
  </BreathingRing>

  <CloudLoading v-model="busy" label="Loading workspace" />
</template>`,
  preview: { kind: 'loading', accent: '#9ec5ff' },
  demo: () => import('../../demos/LoadingDemo.vue'),
}
