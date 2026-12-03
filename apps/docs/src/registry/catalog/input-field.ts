import type { ComponentMeta } from '../types'

export const inputField: ComponentMeta = {
  slug: 'input-field',
  name: 'Input Field',
  packageName: 'input-field',
  importPath: 'familiar-vue/inputs',
  importNames: ['InputField'],
  internal: true,
  description: 'Eleven inputs — floating label, password, code, tags, autocomplete, chat, command, error, invite, rolling counter and search — as one variant-switch component.',
  longDescription:
    'The eleven “Type” blocks of the block wall share a root, a v-model and a palette, and differ only in geometry and gesture. The label lifts into the top edge, the password fills a four-part meter, six code cells fuse into one capsule, tags land on a spring, the autocomplete streams its ending in grey, the prompt pill stretches into a tool box, the command bar separates from its button through a goo, the email field unfolds its error, the invite chips fly up into the member faces, the counter rolls its digits like an odometer and takes a typed number on a double-click, and the search lens grows into its own field as one object.',
  category: 'Interface',
  tags: ['input', 'form', 'text', 'password', 'otp', 'tags', 'autocomplete', 'chat', 'command', 'invite', 'counter', 'odometer', 'search', 'gooey'],
  status: 'stable',
  sourceUrl: 'https://github.com',
  runtime: 'DOM',
  featured: false,
  props: [
    { name: 'variant', type: "'label' | 'password' | 'code' | 'tags' | 'autocomplete' | 'chat' | 'command' | 'error' | 'invite' | 'counter' | 'search'", defaultValue: "'label'", description: 'Which input to show.' },
    { name: 'modelValue', type: 'string | string[]', description: 'Controlled value; use an array for tags and invite.' },
    { name: 'palette', type: 'InputPalette', description: 'Ink, slab, ground and accent colors.' },
    { name: 'corner', type: 'number', defaultValue: '20', description: 'Field corner radius in px, clamped per variant.' },
    { name: 'placeholder', type: 'string', description: 'Placeholder; each variant has its own when omitted.' },
    { name: 'disabled', type: 'boolean', defaultValue: 'false', description: 'Disable the field.' },
    { name: 'labelText', type: 'string', defaultValue: "'Email'", description: 'label: the floating label text.' },
    { name: 'secret', type: 'boolean', defaultValue: 'false', description: 'label: draw a password field with an eye toggle.' },
    { name: 'showcase', type: 'boolean', defaultValue: 'false', description: 'label: keep autofill and password managers away.' },
    { name: 'minLength', type: 'number', defaultValue: '8', description: 'password: shortest password the length rule accepts.' },
    { name: 'showRules', type: 'boolean', defaultValue: 'false', description: 'password: show the strength meter and the four rule checks.' },
    { name: 'length', type: '4 | 6', defaultValue: '6', description: 'code: number of digits.' },
    { name: 'answer', type: "'Accept' | 'Reject'", defaultValue: "'Accept'", description: 'code: what a full row gets back.' },
    { name: 'maxTags', type: 'number', defaultValue: '6', description: 'tags: how many tags the field holds, 3..10.' },
    { name: 'suggest', type: 'boolean', defaultValue: 'true', description: 'tags: show the suggestion menu.' },
    { name: 'suggestions', type: 'string[]', description: 'tags: the suggestion vocabulary.' },
    { name: 'defaultTags', type: 'string[]', description: 'tags: tags present on first mount.' },
    { name: 'draft', type: 'string', description: 'autocomplete: the text already in the field.' },
    { name: 'firstWords', type: 'string[]', description: 'autocomplete: the ending offered first.' },
    { name: 'nextWords', type: 'string[]', description: 'autocomplete: the ending offered after an edit.' },
    { name: 'delay', type: 'number', defaultValue: '500', description: 'autocomplete: pause before a fresh ending arrives, ms.' },
    { name: 'stream', type: 'number', defaultValue: '45', description: 'autocomplete: ms between one suggested word and the next.' },
    { name: 'attach / modelMenu / effort', type: 'boolean', defaultValue: 'true', description: 'chat: which tools rise when the pill opens.' },
    { name: 'chatBounce', type: 'number', defaultValue: '40', description: 'chat: overshoot of the open curve, 0..100.' },
    { name: 'bridge', type: 'number', defaultValue: '3', description: 'command: px the button stretches before it breaks free.' },
    { name: 'edge', type: 'number', defaultValue: '22', description: 'command: the goo edge contrast.' },
    { name: 'autoClose', type: 'number', defaultValue: '3800', description: 'command: ms before an open bar closes itself.' },
    { name: 'errorMessage', type: 'string', description: 'error: the message a bad submit unfolds.' },
    { name: 'title', type: 'string', description: 'invite: the share card title.' },
    { name: 'members', type: 'string[]', description: 'invite: member initials already on the card.' },
    { name: 'initialInvites', type: 'string[]', description: 'invite: chips present on first mount.' },
    { name: 'bounce / stagger', type: 'number', defaultValue: '40 / 70', description: 'invite / counter: landing overshoot and ms between chips or digit columns.' },
    { name: 'start', type: 'number', defaultValue: '95', description: 'counter: the count on first mount.' },
    { name: 'follow', type: 'boolean', defaultValue: 'true', description: 'search: let the shut lens lean toward the cursor.' },
    { name: 'give', type: 'number', defaultValue: '50', description: 'search: how far the shut lens leans toward the cursor, 0..100.' },
    { name: 'searchWidth', type: 'number', defaultValue: '270 (240 narrow)', description: 'search: the resting width of the open field, px.' },
    { name: 'ball', type: 'boolean', defaultValue: 'false', description: 'search: make the shut lens a draggable goo ball that trails behind the pointer and springs home.' },
  ],
  usage: `<!-- Internal: shown in the gallery, not exported from the published package. -->
<script setup lang="ts">
import { ref } from 'vue'
import { InputField } from 'familiar-vue/inputs'
import type { InputVariant } from 'familiar-vue/inputs'

const variant = ref<InputVariant>('label')
const email = ref('')
</script>

<template>
  <InputField v-model="email" :variant="variant" label-text="Email" />
</template>`,
  preview: { kind: 'inputs', accent: '#7fa8ff' },
  demo: () => import('../../demos/InputDemo.vue'),
}
