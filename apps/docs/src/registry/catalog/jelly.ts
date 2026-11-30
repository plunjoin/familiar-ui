import type { ComponentMeta } from '../types'

export const jellySurface: ComponentMeta = {
  slug: 'jelly-surface',
  name: 'Jelly Surface',
  packageName: 'jelly',
  importPath: 'familiar-vue/jelly',
  importNames: ['JellySurface'],
  description:
    'A parametric 3D acrylic-jelly material: a clear bevelled, transmissive slab under a PMREM studio softbox, or a frosted analytic SDF finish with a soft-diffused pigment body — every instance on one shared WebGL renderer.',
  longDescription:
    'A reusable material, not a fixed widget. One shared WebGL renderer draws each surface through a scissored viewport. In the default clear finish, a constant-width, normal-offset bevel around a medial-axis spine gives capsule ends and straight edges the same bevel width; a PMREM studio environment and MeshPhysicalMaterial transmission (IOR, thickness, attenuation, clearcoat) refract an aspect-correct backing plate and an overlaid rim highlight. The frosted finish swaps that for an analytic SDF material: a rounded-box SDF with an exact 3D cushion normal, Snell refraction with chromatic dispersion, a saturated pigment core, bevel depth/caustic bands and soft studio rim tubes, filmic-compressed exactly as in its reference. The default slot and the built-in label/icon stay real DOM on a native button, so focus, keyboard and click keep working. Width, height and a 0.06–1 radius cover micro-rounded squares, squircles, capsules and perfect circles; gradient and crystal bodies, refraction, roughness and finish are props. A spring tilts the slab toward the pointer and squashes it under a press. The component mirrors its padded viewport into a local canvas, so the material respects its own stacking and clipping context instead of requiring a global full-screen canvas.',
  category: 'Interface',
  tags: ['material', 'acrylic', 'jelly', 'glass', 'frosted', 'matte', 'button', 'webgl', '3d', 'transmission'],
  status: 'beta',
  license: 'MIT',
  sourceUrl: 'https://github.com',
  featured: false,
  runtime: 'WebGL',
  props: [
    {
      name: 'width',
      type: 'number | string',
      defaultValue: '108',
      description: 'Surface width; a number is px, a string any CSS length.',
    },
    {
      name: 'height',
      type: 'number | string',
      defaultValue: '108',
      description: 'Surface height; a number is px, a string any CSS length.',
    },
    {
      name: 'radius',
      type: 'number',
      defaultValue: '0.45',
      description:
        'Corner radius as half the shorter side, 0.06–1. 0.46 is a squircle, 1 a capsule — a perfect circle at 1:1.',
    },
    {
      name: 'color',
      type: 'string',
      defaultValue: "'#ff6700'",
      description: 'Body colour, any CSS colour.',
    },
    {
      name: 'gradient',
      type: 'string',
      defaultValue: "''",
      description:
        'Comma-separated colour stops for a gradient body, bottom-left → top-right; wins over color.',
    },
    {
      name: 'crystal',
      type: 'boolean',
      defaultValue: 'false',
      description: 'Ice-clear white acrylic instead of a coloured body.',
    },
    {
      name: 'textColor',
      type: 'string',
      defaultValue: 'auto',
      description:
        'Ink for the icon, label and slot content; auto picks near-black on crystal and white elsewhere.',
    },
    {
      name: 'icon',
      type: 'JellyIcon | none',
      defaultValue: "'none'",
      description:
        'Built-in vector icon: mi, nike, music, wechat, ins, fb, play, heart, bolt, sparkles or bell.',
    },
    {
      name: 'label',
      type: 'string',
      defaultValue: "''",
      description: 'Overlay label. Use the default slot for custom content instead.',
    },
    {
      name: 'ior',
      type: 'number',
      defaultValue: '1.52',
      description: 'Index of refraction, 1.1–2.2.',
    },
    {
      name: 'thickness',
      type: 'number',
      defaultValue: '1.45',
      description: 'Refraction thickness in local units, 0.3–2.6; deeper bodies bend more.',
    },
    {
      name: 'roughness',
      type: 'number',
      defaultValue: '0.03',
      description:
        'Surface roughness, 0–1, for the clear finish. Low values keep the studio reflection crisp.',
    },
    {
      name: 'finish',
      type: "'clear' | 'frosted'",
      defaultValue: "'clear'",
      description:
        "clear is the physical transmissive slab; frosted is the analytic SDF finish with a soft-diffused pigment body, bevel caustic and studio rim tubes.",
    },
    {
      name: 'interactive',
      type: 'boolean',
      defaultValue: 'true',
      description: 'Tilt toward the pointer, lift on hover and squash with a spring rebound.',
    },
    {
      name: 'disabled',
      type: 'boolean',
      defaultValue: 'false',
      description: 'Dim the material and stop the pointer response.',
    },
    {
      name: 'sound',
      type: 'boolean',
      defaultValue: 'true',
      description:
        'Play the reference Web Audio press/release click (220→115 Hz down, 240→520 Hz up).',
    },
    {
      name: 'ariaLabel',
      type: 'string',
      defaultValue: 'label',
      description: 'Accessible name for the internal button when the surface shows only an icon.',
    },
  ],
  usage: `<script setup lang="ts">
import { JellySurface } from 'familiar-vue/jelly'
</script>

<template>
  <JellySurface
    :width="210"
    :height="68"
    :radius="1"
    color="#e1306c"
    gradient="#6214e8,#a818d9,#e1306c,#fd7e14,#ffc800"
    icon="sparkles"
    label="Generate with AI"
    @press="playClick"
  />

  <JellySurface
    :width="96"
    :height="96"
    :radius="1"
    crystal
    text-color="#0f172a"
    icon="nike"
    aria-label="Nike"
  />

  <!-- Frosted analytic finish: soft pigment body, caustic bevel, rim tubes. -->
  <JellySurface
    :width="104"
    :height="104"
    :radius="0.46"
    color="#18c84b"
    icon="wechat"
    finish="frosted"
    aria-label="Frosted WeChat"
  />

  <!-- Custom overlay content stays real DOM; no nested button inside. -->
  <JellySurface
    :width="360"
    :height="102"
    :radius="0.38"
    color="#0f172a"
    gradient="#1e1b4b,#312e81,#4338ca,#0ea5e9"
  >
    <span style="display: flex; align-items: center; gap: 12px; width: 100%">
      <strong>AirPods Pro connected</strong>
      <small>98% battery</small>
    </span>
  </JellySurface>
</template>`,
  preview: { kind: 'jelly', accent: '#ff6a3d' },
  demo: () => import('../../demos/JellyDemo.vue'),
}
