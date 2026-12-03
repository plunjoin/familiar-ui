<script setup lang="ts">
import { computed } from 'vue'
import { ensureFormControlsStyles } from './styles'
import type { CheckboxGroupOption, CheckboxGroupProps } from './types'

defineOptions({ name: 'CheckboxGroup' })
ensureFormControlsStyles()

const props = withDefaults(defineProps<CheckboxGroupProps>(), {
  modelValue: () => [],
  ariaLabel: undefined,
  columns: 2,
  disabled: false,
  className: '',
  optionClassName: '',
})

const emit = defineEmits<{
  'update:modelValue': [value: string[]]
}>()

const classes = computed(() => ['fv-field-checks', props.className])

function isChecked(value: string): boolean {
  return props.modelValue.includes(value)
}

function toggle(value: string, event: Event): void {
  const checked = (event.target as HTMLInputElement).checked
  const next = checked
    ? [...props.modelValue, value]
    : props.modelValue.filter(item => item !== value)
  emit('update:modelValue', next)
}
</script>

<template>
  <div
    :class="classes"
    :style="{ '--fv-field-columns': columns }"
    role="group"
    :aria-label="ariaLabel"
  >
    <label
      v-for="option in options"
      :key="option.value"
      :class="['fv-field-check', optionClassName]"
      :data-disabled="disabled || option.disabled || undefined"
    >
      <input
        type="checkbox"
        :value="option.value"
        :checked="isChecked(option.value)"
        :disabled="disabled || option.disabled"
        @change="toggle(option.value, $event)"
      />
      <span>{{ option.label }}</span>
    </label>
  </div>
</template>
