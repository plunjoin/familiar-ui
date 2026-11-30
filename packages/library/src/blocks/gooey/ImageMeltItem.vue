<script setup lang="ts">
import { inject, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { gooeyKey } from './context'
import type { ImageMeltOptions } from '../../internal/melt/engine'

defineOptions({ name: 'ImageMeltItem' })

const props = withDefaults(
  defineProps<{
    /** Explicit image source. When omitted, the first <img> descendant is
     *  auto-detected. */
    src?: string
    /** Full melt tuning (already defaulted by the caller). */
    opts: Required<ImageMeltOptions>
  }>(),
  { src: undefined },
)

const ctx = inject(gooeyKey)
if (!ctx) throw new Error('<LiquidItem effect="melt"> must be rendered inside a <Liquid> group.')

const hostEl = ref<HTMLSpanElement | null>(null)

let unregister: (() => void) | null = null
let prevOpacity = ''

function teardown(): void {
  if (unregister) {
    unregister()
    unregister = null
  }
  const host = hostEl.value
  const target = (host?.firstElementChild as HTMLElement | null) ?? null
  if (target && prevOpacity !== '') {
    target.style.opacity = prevOpacity
    prevOpacity = ''
  }
}

function attach(): void {
  teardown()
  const host = hostEl.value
  const target = (host?.firstElementChild as HTMLElement | null) ?? null
  if (!target) return

  const img =
    props.src ??
    target.querySelector('img')?.src ??
    (target as HTMLImageElement).src
  if (!img) {
    if (import.meta.env.DEV) {
      console.warn(
        '[liquid-gooey] effect="melt" needs an image: pass melt={{ src }} or put an <img> inside the item.',
      )
    }
    return
  }

  // The DOM element stays for layout + interaction; the SVG paints it.
  prevOpacity = target.style.opacity
  target.style.opacity = '0'
  unregister = ctx!.imageMelt.register({ el: target, src: img, opts: props.opts })
}

watch(
  () => [props.src, props.opts],
  attach,
  { deep: true },
)

onMounted(attach)
onBeforeUnmount(teardown)
</script>

<template>
  <span ref="hostEl" style="display: contents"><slot /></span>
</template>
