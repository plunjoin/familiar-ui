<script setup lang="ts">
/* ══ Action Button ════════════════════════════════════════════════════════
 *
 * One button, five dressings. What every variant shares is the thing a
 * host keeps getting wrong on its own: the label and the icon that sits
 * beside it are centred on one line, not on a text baseline. An icon that
 * hangs below its label is the single most common reason a row of actions
 * looks misaligned, and it cannot be fixed by the page — it has to be
 * fixed by the button.
 *
 * The component owns the box: the icon slot, the label slot and the gap
 * between them. A host that wants a different colour sets the palette
 * variables; a host that wants a different shape sets the radius.
 */
import { computed, useSlots } from 'vue'
import { ensureFormControlsStyles } from './styles'
import type { ActionButtonProps } from './types'

defineOptions({ name: 'ActionButton' })
ensureFormControlsStyles()

const props = withDefaults(defineProps<ActionButtonProps>(), {
  variant: 'outline',
  size: 'medium',
  disabled: false,
  type: 'button',
  as: undefined,
  to: undefined,
  href: undefined,
  ariaLabel: undefined,
  active: false,
  className: '',
})

const slots = useSlots()

const classes = computed(() => [
  'fv-action',
  `fv-action--${props.variant}`,
  `fv-action--${props.size}`,
  props.className,
])

/** A link is an anchor; anything else is a real button. */
const tag = computed(() => {
  if (props.as) return props.as
  if (props.to || props.href) return 'a'
  return 'button'
})

const isNativeButton = computed(() => tag.value === 'button')
/** Only a router component understands `to`; a plain anchor does not. */
const carriesTo = computed(() => props.to !== undefined && !isNativeButton.value)
/** An empty icon wrapper would still take a slot of the row's gap. */
const hasIcon = computed(() => Boolean(slots.icon))
</script>

<template>
  <component
    :is="tag"
    :class="classes"
    :type="isNativeButton ? type : undefined"
    :href="tag === 'a' && !carriesTo ? href : undefined"
    :to="carriesTo ? to : undefined"
    :disabled="isNativeButton ? disabled : undefined"
    :aria-disabled="!isNativeButton && disabled ? 'true' : undefined"
    :aria-label="ariaLabel"
    :aria-pressed="active ? 'true' : undefined"
    :data-active="active ? '' : undefined"
  >
    <span v-if="hasIcon" class="fv-action-icon" aria-hidden="true"><slot name="icon" /></span>
    <span class="fv-action-label"><slot /></span>
  </component>
</template>
