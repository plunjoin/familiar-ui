import type { ComponentMeta } from '../types'

export const drawer: ComponentMeta = {
  slug: 'drawer',
  name: 'Drawer',
  packageName: 'drawer',
  importPath: 'familiar-vue/drawer',
  importNames: ['Drawer'],
  description: 'A side panel on the native dialog element with focus trapping, a counted scroll lock and a busy state.',
  longDescription:
    'Mounting the Drawer opens a native dialog with showModal, so focus is trapped without another focus-loop implementation. Escape, the backdrop and the browser cancel all ask the caller to close; a busy form can ignore the request. The panel enters from any of the four edges and the caller owns its contents through the default slot. The scroll lock is counted like Dialog’s, so two overlays do not fight over document overflow.',
  category: 'Interface',
  tags: ['drawer', 'dialog', 'panel', 'side', 'modal', 'overlay', 'focus', 'scroll lock'],
  status: 'beta',
  sourceUrl: 'https://github.com',
  runtime: 'DOM',
  featured: false,
  props: [
    { name: 'labelledBy', type: 'string', description: 'Id of the element that names the drawer.' },
    { name: 'describedBy', type: 'string', description: 'Id of the element that describes the drawer.' },
    { name: 'side', type: "'left' | 'right' | 'top' | 'bottom'", defaultValue: "'right'", description: 'Edge the panel enters from.' },
    { name: 'className', type: 'string', defaultValue: "''", description: 'Extra class names on the dialog element.' },
    { name: 'closeOnBackdrop', type: 'boolean', defaultValue: 'true', description: 'Close when the backdrop is clicked.' },
    { name: 'lockScroll', type: 'boolean', defaultValue: 'true', description: 'Lock document scrolling while open.' },
    { name: 'busy', type: 'boolean', defaultValue: 'false', description: 'Hold the drawer open while the caller saves.' },
    { name: '@close', type: 'void', description: 'The drawer asked to close. It stays mounted until the caller unmounts it.' },
  ],
  usage: `<script setup lang="ts">
import { ref } from 'vue'
import { Drawer } from 'familiar-vue/drawer'

const open = ref(false)
const busy = ref(false)
</script>

<template>
  <button type="button" @click="open = true">Edit</button>
  <Drawer v-if="open" labelled-by="edit-title" :busy="busy" @close="open = false">
    <h2 id="edit-title">Edit</h2>
    <button type="button" @click="open = false">Cancel</button>
  </Drawer>
</template>`,
  preview: { kind: 'dialog', accent: '#396ad1' },
  demo: () => import('../../demos/DrawerDemo.vue'),
}
