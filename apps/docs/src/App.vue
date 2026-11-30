<script setup lang="ts">
import { onMounted } from "vue";
import AppHeader from "./components/AppHeader.vue";
import { applyThemePreference, theme, toggleTheme } from "./composables/theme";

onMounted(applyThemePreference);

function skipToContent() {
  const main = document.getElementById("main");
  if (!main) return;
  main.focus({ preventScroll: true });
  main.scrollIntoView({ block: "start" });
}
</script>

<template>
  <a class="skip-link" href="#main" @click.prevent="skipToContent"
    >Skip to content</a
  >
  <AppHeader :theme="theme" @toggle-theme="toggleTheme" />
  <RouterView />
  <footer class="site-foot">
    <div class="wrap site-foot-inner">Familiar Vue</div>
  </footer>
</template>
