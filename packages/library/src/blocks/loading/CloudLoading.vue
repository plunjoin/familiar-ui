<script setup lang="ts">
/* ══ CloudLoading — a full-screen loading overlay of gathering clouds ════
 *
 *  Bind it with v-model and run your work while the sky closes over the
 *  page: clouds stream in from every edge until the screen is completely
 *  fogged, the label and spinner surface once it is, and when the model
 *  flips back the fog evaporates off the page before the overlay unmounts.
 *
 * ── WHY THE OVERLAY OUTLIVES THE MODEL ──────────────────────────────────
 *  `overlayVisible` (what is in the DOM) is not `modelValue` (what is
 *  loading). Setting the model false starts the dissipate animation; only
 *  when the engine reports the sky clear does the overlay unmount and
 *  `dissipated` fire, so the reveal is never cut short.
 *
 * ── NO WEBGL, REDUCED MOTION ────────────────────────────────────────────
 *  Without a WebGL context a CSS fog (three drifting blurred blobs over a
 *  gradient) takes over, timed with the same durations. Reduced motion
 *  snaps: instant cover, instant reveal, no drift.
 */
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { createCloudEngine, type CloudEngine } from './engine'
import type { CloudLoadingPhase, CloudLoadingProps, CloudLoadingSlotProps } from './types'

defineOptions({ name: 'CloudLoading' })

const props = withDefaults(defineProps<CloudLoadingProps>(), {
  modelValue: true,
  label: 'Loading',
  progress: null,
  showSpinner: true,
  fullscreen: true,
  zIndex: 2000,
  lockScroll: true,
  gatherDuration: 1600,
  dissipateDuration: 1400,
  speed: 0.5,
  density: 2.2,
  scale: 1,
  opacity: 0.96,
  quality: 0.66,
  color: 'auto',
  respectReducedMotion: true,
})

const emit = defineEmits<{
  /** The screen is now completely covered. */
  shown: []
  /** The last cloud is gone and the overlay has left the DOM. */
  dissipated: []
}>()

defineSlots<{
  /** Replace the spinner + label with your own loading content. */
  default?: (props: CloudLoadingSlotProps) => unknown
}>()

const loading = defineModel<boolean>('modelValue', { default: true })

const overlayRef = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const webglOk = ref(true)
const phase = ref<CloudLoadingPhase>('idle')
const overlayVisible = ref(false)

const percent = computed(() => {
  if (props.progress == null || Number.isNaN(props.progress)) return null
  return Math.min(100, Math.max(0, Math.round(props.progress)))
})

const overlayStyle = computed(() => ({ zIndex: props.zIndex }))

let engine: CloudEngine | null = null

/** Belt and braces: if the engine's hide() never resolves (a lost context
 *  between the flip and the reveal), unmount anyway. */
let safetyTimer = 0

