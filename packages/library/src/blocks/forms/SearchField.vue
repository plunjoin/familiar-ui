<script setup lang="ts">
import { computed } from 'vue'
import { ensureFormControlsStyles } from './styles'
import type { SearchFieldProps } from './types'

defineOptions({ name: 'SearchField' })
ensureFormControlsStyles()

const props = withDefaults(defineProps<SearchFieldProps>(), {
  modelValue: '',
  type: 'search',
  placeholder: '',
  ariaLabel: undefined,
  disabled: false,
  loading: false,
  className: '',
  inputClassName: '',
  dialogFocus: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const classes = computed(() => ['fv-field-search', props.className])
</script>

<template>
  <label :class="classes" :data-disabled="disabled || undefined">
    <svg class="fv-field-search-icon" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="10.8" cy="10.8" r="6.6" />
      <path d="m16 16 4.3 4.3" />
    </svg>
    <input
      class="fv-field-search-input"
      :class="inputClassName"
      :type="type"
      :value="modelValue"
      :placeholder="placeholder"
      :aria-label="ariaLabel"
      :disabled="disabled"
      :data-dialog-focus="dialogFocus || undefined"
      autocomplete="off"
      spellcheck="false"
      @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
    />
    <span v-if="loading" class="fv-field-search-loading" role="status" aria-live="polite">
      <slot name="loading">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" />
        </svg>
      </slot>
    </span>
  </label>
</template>
