<script setup lang="ts">
/* ══ Dialog Footer ════════════════════════════════════════════════════════
 * The bottom action row of a dialog. Its bottom corners follow the dialog's
 * radius, so a tinted footer never squares off a rounded modal.
 */
import { computed } from 'vue'
import { ensureLayoutStyles } from './styles'
import type { DialogFooterProps } from './types'

defineOptions({ name: 'DialogFooter' })
ensureLayoutStyles()

const props = withDefaults(defineProps<DialogFooterProps>(), {
  align: 'end',
  className: '',
})

const classes = computed(() => ['fv-dialog-footer', `fv-dialog-footer--${props.align}`, props.className])
</script>

<template>
  <footer :class="classes">
    <slot />
  </footer>
</template>
