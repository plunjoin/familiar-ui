import type { ComponentMeta } from '../types'

export const thinkingOrbs: ComponentMeta = {
  slug: 'thinking-orbs',
  name: 'Thinking Orbs',
  packageName: 'thinking-orbs',
  importPath: 'familiar-vue/orbs',
  importNames: ['ThinkingOrb'],
  description: 'Nine dotted canvas states for agent interfaces, all driven by one shared clock.',
  longDescription:
    'A canvas orb for working, searching, solving, listening, connecting, weaving, composing, breathing and shaping states. Instances pause offscreen, follow the page theme and draw a still pose under reduced motion.',
  category: 'Status',
  tags: ['agent', 'state', 'canvas', 'loading'],
  status: 'stable',
  sourceUrl: 'https://github.com',
  runtime: 'Canvas',
  featured: true,
  props: [
    { name: 'state', type: 'OrbState', defaultValue: 'working', description: 'One of the nine animated states.' },
    { name: 'size', type: '20 | 32 | 64', defaultValue: '64', description: 'Hand-tuned or interpolated dot geometry.' },
    { name: 'speed', type: 'number', defaultValue: '1', description: 'Animation speed multiplier.' },
    { name: 'dots', type: 'number', defaultValue: '1', description: 'Dot density multiplier.' },
    { name: 'paused', type: 'boolean', defaultValue: 'false', description: 'Freeze every orb on its current frame.' },
  ],
  usage: `<script setup lang="ts">
import { ThinkingOrb } from 'familiar-vue/orbs'
</script>

<template>
  <ThinkingOrb state="working" :size="64" />
</template>`,
  preview: { kind: 'orbs', accent: '#b8e986' },
  demo: () => import("../../demos/OrbsDemo.vue"),
}
