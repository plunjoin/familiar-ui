<script setup lang="ts">
/* ══ BreathingRing — the light band that circles a control ═══════════════
 *
 *  Wraps a button or input and runs a soft light band around its edge: a
 *  bright arc with a long tail laps the border while the whole band
 *  brightens and dims on a regular breath. The ring follows the child's
 *  border radius unless `radius` overrides it, and holds still under
 *  `prefers-reduced-motion`.
 */
import { computed, onMounted, ref, watch } from 'vue'
import type { BreathingRingProps } from './types'

defineOptions({ name: 'BreathingRing' })

const props = withDefaults(defineProps<BreathingRingProps>(), {
  active: true,
  color: '#8ab4ff',
  speed: 2.6,
  duration: 2.6,
  thickness: 2,
  radius: undefined,
  glow: 6,
  respectReducedMotion: true,
})

const host = ref<HTMLElement | null>(null)
const autoRadius = ref('12px')

function readChildRadius() {
  if (props.radius != null) return
  const child = [...(host.value?.children ?? [])].find(
    (node): node is HTMLElement =>
      node instanceof HTMLElement && !node.classList.contains('fv-ring__band'),
  )
  if (!child) return
  const radius = getComputedStyle(child).borderRadius
  if (radius && radius !== '0px') autoRadius.value = radius
}

onMounted(readChildRadius)
watch(() => props.active, (active) => {
  if (active) readChildRadius()
})

const ringStyle = computed<Record<string, string>>(() => {
  const radius = props.radius == null
    ? autoRadius.value
    : typeof props.radius === 'number' ? `${props.radius}px` : props.radius
  return {
    '--fv-ring-color': props.color,
    '--fv-ring-radius': radius,
    '--fv-ring-thickness': `${Math.max(1, props.thickness)}px`,
    '--fv-ring-speed': `${Math.max(0.4, props.speed || 2.6)}s`,
    '--fv-ring-beat': `${Math.max(0.4, props.duration || 2.6)}s`,
    '--fv-ring-glow': `${Math.max(0, props.glow)}px`,
  }
})
</script>

<template>
  <span
    ref="host"
    class="fv-ring"
    :class="{ 'fv-ring--active': active, 'fv-ring--force-motion': !respectReducedMotion }"
    :style="ringStyle"
    :aria-busy="active || undefined"
  >
    <span class="fv-ring__band" aria-hidden="true"></span>
    <slot />
  </span>
</template>

<style>
@property --fv-ring-angle {
  syntax: '<angle>';
  inherits: false;
  initial-value: 0deg;
}

.fv-ring {
  --fv-ring-color: #8ab4ff;
  --fv-ring-radius: 12px;
  --fv-ring-thickness: 2px;
  --fv-ring-speed: 2.6s;
  --fv-ring-beat: 2.6s;
  --fv-ring-glow: 6px;
  position: relative;
  display: inline-flex;
  vertical-align: middle;
  border-radius: var(--fv-ring-radius);
  isolation: isolate;
}
.fv-ring__band {
  position: absolute;
  z-index: 1;
  inset: calc(-1 * var(--fv-ring-thickness));
  padding: var(--fv-ring-thickness);
  border-radius: calc(var(--fv-ring-radius) + var(--fv-ring-thickness));
  background:
    conic-gradient(
      from var(--fv-ring-angle),
      transparent 0deg,
      color-mix(in srgb, var(--fv-ring-color) 4%, transparent) 30deg,
      color-mix(in srgb, var(--fv-ring-color) 55%, transparent) 66deg,
      color-mix(in srgb, var(--fv-ring-color) 85%, white) 92deg,
      var(--fv-ring-color) 104deg,
      color-mix(in srgb, var(--fv-ring-color) 20%, transparent) 136deg,
      transparent 168deg,
      transparent 360deg
    ),
    conic-gradient(
      color-mix(in srgb, var(--fv-ring-color) 7%, transparent) 0deg 360deg
    );
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
  opacity: 0;
  pointer-events: none;
  transition: opacity 220ms ease;
}
.fv-ring--active .fv-ring__band {
  animation:
    fv-ring-lap var(--fv-ring-speed) linear infinite,
    fv-ring-breathe var(--fv-ring-beat) ease-in-out infinite;
}
@keyframes fv-ring-lap {
  to { --fv-ring-angle: 360deg; }
}
@keyframes fv-ring-breathe {
  0%, 100% {
    opacity: 0.42;
    filter: drop-shadow(
      0 0 calc(var(--fv-ring-glow) * 0.3)
      color-mix(in srgb, var(--fv-ring-color) 45%, transparent)
    );
  }
  50% {
    opacity: 1;
    filter: drop-shadow(
      0 0 calc(var(--fv-ring-glow) * 0.75)
      color-mix(in srgb, var(--fv-ring-color) 75%, transparent)
    );
  }
}
@media (prefers-reduced-motion: reduce) {
  .fv-ring--active:not(.fv-ring--force-motion) .fv-ring__band {
    animation: none;
    opacity: 0.9;
    filter: drop-shadow(
      0 0 calc(var(--fv-ring-glow) * 0.4)
      color-mix(in srgb, var(--fv-ring-color) 55%, transparent)
    );
  }
}
</style>
