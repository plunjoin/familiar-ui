<script setup lang="ts">
import { computed } from 'vue'
import { ensureProgressRingStyles } from './styles'
import type { ProgressRingProps } from './types'

defineOptions({ name: 'ProgressRing' })
ensureProgressRingStyles()

const props = withDefaults(defineProps<ProgressRingProps>(), {
  className: '',
  radius: 46,
  thickness: 4,
  label: undefined,
})

const circumference = computed(() => 2 * Math.PI * props.radius)
const value = computed(() => Math.min(100, Math.max(0, props.progress)))
</script>

<template>
  <svg
    class="fv-progress-ring"
    :class="className"
    viewBox="0 0 100 100"
    :role="label ? 'img' : undefined"
    :aria-label="label"
    :aria-hidden="label ? undefined : true"
  >
    <circle class="fv-progress-ring-track" cx="50" cy="50" :r="radius" :stroke-width="thickness" />
    <circle
      class="fv-progress-ring-value"
      cx="50"
      cy="50"
      :r="radius"
      :stroke-width="thickness"
      :stroke-dasharray="circumference"
      :stroke-dashoffset="circumference * (1 - value / 100)"
    />
  </svg>
</template>
