import type { ComponentMeta } from '../types'

export const dialog: ComponentMeta = {
  slug: 'dialog',
  name: 'Dialog',
  packageName: 'dialog',
  importPath: 'familiar-vue/dialog',
  importNames: ['Dialog'],
  description: 'A modal on the native dialog element: backdrop, scroll lock, focus returned to whatever opened it.',
  longDescription:
    'Mounting the component opens a native dialog with showModal, so the browser supplies the focus trap and the backdrop. Escape, the backdrop and the browser’s own cancel all ask to close rather than removing the dialog; the caller closes it by unmounting, which puts the focus back on the element that had it. A backdrop click counts only when the pointer lands outside the dialog’s own box, so a drag that starts on a text selection and ends on the backdrop does not dismiss it. The scroll lock is reference counted: two dialogs open together do not fight over the page’s overflow, and closing the first leaves the page locked while the second remains. An element marked data-dialog-focus receives the focus when the dialog opens.',
  category: 'Interface',
  tags: ['dialog', 'modal', 'overlay', 'focus', 'backdrop', 'scroll lock'],
  status: 'beta',
  sourceUrl: 'https://github.com',
  runtime: 'DOM',
  featured: false,
  props: [
    { name: 'labelledBy', type: 'string', description: 'Id of the element that names the dialog. Required.' },
    { name: 'describedBy', type: 'string', description: 'Id of the element that describes the dialog.' },
    { name: 'className', type: 'string', defaultValue: "''", description: 'Extra class names on the dialog element, for the caller’s own sizing.' },
    { name: 'unstyled', type: 'boolean', defaultValue: 'false', description: 'Skip the built-in surface so the caller’s own stylesheet owns the width, the colour and the backdrop.' },
    { name: 'closeOnBackdrop', type: 'boolean', defaultValue: 'true', description: 'Close when the backdrop is clicked.' },
    { name: 'lockScroll', type: 'boolean', defaultValue: 'true', description: 'Lock scrolling on the document while open. Reference counted across every open dialog.' },
    { name: '@close', type: 'void', description: 'The dialog asked to close. It stays mounted until the caller unmounts it.' },
  ],
  usage: `<script setup lang="ts">
import { ref } from 'vue'
import { Dialog } from 'familiar-vue/dialog'

const open = ref(false)
</script>

<template>
  <button type="button" @click="open = true">Rename</button>
  <Dialog v-if="open" labelled-by="rename-title" @close="open = false">
    <h2 id="rename-title">Rename</h2>
    <input data-dialog-focus />
  </Dialog>
</template>`,
  preview: { kind: 'dialog', accent: '#2f6fd1' },
  demo: () => import('../../demos/DialogDemo.vue'),
}
