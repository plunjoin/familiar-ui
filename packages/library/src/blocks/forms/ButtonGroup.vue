<script setup lang="ts">
import { computed } from 'vue'
import { ensureFormControlsStyles } from './styles'
import type { ButtonGroupProps } from './types'

defineOptions({ name: 'ButtonGroup' })
ensureFormControlsStyles()

const props = withDefaults(defineProps<ButtonGroupProps>(), {
  ariaLabel: undefined,
  align: 'end',
  className: '',
  buttonClassName: '',
})

const classes = computed(() => ['fv-field-actions', props.className])
</script>

<template>
  <div :class="classes" :data-align="align" role="group" :aria-label="ariaLabel">
    <slot />
  </div>
</template>
