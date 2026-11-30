import type { ComponentMeta } from '../types'

export const textStream: ComponentMeta = {
  slug: 'text-stream',
  name: 'Text Stream',
  packageName: 'text-stream',
  importPath: 'familiar-vue/text-stream',
  importNames: ['TextStream'],
  description: 'Streaming text the way a conversation arrives — a ghost ink while characters wait, and an opt-in band of churning ascii glyphs.',
  longDescription:
    'Grow the text prop chunk by chunk, the way a real SSE response arrives. The plain effect, the default, reads like a normal streaming conversation: characters wait in a ghost ink as they arrive, then commit to the text as the sweep passes, a block caret riding the edge. effect="ascii" swaps in the band of churning glyphs instead — new characters appear as churning ascii inside the band, settle into the real answer behind it glowing as they cool, and the decode edge tears apart row by row. Either way the settled prefix stays a plain text node — selectable, and the only thing a screen reader hears. Text the component mounts with renders as already-decoded history, reduced motion settles every sweep in one frame, and skip() ends the sweep early.',
  category: 'Interface',
  tags: ['streaming', 'text', 'ai', 'sse', 'chat', 'decode', 'ascii', 'glow', 'typography'],
  status: 'stable',
  sourceUrl: 'https://github.com',
  runtime: 'DOM',
  featured: true,
  props: [
    { name: 'text', type: 'string', defaultValue: "''", description: 'Accumulated streaming text; grow it chunk by chunk, shrinking resets the stream.' },
    { name: 'effect', type: "'plain' | 'ascii'", defaultValue: "'plain'", description: 'Which reveal the sweep performs: plain reads like a normal chat stream with characters waiting in a ghost ink; ascii runs the band of churning glyphs.' },
    { name: 'speed', type: 'number', defaultValue: '320', description: 'How fast the band sweeps, in characters per second.' },
    { name: 'band', type: 'number', defaultValue: '16', description: 'Width of the churning band in characters.' },
    { name: 'trail', type: 'number', defaultValue: '0.75', description: 'Length of the settle glow behind the band, as a fraction of band.' },
    { name: 'turbulence', type: 'number', defaultValue: '0.5', description: 'How ragged the decode edge is; higher tears the boundary apart row by row.' },
    { name: 'charset', type: "TextStreamCharset | string", defaultValue: "'ascii'", description: 'Glyph ramp: a named ramp (ascii, blocks, binary, matrix) or any string used verbatim.' },
    { name: 'color', type: 'string', defaultValue: "'#4ade80'", description: 'Color of the churning characters and the settle glow.' },
    { name: 'glow', type: 'number', defaultValue: '2', description: 'Soft phosphor glow around the characters (0 to 2).' },
    { name: 'flicker', type: 'number', defaultValue: '0.35', description: 'How much characters blank out while churning (0 to 1).' },
    { name: 'density', type: 'number', defaultValue: '0.9', description: 'Share of cells inside the band that light up (0 to 1).' },
    { name: 'caret', type: 'boolean', defaultValue: 'true', description: 'Show the block caret at the sweep head.' },
    { name: 'respectReducedMotion', type: 'boolean', defaultValue: 'true', description: 'Settle instantly when prefers-reduced-motion: reduce is set.' },
  ],
  usage: `<script setup lang="ts">
import { ref } from 'vue'
import { TextStream } from 'familiar-vue/text-stream'

const answer = ref('')

// Chunks from wherever your tokens arrive.
function onChunk(chunk: string) {
  answer.value += chunk
}
</script>

<template>
  <!-- Plain by default: the normal chat look. -->
  <TextStream :text="answer" :speed="320" />

  <!-- The band of churning ascii glyphs, opt-in. -->
  <TextStream :text="answer" effect="ascii" charset="matrix" />
</template>`,
  preview: { kind: 'theme', accent: '#4ade80' },
  demo: () => import('../../demos/TextStreamDemo.vue'),
}
