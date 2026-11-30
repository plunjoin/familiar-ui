<script setup lang="ts">
import { computed, ref } from 'vue'
import LabSection from '../components/LabSection.vue'
import { ExpressiveSlider } from 'familiar-vue/sliders'
import type { SliderMode } from 'familiar-vue/sliders'
import { theme } from '../composables/theme'

const MODES: Array<{ id: SliderMode; label: string; note: string }> = [
  { id: 'elastic', label: 'Elastic', note: 'Pull past an end — the whole pill stretches and springs back.' },
  { id: 'slosh', label: 'Slosh', note: 'The handle stays rigid; the liquid fill lags, leans and coasts.' },
  { id: 'wake', label: 'Wake', note: 'Drag fast — the bars you sweep past spring up behind the hand.' },
  { id: 'liquid', label: 'Liquid', note: 'The thumb is its own liquid: it lags, stretches and trails a droplet.' },
]

const mode = ref<SliderMode>('elastic')
const modeNote = computed(() => MODES.find(item => item.id === mode.value)?.note ?? '')
const value = ref(62)

// The docs have their own light/dark tokens; pass them through explicitly so
// a demo in one theme never borrows the other theme's ink and slab.
const palette = computed(() => theme.value === 'light'
  ? { ink: '#1c1c1e', slab: '#fbfaf7', accent: '#3f7226' }
  : { ink: '#f2f2ef', slab: '#242529', accent: '#b8e986' },
)

const stretch = ref(50)
const bounce = ref(50)
const viscosity = ref(15)
const momentum = ref(55)
const tilt = ref(45)
const bars = ref(36)
const wake = ref(60)
const liquidSpringiness = ref(0.5)
const liquidTrail = ref(0.575)

const liquid = computed(() => ({
  springiness: liquidSpringiness.value,
  trail: liquidTrail.value,
  // Leave `fill` unset so the component derives a well tone from the palette;
  // a slab-coloured silhouette would be invisible on the matching stage.
  shadow: '0 2px 6px rgba(0, 0, 0, 0.05), 0 4px 42px rgba(0, 0, 0, 0.24), 0 0 0 1px rgba(0, 0, 0, 0.06)',
}))
</script>

<template>
  <LabSection
    id="sliders"
    index="07"
    title="Expressive Slider"
    package-name="expressive-slider"
    description="Elastic, Slosh, Wake and Liquid are four readings of one value. Switch modes, drag or use the arrow keys — the same control stays accessible throughout."
    source-url="https://github.com"
  >
    <template #stage>
      <div class="slider-stage">
        <ExpressiveSlider
          v-model="value"
          class="slider-demo"
          :mode="mode"
          :palette="palette"
          :stretch="stretch"
          :bounce="bounce"
          :viscosity="viscosity"
          :momentum="momentum"
          :tilt="tilt"
          :bars="bars"
          :wake="wake"
          :liquid="liquid"
          label="Opacity"
        />
        <p class="slider-note">{{ modeNote }}</p>
      </div>
    </template>

    <template #controls>
      <p class="panel-label">Slider controls</p>

      <div class="control">
        <div class="control-head"><span>Mode</span><output>{{ mode }}</output></div>
        <div class="segmented" role="group" aria-label="Slider mode">
          <button
            v-for="option in MODES"
            :key="option.id"
            type="button"
            :aria-pressed="mode === option.id"
            @click="mode = option.id"
          >
            {{ option.label }}
          </button>
        </div>
      </div>

      <label class="control">
        <span class="control-head"><span>Value</span><output>{{ value }}%</output></span>
        <input v-model.number="value" type="range" min="0" max="100" step="1" aria-label="Demo slider value" />
      </label>

      <template v-if="mode === 'elastic'">
        <label class="control">
          <span class="control-head"><span>Stretch</span><output>{{ stretch }}</output></span>
          <input v-model.number="stretch" type="range" min="0" max="100" step="1" aria-label="Elastic stretch" />
        </label>
        <label class="control">
          <span class="control-head"><span>Bounce</span><output>{{ bounce }}</output></span>
          <input v-model.number="bounce" type="range" min="0" max="100" step="1" aria-label="Elastic bounce" />
        </label>
      </template>

      <template v-else-if="mode === 'slosh'">
        <label class="control">
          <span class="control-head"><span>Viscosity</span><output>{{ viscosity }}</output></span>
          <input v-model.number="viscosity" type="range" min="0" max="100" step="1" aria-label="Slosh viscosity" />
        </label>
        <label class="control">
          <span class="control-head"><span>Momentum</span><output>{{ momentum }}</output></span>
          <input v-model.number="momentum" type="range" min="0" max="100" step="1" aria-label="Slosh momentum" />
        </label>
        <label class="control">
          <span class="control-head"><span>Tilt</span><output>{{ tilt }}</output></span>
          <input v-model.number="tilt" type="range" min="0" max="100" step="1" aria-label="Slosh tilt" />
        </label>
      </template>

      <template v-else-if="mode === 'wake'">
        <label class="control">
          <span class="control-head"><span>Bars</span><output>{{ bars }}</output></span>
          <input v-model.number="bars" type="range" min="12" max="64" step="1" aria-label="Wake bar count" />
        </label>
        <label class="control">
          <span class="control-head"><span>Wake</span><output>{{ wake }}</output></span>
          <input v-model.number="wake" type="range" min="0" max="100" step="1" aria-label="Wake height" />
        </label>
      </template>

      <template v-else>
        <label class="control">
          <span class="control-head"><span>Springiness</span><output>{{ liquidSpringiness.toFixed(2) }}</output></span>
          <input v-model.number="liquidSpringiness" type="range" min="0" max="1" step="0.01" aria-label="Liquid springiness" />
        </label>
        <label class="control">
          <span class="control-head"><span>Trail</span><output>{{ liquidTrail.toFixed(3) }}</output></span>
          <input v-model.number="liquidTrail" type="range" min="0" max="1" step="0.005" aria-label="Liquid trail" />
        </label>
      </template>

      <p class="lab-note">
        One ARIA slider and one value store drive all four modes. Arrow keys step,
        Shift takes a bigger step, Home and End jump, and reduced-motion settles
        the liquid, the wake and the coast immediately.
      </p>
    </template>
  </LabSection>
</template>

<style scoped>
.slider-stage {
  display: flex;
  min-width: 320px;
  flex-direction: column;
  align-items: center;
  gap: 34px;
}

.slider-demo {
  max-width: 100%;
}

.slider-note {
  max-width: 420px;
  margin: 0;
  color: var(--muted);
  font: 11px/1.5 var(--font-mono);
  text-align: center;
}
</style>
