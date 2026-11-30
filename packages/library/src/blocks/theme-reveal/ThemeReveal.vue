<script setup lang="ts">
/* ══ Theme Reveal — a surface that swaps palettes in a circle ════════════
 *
 *  Wrap any themed surface in <ThemeReveal> and call `toggle($event)` from
 *  the default slot. The new theme is uncovered by a circle growing out of
 *  the click point — or the centre, or a corner — and the circle is clipped
 *  to the surface's own snapshot, so nothing outside it repaints.
 *
 * ── WHY A NAMED SNAPSHOT ────────────────────────────────────────────────
 *  A View Transition normally snapshots the whole document. Giving the
 *  surface a unique `view-transition-name` lifts it out into its own old/new
 *  pair, which is what lets the reveal stay inside the component while the
 *  page around it is untouched. The name only exists for the duration of the
 *  transition.
 *
 * ── CALLS DURING A REVEAL ARE DROPPED ───────────────────────────────────
 *  Starting a second document transition would skip the first and cut its
 *  animation. `busy` is therefore exposed to the slot so the caller can
 *  disable its button too.
 *
 *  Without View Transitions, or with reduced motion requested, the theme is
 *  written in one frame: the component stays correct, it just does not
 *  animate.
 */
import { computed, nextTick, ref, useId } from 'vue'
import { revealTheme } from './engine'
import type { ThemeRevealChange, ThemeRevealProps } from './types'

defineOptions({ name: 'ThemeReveal' })

const props = withDefaults(defineProps<ThemeRevealProps>(), {
  themes: () => ['dark', 'light'],
  defaultTheme: 'dark',
  attribute: 'data-theme',
  duration: 480,
  easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
  origin: 'pointer',
  direction: 'expand',
  disabled: false,
  respectReducedMotion: true,
})

const theme = defineModel<string>('theme')
const emit = defineEmits<{ change: [change: ThemeRevealChange] }>()

const surface = ref<HTMLElement | null>(null)
const busy = ref(false)
const transitionName = `fv-theme-reveal-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
const current = computed(() => theme.value ?? props.defaultTheme)
const themeAttrs = computed(() => (props.attribute ? { [props.attribute]: current.value } : {}))
const slotProps = computed(() => ({
  theme: current.value,
  busy: busy.value,
  toggle,
  setTheme,
}))

function commit(next: string) {
  if (next === current.value) return
  const previous = current.value
  theme.value = next
  emit('change', { theme: next, previous })
}

/** Pointer coordinates for the reveal. A click synthesised by the keyboard has
 *  no position (`detail === 0`), so it starts from the centre of the element
 *  that was activated instead of the viewport's top-left corner. */
function pointFor(event?: MouseEvent): { x: number; y: number } | undefined {
  if (!event) return undefined
  if (event.detail === 0) {
    const source = event.currentTarget
    if (!(source instanceof HTMLElement)) return undefined
    const rect = source.getBoundingClientRect()
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
  }
  return { x: event.clientX, y: event.clientY }
}

function setTheme(next: string, event?: MouseEvent) {
  if (props.disabled || busy.value || next === current.value) return

  const element = surface.value
  const reduced = props.respectReducedMotion
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (!element || reduced || typeof document.startViewTransition !== 'function') {
    commit(next)
    return
  }

  const rect = element.getBoundingClientRect()
  const previousName = element.style.getPropertyValue('view-transition-name')
  element.style.setProperty('view-transition-name', transitionName)
  busy.value = true

  const handle = revealTheme({
    geometry: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
    origin: props.origin,
    point: pointFor(event),
    duration: props.duration,
    easing: props.easing,
    direction: props.direction,
    name: transitionName,
    apply: async () => {
      commit(next)
      // Let Vue paint the new palette and label into the incoming snapshot.
      await nextTick()
    },
  })

  const restoreName = () => {
    if (previousName) element.style.setProperty('view-transition-name', previousName)
    else element.style.removeProperty('view-transition-name')
  }

  if (!handle) {
    restoreName()
    busy.value = false
    return
  }

  handle.finished.then(() => {
    restoreName()
    busy.value = false
  })
}

function toggle(event?: MouseEvent) {
  const list = props.themes.length ? props.themes : ['dark', 'light']
  const index = list.indexOf(current.value)
  const next = list[(index + 1) % list.length] ?? list[0]
  setTheme(next, event)
}

defineExpose({ toggle, setTheme, surface })
</script>

<template>
  <div ref="surface" class="fv-theme-reveal" v-bind="themeAttrs">
    <slot v-bind="slotProps" />
  </div>
</template>
