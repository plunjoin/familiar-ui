<script setup lang="ts">
/** A round portrait. A picture when one was given, otherwise the first
 *  letter of the name, so a person with no portrait still has a face. */
defineOptions({ name: 'MessageAvatar' })

defineProps({
  name: { type: String, default: '' },
  avatar: { type: String, default: '' },
  size: { type: Number, default: 32 },
})

const letter = (name: string) => (name.trim().charAt(0) || '?').toUpperCase()
</script>

<template>
  <span class="fv-msg-avatar" :style="{ width: size + 'px', height: size + 'px', fontSize: Math.round(size * 0.42) + 'px' }" aria-hidden="true">
    <img v-if="avatar" :src="avatar" alt="" />
    <template v-else>{{ letter(name) }}</template>
  </span>
</template>
