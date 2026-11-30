import type { ComponentMeta } from '../types'

export const liquidMetal: ComponentMeta = {
  slug: 'liquid-metal',
  name: 'Liquid Metal',
  packageName: 'metal-fx',
  importPath: 'familiar-vue/metal',
  importNames: ['MetalFx', 'MetalText', 'MetalBadge'],
  description: 'A WebGL metal shader wrapped around real buttons, text and badges.',
  longDescription:
    'Liquid-metal rings, metal-filled type and badges share one offscreen WebGL canvas. The wrapped DOM stays crisp, keyboard-focusable and clickable. Includes glow, rim, cursor-light and proximity-reflection tuning.',
  category: 'Interface',
  tags: ['webgl', 'shader', 'button', 'badge', 'text'],
  status: 'stable',
  license: 'MIT · shader dependency Apache-2.0',
  sourceUrl: 'https://github.com/tree/main/packages/metal-fx',
  runtime: 'WebGL',
  featured: true,
  props: [
    { name: 'variant', type: 'button | circle', description: 'MetalFx frame geometry.' },
    { name: 'preset', type: 'chromatic | silver | gold', defaultValue: 'chromatic', description: 'Shader colour treatment.' },
    { name: 'theme', type: 'dark | light', description: 'Surface and glow treatment.' },
    { name: 'strength', type: 'number', defaultValue: '1', description: 'Metal effect intensity.' },
    { name: 'paused', type: 'boolean', defaultValue: 'false', description: 'Freeze the shader loop.' },
  ],
  usage: `<script setup lang="ts">
import { MetalFx } from 'familiar-vue/metal'
</script>

<template>
  <MetalFx variant="button" preset="chromatic">
    <button type="button">Get started</button>
  </MetalFx>
</template>`,
  preview: { kind: 'metal', accent: '#c8c8d1' },
  demo: () => import('../../demos/MetalDemo.vue'),
}
