<script setup lang="ts">
/* ══ Loading — the plain spinner component ═══════════════════════════════
 *
 *  An SVG ring for inline, determinate or indeterminate loading. It sizes
 *  through `sm`/`md`/`lg`, shows a label and an optional percentage, and
 *  sits still under `prefers-reduced-motion` (the arc stops spinning, the
 *  label carries the state).
 */
import { computed } from 'vue'
import type { LoadingProps } from './types'

defineOptions({ name: 'Loading' })

const props = withDefaults(defineProps<LoadingProps>(), {
  label: 'Loading',
  progress: null,
  size: 'md',
})

const RADIUS = 15.5
const CIRCUMFERENCE = 2 * Math.PI * 15.5

const percent = computed(() => clampProgress(props.progress))
const dash = computed(() =>
  percent.value == null
    ? `${CIRCUMFERENCE * 0.25} ${CIRCUMFERENCE}`
    : `${CIRCUMFERENCE * (percent.value / 100)} ${CIRCUMFERENCE}`,
)

function clampProgress(value: number | null | undefined): number | null {
  if (value == null || Number.isNaN(value)) return null
  return Math.min(100, Math.max(0, Math.round(value)))
}
</script>

<template>
  <div class="fv-loading" :class="`fv-loading--${size}`" role="status" aria-live="polite">
    <svg class="fv-loading__ring" viewBox="0 0 40 40" aria-hidden="true">
      <circle class="fv-loading__track" cx="20" cy="20" :r="RADIUS" />
      <circle
        class="fv-loading__arc"
        cx="20" cy="20" :r="RADIUS"
        :stroke-dasharray="dash"
        :class="{ 'is-indeterminate': percent == null }"
      />
    </svg>
    <span v-if="label" class="fv-loading__label">
      {{ label }}<template v-if="percent != null"> · {{ percent }}%</template>
    </span>
  </div>
</template>

<style>
.fv-loading {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: inherit;
}
.fv-loading__ring {
  width: 28px;
  height: 28px;
  flex: none;
}
.fv-loading--sm .fv-loading__ring { width: 18px; height: 18px; }
.fv-loading--lg .fv-loading__ring { width: 44px; height: 44px; }
.fv-loading__track {
  fill: none;
  stroke: color-mix(in srgb, currentColor 18%, transparent);
  stroke-width: 3;
}
.fv-loading__arc {
  fill: none;
  stroke: currentColor;
  stroke-width: 3;
  stroke-linecap: round;
  transform: rotate(-90deg);
  transform-origin: 50% 50%;
}
.fv-loading__arc.is-indeterminate {
  animation: fv-loading-spin 1.1s linear infinite;
}
@keyframes fv-loading-spin {
  to { transform: rotate(270deg); }
}
.fv-loading__label {
  font: 500 12px/1.4 var(--fv-font-ui, system-ui);
  color: inherit;
  white-space: nowrap;
}
@media (prefers-reduced-motion: reduce) {
  .fv-loading__arc.is-indeterminate { animation: none; }
}
</style>
