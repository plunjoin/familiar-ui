import type { ComponentMeta } from '../types'

export const copyField: ComponentMeta = {
  slug: 'copy-field',
  name: 'Copy Field',
  packageName: 'copy-field',
  importPath: 'familiar-vue/copy-field',
  importNames: ['CopyField'],
  description: 'A snippet slab with a copy button; the icon’s two pages merge into a drawn check and a sheen runs through the characters.',
  longDescription:
    'Two views. The code view is a slab with a hairline header — the file name left, the copy glyph right — over an eleven-line, syntax-coloured snippet set in the bench’s one monospace, its line numbers in a quieter ink. The link view is the published pill field: one line of the snippet with the glyph at its right. Pressing the glyph writes the snippet to the clipboard while only the icon moves: the back page slides onto the front, the pair fades, the check draws, and a sheen passes through the characters left to right. Out it runs backwards, quicker. Reduced motion shortens the merge; the sheen still runs once.',
  category: 'Interface',
  tags: ['copy', 'clipboard', 'snippet', 'code', 'field', 'pill', 'sheen', 'check', 'icon'],
  status: 'beta',
  sourceUrl: 'https://github.com',
  runtime: 'DOM',
  featured: false,
  props: [
    { name: 'view', type: "'code' | 'link'", defaultValue: "'code'", description: 'Which face to show: the full code slab or the link pill.' },
    { name: 'text', type: 'string', description: 'The text to copy and to show in the link pill, as plain text. Omit for the built-in tokenized Launch.tsx snippet; in the code view a custom text renders without syntax colours.' },
    { name: 'highlight', type: 'boolean', defaultValue: 'false', description: 'Run the built-in mini-highlighter over a custom `text`, colouring keywords, calls, strings and numbers. Needs `text`.' },
    { name: 'corner', type: 'number', defaultValue: '20', description: 'Corner radius of the outer stage, in px.' },
    { name: 'width', type: 'number', defaultValue: '336', description: 'Width of the component, in px. The inner field keeps a 40px inset.' },
    { name: 'height', type: 'number', defaultValue: '330', description: 'Height of the component, in px.' },
    { name: 'stroke', type: 'boolean', defaultValue: 'false', description: 'Draw a hairline around the slab. Off by default, as in the source block.' },
    { name: 'copyLabel', type: 'string', defaultValue: 'per view', description: 'Accessible name of the copy button. Defaults to `Copy link` in the link view and `Copy snippet` in the code view.' },
    { name: 'file', type: 'string', defaultValue: "'Launch.tsx'", description: 'Name shown in the code view’s header.' },
    { name: 'fit', type: 'boolean', defaultValue: 'false', description: 'Shrink the stage to the slab itself so the field can sit inline in a flow — inside a chat answer, say.' },
    { name: 'palette', type: 'CopyFieldPalette', description: 'Ink and slab colors.' },
    { name: '@copied', type: 'CopyFieldCopied', description: 'Fires after the copy button has written to the clipboard, with the text and the view it came from.' },
  ],
  usage: `<script setup lang="ts">
import { ref } from 'vue'
import { CopyField, SNIPPET_TEXT } from 'familiar-vue/copy-field'
import type { CopyFieldCopied } from 'familiar-vue/copy-field'

const view = ref<'code' | 'link'>('code')
const last = ref('—')

function onCopied(event: CopyFieldCopied) {
  last.value = \`Copied \${event.text.length} characters\`
}
</script>

<template>
  <!-- The full snippet slab. -->
  <CopyField view="code" :corner="20" @copied="onCopied" />

  <!-- The pill field: one line of the snippet. -->
  <CopyField view="link" />

  <p>Last event: {{ last }} · {{ SNIPPET_TEXT.slice(0, 24) }}…</p>
</template>`,
  preview: { kind: 'copy-field', accent: '#2f6fd1' },
  demo: () => import('../../demos/CopyFieldDemo.vue'),
}
