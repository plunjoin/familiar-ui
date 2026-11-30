<script setup lang="ts">
defineProps<{ theme: 'dark' | 'light' }>()
defineEmits<{ toggleTheme: [] }>()

const links = [
  ['orbs', 'Orbs'],
  ['gooey', 'Gooey'],
  ['bots', 'Bots'],
  ['metal', 'Metal'],
  ['image', 'Image'],
] as const
</script>

<template>
  <header class="site-head">
    <div class="wrap site-head-inner">
      <a class="brand" href="#top" aria-label="Libraries Vue home">
        <span>Libraries</span><span class="brand-divider">/</span><span class="brand-muted">Vue</span>
      </a>
      <nav class="nav" aria-label="Components">
        <a v-for="[id, label] in links" :key="id" :href="`#${id}`">{{ label }}</a>
      </nav>
      <button
        type="button"
        class="meta-pill"
        style="background: transparent; color: var(--muted); min-height: 36px"
        :aria-pressed="theme === 'light'"
        @click="$emit('toggleTheme')"
      >
        {{ theme === 'light' ? 'Light' : 'Dark' }}
      </button>
    </div>
  </header>
</template>
