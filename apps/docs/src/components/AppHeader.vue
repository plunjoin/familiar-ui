<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRoute } from '../router-shim'
import type { Theme } from '../composables/theme'
defineProps<{ theme: Theme }>()
const emit = defineEmits<{ toggleTheme: [event: MouseEvent] }>()
const route = useRoute()
const menuOpen = ref(false)
</script>

<template>
  <header class="site-head">
    <div class="wrap site-head-inner">
      <RouterLink class="brand" to="/" aria-label="Familiar Vue home" @click="menuOpen = false">
        <span class="brand-mark" aria-hidden="true"></span>
        <span>Familiar</span><span class="brand-slash">/</span><span class="brand-muted">Vue</span>
      </RouterLink>

      <nav class="nav" :class="{ open: menuOpen }" aria-label="Main navigation">
        <RouterLink to="/" exact-active-class="active" @click="menuOpen = false">Catalog</RouterLink>
        <RouterLink to="/guide" active-class="active" @click="menuOpen = false">Guide</RouterLink>
        <a href="https://www.npmjs.com/package/familiar-vue" target="_blank" rel="noopener noreferrer">npm</a>
      </nav>

      <div class="head-actions">
        <span v-if="route.name === 'catalog'" class="kbd-hint" aria-hidden="true">/</span>
        <button
          type="button"
          class="theme-button"
          :aria-label="`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`"
          @click="emit('toggleTheme', $event)"
        >
          <svg viewBox="0 0 20 20" aria-hidden="true"><path v-if="theme === 'dark'" d="M16 12.2A7 7 0 0 1 7.8 4 7 7 0 1 0 16 12.2Z" /><g v-else><circle cx="10" cy="10" r="3.4" /><path d="M10 1v2M10 17v2M1 10h2M17 10h2M3.6 3.6l1.4 1.4M15 15l1.4 1.4M16.4 3.6 15 5M5 15l-1.4 1.4" /></g></svg>
          <span>{{ theme === 'dark' ? 'Dark' : 'Light' }}</span>
        </button>
        <button type="button" class="menu-button" :aria-expanded="menuOpen" aria-label="Toggle navigation" @click="menuOpen = !menuOpen">
          <span></span><span></span>
        </button>
      </div>
    </div>
  </header>
</template>
