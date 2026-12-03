<script setup lang="ts">
import { ref } from 'vue'
import LabSection from '../components/LabSection.vue'
import { Drawer } from 'familiar-vue/drawer'

const open = ref(false)
const side = ref<'left' | 'right' | 'top' | 'bottom'>('right')
const busy = ref(false)
</script>

<template>
  <LabSection
    id="drawer"
    index="22"
    title="Drawer"
    package-name="drawer"
    description="A side panel on a native dialog: focus is trapped, the page stays still, and Escape asks the caller to close."
    source-url="https://github.com"
  >
    <template #stage>
      <div class="drawer-stage">
        <div class="drawer-sides">
          <button
            v-for="option in ['left', 'right', 'top', 'bottom'] as const"
            :key="option"
            type="button"
            :data-active="side === option || undefined"
            @click="side = option"
          >{{ option }}</button>
        </div>
        <button type="button" class="drawer-open" @click="open = true">Open drawer</button>
      </div>
    </template>
  </LabSection>

  <Drawer v-if="open" :side="side" :busy="busy" labelled-by="drawer-demo-title" @close="open = false">
    <div class="drawer-content">
      <h2 id="drawer-demo-title">Edit details</h2>
      <p>The panel came in from the {{ side }} edge.</p>
      <label>
        Busy
        <input v-model="busy" type="checkbox" />
      </label>
      <button type="button" @click="open = false">Close</button>
    </div>
  </Drawer>
</template>

<style scoped>
.drawer-stage { display: grid; gap: 14px; justify-items: start; }
.drawer-sides { display: flex; gap: 6px; flex-wrap: wrap; }
.drawer-sides button {
  border: 1px solid rgba(23, 24, 26, 0.16);
  border-radius: 999px;
  padding: 6px 12px;
  background: transparent;
  cursor: pointer;
  text-transform: capitalize;
}
.drawer-sides button[data-active] { background: #17181a; color: #fff; }
.drawer-open, .drawer-content button {
  border: 0;
  border-radius: 999px;
  padding: 9px 16px;
  background: #17181a;
  color: #fff;
  cursor: pointer;
}
.drawer-content { display: grid; gap: 14px; padding: 24px; font-family: system-ui, sans-serif; }
.drawer-content h2 { margin: 0; font-size: 18px; }
.drawer-content p { margin: 0; }
</style>
