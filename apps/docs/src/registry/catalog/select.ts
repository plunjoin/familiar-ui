import type { ComponentMeta } from '../types'

export const select: ComponentMeta = {
  slug: 'select',
  name: 'Select',
  packageName: 'select',
  importPath: 'familiar-vue/select',
  importNames: ['Select'],
  description: 'A combobox button with a floating listbox: keyboard, typeahead, and it opens inside the dialog that contains it.',
  longDescription:
    'The trigger is a button with the combobox role; the list is a listbox portalled to the document body, or into the open dialog that contains the trigger so the dialog’s top layer does not cover it. The list opens below the button when that side has room and above it otherwise, and it remeasures when the page scrolls or resizes. Arrow keys move through the options, skipping the disabled ones; Home and End jump to the ends; Enter and Space choose; a short run of typed characters finds the option whose text starts with them. Escape closes the list without choosing and gives the focus back to the button. Ids come from useId, so a server render and the hydration agree.',
  category: 'Interface',
  tags: ['select', 'combobox', 'listbox', 'dropdown', 'keyboard', 'typeahead'],
  status: 'beta',
  sourceUrl: 'https://github.com',
  runtime: 'DOM',
  featured: false,
  props: [
    { name: 'modelValue', type: 'string', description: 'The selected option’s value. Supports v-model.' },
    { name: 'options', type: 'SelectOption[]', description: 'The options: value, label, an optional text for typeahead, disabled, and an optional icon component.' },
    { name: 'ariaLabel', type: 'string', description: 'Accessible name of the combobox, when no visible label exists.' },
    { name: 'ariaLabelledby', type: 'string', description: 'Id of the visible label that names the combobox.' },
    { name: 'placeholder', type: 'string', defaultValue: "''", description: 'Shown when no option matches the value.' },
    { name: 'disabled', type: 'boolean', defaultValue: 'false', description: 'Disable the combobox.' },
    { name: 'maxHeight', type: 'number', defaultValue: '320', description: 'Tallest the list may grow, in px.' },
    { name: 'classes', type: 'SelectClasses', description: 'Replaces the built-in class names part by part, so a host can keep its own stylesheet.' },
    { name: '#value', type: '{ option }', description: 'Replaces the text shown on the trigger. Receives the selected option.' },
  ],
  usage: `<script setup lang="ts">
import { ref } from 'vue'
import { Select } from 'familiar-vue/select'
import type { SelectOption } from 'familiar-vue/select'

const voice = ref('alto')
const voices: SelectOption[] = [
  { value: 'alto', label: 'Alto' },
  { value: 'tenor', label: 'Tenor' },
]
</script>

<template>
  <Select v-model="voice" :options="voices" aria-label="Voice" />
</template>`,
  preview: { kind: 'select', accent: '#2f6fd1' },
  demo: () => import('../../demos/SelectDemo.vue'),
}
