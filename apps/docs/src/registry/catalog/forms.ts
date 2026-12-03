import type { ComponentMeta } from '../types'

export const formControls: ComponentMeta = {
  slug: 'form-controls',
  name: 'Form controls',
  packageName: 'forms',
  importPath: 'familiar-vue/forms',
  importNames: ['SearchField', 'CheckboxGroup', 'ButtonGroup'],
  description: 'Small accessible form controls for hosts that own the surrounding design.',
  longDescription:
    'SearchField renders a search input with a leading magnifier and loading slot. CheckboxGroup binds an array of values to a responsive checkbox grid. ButtonGroup gives a row of action buttons a semantic group and predictable alignment. Each control ships a small default surface and accepts host class names.',
  category: 'Forms',
  tags: ['form', 'search', 'checkbox', 'button', 'field', 'actions'],
  status: 'beta',
  sourceUrl: 'https://github.com',
  runtime: 'DOM',
  featured: false,
  props: [
    { name: 'SearchField.modelValue', type: 'string', defaultValue: "''", description: 'Search text; use with v-model.' },
    { name: 'SearchField.placeholder', type: 'string', description: 'Placeholder shown in the input.' },
    { name: 'SearchField.loading', type: 'boolean', defaultValue: 'false', description: 'Show the loading slot or built-in spinner.' },
    { name: 'CheckboxGroup.modelValue', type: 'string[]', defaultValue: '[]', description: 'Checked values; use with v-model.' },
    { name: 'CheckboxGroup.options', type: 'CheckboxGroupOption[]', description: 'Checkbox values and labels.' },
    { name: 'CheckboxGroup.columns', type: 'number', defaultValue: '2', description: 'CSS grid column count.' },
    { name: 'ButtonGroup.align', type: 'start | center | end | stretch', defaultValue: "'end'", description: 'How buttons are laid out.' },
  ],
  usage: `<script setup lang="ts">
import { SearchField, CheckboxGroup, ButtonGroup } from 'familiar-vue/forms'
import { ref } from 'vue'

const query = ref('')
const visible = ref(['works'])
</script>

<template>
  <SearchField v-model="query" placeholder="Search people" aria-label="Search people" />
  <CheckboxGroup
    v-model="visible"
    :options="[{ value: 'works', label: 'Show works' }, { value: 'bio', label: 'Show bio' }]"
  />
  <ButtonGroup><button>Save</button></ButtonGroup>
</template>`,
  preview: { kind: 'form', accent: '#6379db' },
  demo: () => import('../../demos/FormControlsDemo.vue'),
}
