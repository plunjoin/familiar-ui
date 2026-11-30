<script setup lang="ts">
import { ref } from 'vue'
import LabSection from '../components/LabSection.vue'
import { Dialog } from 'familiar-vue/dialog'

const open = ref(false)
const name = ref('North room')
</script>

<template>
  <LabSection
    id="dialog"
    index="18"
    title="Dialog"
    package-name="dialog"
    description="A modal on the native dialog element. Opening it locks the page, Escape and the backdrop both ask to close, and closing it puts the focus back on the button that opened it."
    source-url="https://github.com"
  >
    <template #stage>
      <div class="dialog-stage">
        <button type="button" class="dialog-open" @click="open = true">Rename the room</button>
        <p class="dialog-note">The room is called <span>{{ name }}</span>.</p>
      </div>
    </template>
  </LabSection>

  <Dialog v-if="open" labelled-by="dialog-demo-title" @close="open = false">
    <form class="dialog-form" @submit.prevent="open = false">
      <h2 id="dialog-demo-title">Rename the room</h2>
      <input v-model="name" data-dialog-focus aria-label="Room name" />
      <div class="dialog-actions">
        <button type="button" @click="open = false">Cancel</button>
        <button type="submit">Save</button>
      </div>
    </form>
  </Dialog>
</template>

<style scoped>
.dialog-stage { display: grid; gap: 14px; justify-items: start; }
.dialog-open, .dialog-form button {
  border: 0;
  border-radius: 999px;
  padding: 9px 16px;
  background: #17181a;
  color: #fff;
  cursor: pointer;
}
.dialog-note span { font-weight: 650; }
.dialog-form { display: grid; gap: 14px; padding: 22px; min-width: min(360px, 80vw); }
.dialog-form h2 { margin: 0; font-size: 18px; }
.dialog-form input {
  border: 1px solid rgba(23, 24, 26, 0.16);
  border-radius: 10px;
  padding: 8px 10px;
  font: inherit;
}
.dialog-actions { display: flex; justify-content: flex-end; gap: 8px; }
.dialog-actions button:first-child { background: transparent; color: inherit; }
</style>
