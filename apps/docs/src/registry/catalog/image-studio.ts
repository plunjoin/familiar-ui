import type { ComponentMeta } from '../types'

export const imageStudio: ComponentMeta = {
  slug: 'image-studio',
  name: 'Image Studio',
  packageName: 'image-studio',
  importPath: 'familiar-vue/image',
  importNames: ['ImageStudio'],
  internal: true,
  license: 'Bencho blocks · Pro material, internal preview',
  description: 'Five image forms in one component: shimmer, generate, compare, melt and the WebGL generation shader — one palette, one corner, a variant switch.',
  longDescription:
    'Five image blocks share one root and one palette. Shimmer is a 220px tile in a 300px stage, with a quiet blue-lilac-peach prism crossing its face, a hairline rim catching the band as it passes and two blooms drifting underneath. Generate is a card with a pill in the middle: press it and the picture arrives the way a generated image does — a few glassy masses first, the blur letting go on a slow curve while a liquid ripple stills, the halftone grain last, and an uneven count in the corner. Compare puts one picture in two states inside a frame and gives you a line to drag: the knob stays exactly under the finger while the ends follow on an under-damped spring, so a hard swing bows the line and the cut beneath it, then wobbles straight; flick it and it glides to the edge you threw it at. Melt sets two pictures side by side and lets their surfaces run molten where they touch: drag the pair apart and the goo releases, push them together and the seam marbles into streaks. Generation is the WebGL form, the three.js shader that generates a pixel mosaic, dissolves an image out of the cells, holds it and fades back, reachable through the same component with its full prop, event and handle surface. Pick a form with `variant`; the sizes, the corner, the theme and the palette are shared.',
  category: 'Image',
  tags: ['image', 'shimmer', 'loading', 'generate', 'compare', 'before-after', 'melt', 'gooey', 'webgl', 'shader', 'drag'],
  status: 'beta',
  sourceUrl: 'https://github.com',
  runtime: 'DOM',
  featured: false,
  props: [
    { name: 'variant', type: "'shimmer' | 'generate' | 'compare' | 'melt' | 'generation'", defaultValue: "'shimmer'", description: 'Which of the five image forms to render.' },
    { name: 'corner', type: 'number', defaultValue: '20', description: 'Corner radius in px, 0..40; applies to the tile, the card, the melt pair or the frame.' },
    { name: 'width / height', type: 'number | string', description: 'Size in px or any CSS length. Defaults: shimmer 300×300, generate 270×330, compare 270×360, melt 320×240, generation 336×240.' },
    { name: 'theme', type: "'auto' | 'light' | 'dark'", defaultValue: "'auto'", description: 'Follow the page theme, or pin a mode.' },
    { name: 'palette', type: 'ImageStudioPalette', description: 'Ink, slab and accent colors.' },
    { name: 'speed', type: 'number', defaultValue: '50', description: 'shimmer: how fast the light crosses the tile, 0..100.' },
    { name: 'src', type: 'string', description: 'generate, compare and melt: the picture. In compare and melt it is the right-hand one.' },
    { name: 'alt', type: 'string', defaultValue: "'Generated image'", description: 'Alt text for the picture.' },
    { name: 'pace', type: 'number', defaultValue: '5', description: 'generate: seconds from the press to the picture (minimum 2).' },
    { name: 'ripple', type: 'number', defaultValue: '50', description: 'generate: how liquid the surface is while the picture forms, 0..100.' },
    { name: 'autoplay', type: 'boolean', defaultValue: 'false', description: 'generate: run one generation when the card mounts.' },
    { name: 'generateLabel', type: 'string', defaultValue: "'Generate'", description: 'generate: text on the middle pill.' },
    { name: 'beforeSrc', type: 'string', description: 'compare and melt: the left-hand picture (the raw one, in compare). Falls back to src in melt.' },
    { name: 'labels', type: 'boolean', defaultValue: 'true', description: 'compare: show the Before and After tags.' },
    { name: 'compare', type: 'number', defaultValue: '50', description: 'compare: line position, 0..100. Use with v-model:compare.' },
    { name: 'beforeLabel / afterLabel', type: 'string', defaultValue: "'Before' / 'After'", description: 'compare: the tag text.' },
    { name: 'overlap', type: 'number', defaultValue: '24', description: 'melt: rest overlap of the two cards in px; negative leaves a gap. Drag the pair or use v-model:overlap.' },
    { name: 'melt', type: 'ImageMeltOptions', description: 'melt: goo and marble tuning — blur, contrast, reach, fade, warp, mix, mixBlur, gravity, waviness.' },
    { name: 'generation', type: 'ImageStudioGenerationProps', description: "generation: the WebGL form's props — preset, images, autoReveal, revealDelayRange, revealHoldMs, speed, pixelScale, …" },
  ],
  usage: `<script setup lang="ts">
import { ref } from 'vue'
import { ImageStudio } from 'familiar-vue/image'
import type { ImageStudioVariant } from 'familiar-vue/image'

const variant = ref<ImageStudioVariant>('compare')
const line = ref(50)
</script>

<template>
  <ImageStudio
    :variant="variant"
    v-model:compare="line"
    src="/result.jpg"
    before-src="/source.jpg"
    :generation="{ images: ['/a.jpg', '/b.jpg'], autoReveal: true }"
  />
</template>`,
  preview: { kind: 'image', accent: '#8fb7ff' },
  demo: () => import('../../demos/ImageStudioDemo.vue'),
}
