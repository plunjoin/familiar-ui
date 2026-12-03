<script setup lang="ts">
/* ══ Drawer — a side panel on the native <dialog> ════════════════════════
 *
 * Mounting the component opens the drawer. The caller closes it by
 * unmounting, so a busy form can refuse the close event. Escape, the
 * backdrop and the browser's cancel all ask rather than force it.
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { ensureDrawerStyles } from './styles'
import type { DrawerProps } from './types'

defineOptions({ name: 'Drawer' })
ensureDrawerStyles()

const props = withDefaults(defineProps<DrawerProps>(), {
  describedBy: undefined,
  side: 'right',
  className: '',
  closeOnBackdrop: true,
  lockScroll: true,
  busy: false,
})

const emit = defineEmits<{ close: [] }>()
const dialogRef = ref<HTMLDialogElement | null>(null)
const panel = ref<HTMLElement | null>(null)
const classes = computed(() => ['fv-drawer', `fv-drawer-${props.side}`, props.className])
let previous: HTMLElement | null = null
let releaseScroll: (() => void) | null = null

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

function requestClose() {
  if (!props.busy) emit('close')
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
  if (outside) requestClose()
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.stopPropagation()
    requestClose()
    return
  }
  if (event.key !== 'Tab' || !panel.value) return
  const focusable = Array.from(
    panel.value.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
    ),
  ).filter(element => element.offsetParent !== null)
  if (!focusable.length) return
  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  if (event.shiftKey && (document.activeElement === first || document.activeElement === panel.value)) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === panel.value)) {
    event.preventDefault()
    first.focus()
  }
}

onMounted(() => {
  previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
  if (props.lockScroll) releaseScroll = lockBody()
  const dialog = dialogRef.value
  if (!dialog) return
  if (!dialog.open) dialog.showModal()
  panel.value?.focus()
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
      :class="classes"
      :data-side="side"
      :aria-labelledby="labelledBy"
      :aria-describedby="describedBy"
      @pointerdown="onPointerDown"
      @keydown="onKeydown"
      @cancel.prevent="requestClose"
    >
      <section ref="panel" class="fv-drawer-panel" role="document" tabindex="-1">
        <slot />
      </section>
    </dialog>
  </Teleport>
</template>