function reducedMotion(): boolean {
  return props.respectReducedMotion
    && typeof window !== 'undefined'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

async function initEngine() {
  await nextTick()
  const canvas = canvasRef.value
  if (!canvas || engine) return
  try {
    engine = createCloudEngine(canvas, overlayRef.value, {
      color: props.color,
      speed: props.speed,
      density: props.density,
      scale: props.scale,
      opacity: props.opacity,
      quality: props.quality,
    })
  } catch {
    engine = null
  }
  webglOk.value = engine !== null
}

function startLoading() {
  overlayVisible.value = true
  initEngine().then(() => {
    if (!loading.value) return // model already flipped back mid-init
    phase.value = 'gathering'
    if (!engine) {
      // CSS fallback: the fog div's transition does the timing.
      shownTimer = window.setTimeout(() => {
        phase.value = 'holding'
        emit('shown')
      }, reducedMotion() ? 0 : props.gatherDuration)
      return
    }
    engine.show(props.gatherDuration).then(() => {
      if (!loading.value) return
      phase.value = 'holding'
      emit('shown')
    })
  })
}

let shownTimer = 0

function stopLoading() {
  phase.value = 'dissipating'
  window.clearTimeout(shownTimer)
  if (!engine) {
    // CSS fallback fade.
    window.setTimeout(() => finishDissipate(), reducedMotion() ? 0 : props.dissipateDuration)
    return
  }
  engine.hide(props.dissipateDuration).then(finishDissipate)
  // If the context dies mid-dissipate, still leave on time.
  safetyTimer = window.setTimeout(finishDissipate, props.dissipateDuration + 600)
}

function finishDissipate() {
  window.clearTimeout(safetyTimer)
  if (loading.value) return // model flipped true again mid-dissipate
  if (phase.value !== 'dissipating') return // safety timer raced the engine
  phase.value = 'idle'
  overlayVisible.value = false
  emit('dissipated')
  // The canvas leaves the DOM with the overlay, so the engine dies with it
  // and the next gather builds a fresh one.
  engine?.destroy()
  engine = null
}

watch(loading, (on) => {
  if (on) {
    window.clearTimeout(safetyTimer)
    startLoading()
  } else if (overlayVisible.value) {
    stopLoading()
  }
}, { flush: 'post', immediate: true })

/* ── Scroll lock ─────────────────────────────────────────────────────────
 *  The overlay covers the page, so scrolling behind it is noise. Saved and
 *  restored rather than assumed, in case the page itself had locked it. */
let savedOverflow = ''
watch(loading, (on) => {
  if (!props.lockScroll || typeof document === 'undefined') return
  const root = document.documentElement
  if (on) {
    savedOverflow = root.style.overflow
    root.style.overflow = 'hidden'
  } else {
    root.style.overflow = savedOverflow
  }
})

onBeforeUnmount(() => {
  window.clearTimeout(shownTimer)
  window.clearTimeout(safetyTimer)
  if (props.lockScroll && typeof document !== 'undefined') {
    document.documentElement.style.overflow = savedOverflow
  }
  engine?.destroy()
  engine = null
})
</script>

<template>
  <Teleport to="body" :disabled="!fullscreen">
    <div
      v-if="overlayVisible"
      ref="overlayRef"
      class="fv-cloud-loading"
      :class="`is-${phase}`"
      :style="overlayStyle"
      role="status"
      aria-live="polite"
      :aria-busy="loading"
      :data-fullscreen="fullscreen || undefined"
    >
      <canvas ref="canvasRef" class="fv-cloud-canvas" aria-hidden="true"></canvas>
      <div v-if="!webglOk" class="fv-cloud-fallback" aria-hidden="true">
        <i></i><i></i><i></i>
      </div>
      <div class="fv-cloud-body">
        <slot :phase="phase" :progress="percent">
          <span v-if="showSpinner" class="fv-cloud-spinner" aria-hidden="true"></span>
          <span v-if="label" class="fv-cloud-label">
            {{ label }}<template v-if="percent != null"> · {{ percent }}%</template>
          </span>
        </slot>
      </div>
    </div>
  </Teleport>
</template>

<style>
.fv-cloud-loading {
  position: fixed;
  inset: 0;
  /* Beats positioned page chrome (sticky headers et al.) without a fight. */
  z-index: 2000;
  display: grid;
  place-items: center;
  overflow: hidden;
  /* The fog is page-background tinted; the ink above it should be the
   * page's own ink. `var(--fv-cloud-ink, …)` lets a page pick its own. */
  color: var(--fv-cloud-ink, var(--color, var(--ink, #1c1e24)));
  font: 500 13px/1.4 var(--fv-font-ui, system-ui);
  pointer-events: auto;
}
.fv-cloud-loading[data-fullscreen] { position: fixed; }
.fv-cloud-loading:not([data-fullscreen]) { position: absolute; }
.fv-cloud-canvas,
.fv-cloud-fallback {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.fv-cloud-fallback {
  background: linear-gradient(color-mix(in srgb, var(--fv-cloud-tint, #ffffff) 86%, #9fb4d8), var(--fv-cloud-tint, #ffffff));
  opacity: 0;
  transition: opacity 600ms ease;
}
.fv-cloud-fallback i {
  position: absolute;
  border-radius: 50%;
  background: radial-gradient(closest-side, rgba(255, 255, 255, 0.9), rgba(255, 255, 255, 0));
  filter: blur(18px);
  animation: fv-cloud-drift 9s ease-in-out infinite alternate;
}
.fv-cloud-fallback i:nth-child(1) { width: 60%; height: 44%; left: -12%; top: 8%; animation-delay: -2s; }
.fv-cloud-fallback i:nth-child(2) { width: 55%; height: 40%; right: -10%; top: 30%; animation-delay: -5s; }
.fv-cloud-fallback i:nth-child(3) { width: 65%; height: 46%; left: 4%; bottom: -8%; animation-delay: -8s; }
.fv-cloud-loading.is-gathering .fv-cloud-fallback,
.fv-cloud-loading.is-holding .fv-cloud-fallback { opacity: 1; transition: opacity 900ms ease; }
.fv-cloud-loading.is-dissipating .fv-cloud-fallback {
  opacity: 0;
  transition: opacity 1100ms ease;
  transform: translateY(-6%);
  transition-property: opacity, transform;
}
@keyframes fv-cloud-drift {
  from { transform: translate3d(-4%, 2%, 0) scale(1); }
  to { transform: translate3d(6%, -3%, 0) scale(1.15); }
}

.fv-cloud-body {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  padding: 24px;
  opacity: 0;
  transform: translateY(6px);
  transition: opacity 480ms ease, transform 480ms ease;
  pointer-events: none;
}
.fv-cloud-loading.is-holding .fv-cloud-body { opacity: 1; transform: none; }

.fv-cloud-spinner {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  border: 2.5px solid color-mix(in srgb, currentColor 20%, transparent);
  border-top-color: currentColor;
  animation: fv-cloud-spin 0.9s linear infinite;
}
@keyframes fv-cloud-spin {
  to { transform: rotate(360deg); }
}
.fv-cloud-label {
  letter-spacing: 0.02em;
  color: color-mix(in srgb, currentColor 78%, transparent);
}
@media (prefers-reduced-motion: reduce) {
  .fv-cloud-spinner { animation: none; }
  .fv-cloud-fallback i { animation: none; }
  .fv-cloud-body,
  .fv-cloud-fallback { transition-duration: 1ms; }
}
</style>
