<script setup lang="ts">
/* ══ Dialog — a modal on the native <dialog> ════════════════════════════
 *
 * Mounting the component opens it. The caller closes it by unmounting, so
 * the contents, the footer and the close button all stay the caller's own.
 * Escape and the browser's cancel both ask to close rather than closing the
 * element themselves: a form mid-save can refuse by ignoring the event.
 *
 * ── THE BACKDROP CLICK IS THE BOX, NOT THE TARGET ────────────────────────
 * A click whose target is the <dialog> itself landed on the backdrop, but
 * only a pointer that is also outside the dialog's rectangle counts. A drag
 * that begins on a text selection and ends on the backdrop must not close it.
 *
 * ── ONE SCROLL LOCK, COUNTED ───────────────────────────────────────────────────────
 * Two dialogs can be open together. The lock lives on the module, so the
 * second one does not read an overflow that the first one already hid, and
 * closing the first one does not unlock the page while the second remains.
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { ensureDialogStyles } from './styles'
import type { DialogProps } from './types'

defineOptions({ name: 'Dialog' })
ensureDialogStyles()

const props = withDefaults(defineProps<DialogProps>(), {
  describedBy: undefined,
  className: '',
  unstyled: false,
  closeOnBackdrop: true,
  lockScroll: true,
})

const emit = defineEmits<{ close: [] }>()

const dialogRef = ref<HTMLDialogElement | null>(null)
let previous: HTMLElement | null = null
let releaseScroll: (() => void) | null = null

/* ── the shared scroll lock ─────────────────────────────────────────────────── */
let locks = 0
let previousOverflow = ''

function lockBody(): () => void {
  if (typeof document === 'undefined') return () => {}
  if (locks === 0) previousOverflow = document.body.style.overflow
  locks += 1
  document.body.style.overflow = 'hidden'
  let released = false
  return () => {
    if (released) return
    released = true
    locks = Math.max(0, locks - 1)
    if (locks === 0) document.body.style.overflow = previousOverflow
  }
}

function close() {
  emit('close')
}

function onPointerDown(event: MouseEvent) {
  if (!props.closeOnBackdrop) return
  const dialog = dialogRef.value
  if (!dialog || event.target !== dialog) return
  const rect = dialog.getBoundingClientRect()
  const outside =
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  if (outside) close()
}

onMounted(() => {
  previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
  if (props.lockScroll) releaseScroll = lockBody()
  const dialog = dialogRef.value
  if (!dialog) return
  if (!dialog.open) dialog.showModal()
  dialog.querySelector<HTMLElement>('[data-dialog-focus]')?.focus()
})

onBeforeUnmount(() => {
  dialogRef.value?.close()
  releaseScroll?.()
  releaseScroll = null
  if (previous?.isConnected) previous.focus()
})
</script>

<template>
  <Teleport to="body">
    <dialog
      ref="dialogRef"
      :class="[unstyled ? null : 'fv-dlg', className]"
      :aria-labelledby="labelledBy"
      :aria-describedby="describedBy"
      @pointerdown="onPointerDown"
      @keydown.esc.stop
      @cancel.prevent="close"
    >
      <slot />
    </dialog>
  </Teleport>
</template>
