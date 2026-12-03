import type { ComponentMeta } from '../types'

export const progressRing: ComponentMeta = {
  slug: 'progress-ring',
  name: 'ProgressRing',
  packageName: 'progress-ring',
  importPath: 'familiar-vue/progress-ring',
  importNames: ['ProgressRing'],
  description: 'A compact SVG progress ring that inherits the caller’s colour.',
  longDescription:
    'ProgressRing draws a track and a value arc in a 100×100 viewBox. The caller sizes and colours it with CSS — the arc uses currentColor — and can choose the radius and stroke width. Values outside 0–100 are clamped. Give it a label when the number matters to assistive technology; without one it is a decorative graphic.',
  category: 'Status',
  tags: ['progress', 'ring', 'meter', 'svg', 'spinner'],
  status: 'beta',
  sourceUrl: 'https://github.com',
  runtime: 'SVG',
  featured: false,
  props: [
    { name: 'progress', type: 'number', description: 'Completion from 0 to 100; values outside the range are clamped.' },
    { name: 'className', type: 'string', defaultValue: "''", description: 'Extra class names on the svg element.' },
    { name: 'radius', type: 'number', defaultValue: '46', description: 'Radius in the 100×100 viewBox.' },
    { name: 'thickness', type: 'number', defaultValue: '4', description: 'Stroke width in the 100×100 viewBox.' },
    { name: 'label', type: 'string', description: 'Accessible label; omit for a decorative meter.' },
  ],
  usage: `<script setup lang="ts">
import { ProgressRing } from 'familiar-vue/progress-ring'
</script>

<template>
  <ProgressRing :progress="62" label="Upload progress" />
</template>`,
  preview: { kind: 'loading', accent: '#9ec5ff' },
  demo: () => import('../../demos/ProgressRingDemo.vue'),
}
