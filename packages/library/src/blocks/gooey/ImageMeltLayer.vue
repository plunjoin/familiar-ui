<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { gooeyKey } from './context'
import MeltSurface from '../../internal/melt/MeltSurface.vue'
import {
  geomKey,
  proximityTarget,
  readGeom,
  type CardGeom,
} from '../../internal/melt/engine'

defineOptions({ name: 'ImageMeltLayer' })

const ctx = inject(gooeyKey)
if (!ctx) throw new Error('<ImageMeltLayer> must be rendered inside a <Liquid> group.')

// Registry changes (register/unregister) bump this ref so the layer re-reads
// the current pair.
const bump = ref(0)
let unsub: (() => void) | null = null

const pair = computed(() => {
  // Re-read the registry whenever it notifies. The registry is a plain,
  // non-reactive Set, so `bump` is the reactive dependency that forces this
  // computed to re-evaluate after a register/unregister.
  void bump.value
  return ctx!.imageMelt.entries().slice(0, 2)
})
const active = computed(() => pair.value.length === 2)

const geoms = ref<{ a: CardGeom; b: CardGeom } | null>(null)
const prox = ref(0)

const opts = computed(() => pair.value[0]?.opts ?? null)

let raf = 0
let keyRef = ''
let last = 0
let prevOptsKey = ''

function startLoop(): void {
  cancelAnimationFrame(raf)
  raf = 0
  keyRef = ''
  if (!active.value) {
    geoms.value = null
    return
  }
  const tick = (now: number): void => {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    const group = ctx!.getGroup()
    if (group) {
      const a = readGeom(group, pair.value[0].el)
      const b = readGeom(group, pair.value[1].el)
      const key = `${geomKey(a)}|${geomKey(b)}|${optsKey()}`
      if (key !== keyRef) {
        keyRef = key
        geoms.value = { a, b }
      }
      if (opts.value) {
        const target = proximityTarget(a, b, opts.value)
        const k = 1 - Math.exp(-14 * dt)
        prox.value += (target - prox.value) * k
        if (Math.abs(prox.value - target) < 0.004) prox.value = target
      }
    }
    raf = requestAnimationFrame(tick)
  }
  last = performance.now()
  raf = requestAnimationFrame(tick)
}

function optsKey(): string {
  return opts.value ? JSON.stringify(opts.value) : ''
}

watch(active, startLoop)
watch(opts, () => {
  if (prevOptsKey !== optsKey()) {
    prevOptsKey = optsKey()
    startLoop()
  }
})

onMounted(() => {
  unsub = ctx!.imageMelt.subscribe(() => bump.value++)
  // Melt items register in their own onMounted, which runs before this
  // component's (siblings mount in template order). Bump once so `pair`
  // re-reads the registry that is already populated — without this the first
  // (empty) evaluation is cached and the layer never turns active.
  bump.value++
  startLoop()
})

onBeforeUnmount(() => {
  unsub?.()
  unsub = null
  cancelAnimationFrame(raf)
  raf = 0
})

const width = computed(() => ctx!.getGroup()?.offsetWidth ?? 0)
const height = computed(() => ctx!.getGroup()?.offsetHeight ?? 0)
</script>

<template>
  <MeltSurface
    v-if="active && geoms && opts"
    :a="geoms.a"
    :b="geoms.b"
    :src-a="pair[0].src"
    :src-b="pair[1].src"
    :opts="opts"
    :prox="prox"
    :width="width"
    :height="height"
  />
</template>
