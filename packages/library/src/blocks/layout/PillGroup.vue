<script setup lang="ts">
/* ══ Pill Group ═══════════════════════════════════════════════════════════
 * A compact row of tag pills. Alignment lives on the group, not on each
 * pill, so tags stay centered when there are only one or two of them.
 */
import { computed } from 'vue'
import { ensureLayoutStyles } from './styles'
import type { PillGroupProps } from './types'

defineOptions({ name: 'PillGroup' })
ensureLayoutStyles()

const props = withDefaults(defineProps<PillGroupProps>(), {
  align: 'start',
  className: '',
  label: 'Tags',
})

const classes = computed(() => ['fv-pill-group', `fv-pill-group--${props.align}`, props.className])
</script>

<template>
  <div :class="classes" :aria-label="label" role="group">
    <slot />
  </div>
</template>
