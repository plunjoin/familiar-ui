<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import LabSection from '../components/LabSection.vue'
import { ImageStudio } from 'familiar-vue/image'
import type {
  ImageGenerationCycleEvent,
  ImageGenerationPreset,
  ImageStudioHandle,
  ImageStudioPhase,
  ImageStudioVariant,
} from 'familiar-vue/image'

const VARIANTS: Array<{ id: ImageStudioVariant; label: string; note: string }> = [
  { id: 'shimmer', label: 'Shimmer', note: 'A 220px tile in a 300px stage: a quiet prism crosses it, the rim catches the light, two blooms drift beneath.' },
  { id: 'generate', label: 'Generate', note: 'Press the pill: glassy masses first, the blur lets go, the grain arrives last, and the count keeps its own time.' },
  { id: 'compare', label: 'Compare', note: 'Drag the line: the knob stays under the finger, the ends bow behind it, and a flick throws it to an edge.' },
  { id: 'melt', label: 'Melt', note: 'Drag the pair apart or together: the two surfaces reach for each other, run molten where they touch, and marble at the seam.' },
  { id: 'generation', label: 'Generation', note: 'The WebGL form: a pixel mosaic generates, dissolves an image out of the cells, holds it and fades back.' },
]

const variant = ref<ImageStudioVariant>('shimmer')
const note = computed(() => VARIANTS.find((item) => item.id === variant.value)?.note ?? '')

const studio = ref<ImageStudioHandle | null>(null)
const phase = ref<ImageStudioPhase>('idle')
const progress = ref(0)
const cyclePhase = ref<ImageGenerationCycleEvent['phase']>('idle')

const speed = ref(50)
const pace = ref(4.5)
const ripple = ref(50)
const corner = ref(20)
const labels = ref(true)
const compare = ref(50)
const overlap = ref(24)
const meltBlur = ref(7)
const meltMix = ref(1)
const meltTuning = computed(() => ({ blur: meltBlur.value, mix: meltMix.value }))
/* Melt reads best with two clearly different surfaces; the other forms keep
 * the tide pair so the before/after comparison stays honest. */
const studioSrc = computed(() => (variant.value === 'melt' ? '/ember.svg' : '/tide.svg'))
const studioBeforeSrc = computed(() => (variant.value === 'melt' ? '/aurora.svg' : '/tide-raw.svg'))
const studioAlt = computed(() =>
  variant.value === 'melt' ? 'Aurora and ember surfaces melting together' : 'Teal waves under a geometric moon',
)

const preset = ref<ImageGenerationPreset>('pixels-organic')
const autoReveal = ref(true)
const images = ['/aurora.svg', '/ember.svg', '/tide.svg']
const generation = computed(() => ({
  preset: preset.value,
  images,
  autoReveal: autoReveal.value,
  revealDelayRange: [1.6, 3] as [number, number],
  revealHoldMs: 2200,
}))

const phaseLabel = computed(() => {
  if (variant.value === 'generate') {
    if (phase.value === 'generating') return `forming ${progress.value}%`
    if (phase.value === 'ready') return 'ready'
    return 'waiting for a press'
  }
  if (variant.value === 'compare') return `${compare.value}% before`
  if (variant.value === 'melt') return `${overlap.value}px overlap`
  if (variant.value === 'generation') {
    if (cyclePhase.value === 'reveal') return 'dissolving in'
    if (cyclePhase.value === 'visible') return 'image visible'
    if (cyclePhase.value === 'hide') return 'fading back'
    return 'generating shader'
  }
  return `shimmer · speed ${speed.value}`
})

const hint = computed(() => {
  if (variant.value === 'shimmer') return 'no button · no picture'
  if (variant.value === 'generate') return 'press Generate'
  if (variant.value === 'compare') return 'drag or flick the line'
  if (variant.value === 'melt') return 'drag the pair'
  return 'WebGL · 7:5'
})

const presets: ImageGenerationPreset[] = ['pixels-organic', 'pixels-mechanic', 'sweep-gradient']

watch(variant, () => {
  phase.value = 'idle'
  progress.value = 0
  cyclePhase.value = 'idle'
})

function onPhase(next: ImageStudioPhase) {
  phase.value = next
  if (next === 'generating') progress.value = 0
}

function onCycle(event: ImageGenerationCycleEvent) {
  cyclePhase.value = event.phase
}

function generate() {
  studio.value?.start()
}

function reset() {
  studio.value?.reset()
}

function reveal() {
  studio.value?.triggerReveal({ hold: 'auto' })
}

function regenerate() {
  studio.value?.triggerRegenerate({ durationMs: 2600, tintFromImage: true })
}
</script>

<template>
  <LabSection
    id="image-studio"
    index="12"
    title="Image Studio"
    package-name="image-studio"
    description="Five image forms in one component: a shimmering placeholder, a generated picture that forms under glass, a draggable before/after comparison, two surfaces that run molten where they touch, and the WebGL generation shader. One palette, one corner, a variant switch."
    source-url="https://github.com"
  >
    <template #stage>
      <div class="studio-stage">
        <div class="studio-meta">
          <span class="studio-dot" aria-hidden="true"></span>
          <span>{{ phaseLabel }}</span>
          <span class="studio-sep">/</span>
          <span>{{ variant }}</span>
        </div>

        <ImageStudio
          ref="studio"
          v-model:compare="compare"
          v-model:overlap="overlap"
          :variant="variant"
          :src="studioSrc"
          :before-src="studioBeforeSrc"
          :alt="studioAlt"
          :speed="speed"
          :pace="pace"
          :ripple="ripple"
          :corner="corner"
          :labels="labels"
          :melt="meltTuning"
          :generation="generation"
          @phase="onPhase"
          @progress="progress = $event"
          @cycle="onCycle"
        />

        <div class="studio-caption">
          <span>{{ hint }}</span>
          <span v-if="variant === 'generation'">{{ preset }}</span>
          <span v-else-if="variant === 'generate'">{{ pace.toFixed(1) }}s · ripple {{ ripple }}</span>
          <span v-else-if="variant === 'compare'">{{ compare }}% before</span>
          <span v-else-if="variant === 'melt'">{{ overlap }}px overlap</span>
          <span v-else>speed {{ speed }}</span>
        </div>
      </div>
    </template>

    <template #controls>
      <p class="panel-label">Image form</p>

      <div class="control">
        <div class="control-head"><span>Variant</span><output>{{ variant }}</output></div>
        <div class="segmented studio-variants" role="group" aria-label="Image variant">
          <button
            v-for="option in VARIANTS"
            :key="option.id"
            type="button"
            :aria-pressed="variant === option.id"
            @click="variant = option.id"
          >
            {{ option.label }}
          </button>
        </div>
      </div>

      <label class="control">
        <span class="control-head"><span>Corner</span><output>{{ corner }}px</output></span>
        <input v-model.number="corner" type="range" min="0" max="40" step="1" aria-label="Corner radius" />
      </label>

      <template v-if="variant === 'shimmer'">
        <label class="control">
          <span class="control-head"><span>Shimmer speed</span><output>{{ speed }}</output></span>
          <input v-model.number="speed" type="range" min="0" max="100" step="5" aria-label="Shimmer speed" />
        </label>
      </template>

      <template v-else-if="variant === 'generate'">
        <label class="control">
          <span class="control-head"><span>Pace</span><output>{{ pace.toFixed(1) }}s</output></span>
          <input v-model.number="pace" type="range" min="2" max="9" step="0.5" aria-label="Generation pace in seconds" />
        </label>
        <label class="control">
          <span class="control-head"><span>Ripple</span><output>{{ ripple }}</output></span>
          <input v-model.number="ripple" type="range" min="0" max="100" step="5" aria-label="Liquid ripple" />
        </label>
        <div class="studio-actions">
          <button type="button" class="image-action" @click="generate">Generate</button>
          <button type="button" class="image-action" @click="reset">Reset</button>
        </div>
      </template>

      <template v-else-if="variant === 'compare'">
        <label class="control">
          <span class="control-head"><span>Compare line</span><output>{{ compare }}%</output></span>
          <input v-model.number="compare" type="range" min="0" max="100" step="1" aria-label="Compare line position" />
        </label>
        <div class="switch-row">
          <span>Before / After tags</span>
          <input v-model="labels" type="checkbox" aria-label="Show Compare tags" />
        </div>
      </template>

      <template v-else-if="variant === 'melt'">
        <label class="control">
          <span class="control-head"><span>Overlap</span><output>{{ overlap }}px</output></span>
          <input v-model.number="overlap" type="range" min="-48" max="80" step="1" aria-label="Melt overlap" />
        </label>
        <label class="control">
          <span class="control-head"><span>Goo blur</span><output>{{ meltBlur }}px</output></span>
          <input v-model.number="meltBlur" type="range" min="2" max="14" step="1" aria-label="Melt blur" />
        </label>
        <label class="control">
          <span class="control-head"><span>Marble</span><output>{{ meltMix.toFixed(2) }}</output></span>
          <input v-model.number="meltMix" type="range" min="0" max="1" step="0.05" aria-label="Melt mix" />
        </label>
      </template>

      <template v-else>
        <div class="control">
          <div class="control-head"><span>Preset</span><output>{{ preset }}</output></div>
          <div class="segmented" role="group" aria-label="Generation preset">
            <button
              v-for="option in presets"
              :key="option"
              type="button"
              :aria-pressed="preset === option"
              @click="preset = option"
            >
              {{ option.replace('pixels-', 'px-').replace('sweep-', '') }}
            </button>
          </div>
        </div>
        <div class="switch-row">
          <span>Auto reveal</span>
          <input v-model="autoReveal" type="checkbox" aria-label="Auto reveal" />
        </div>
        <div class="studio-actions">
          <button type="button" class="image-action" @click="reveal">Reveal</button>
          <button type="button" class="image-action" @click="regenerate">Regenerate</button>
        </div>
      </template>

      <p class="lab-note">{{ note }}</p>
    </template>
  </LabSection>
</template>

<style scoped>
.studio-stage {
  display: flex;
  width: min(100%, 460px);
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
}

.studio-variants {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

/* Five forms: the last one takes the full row instead of leaving a hole. */
.studio-variants button:last-child {
  grid-column: 1 / -1;
}

.studio-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
  color: var(--muted);
  font: 10px/1.4 "SFMono-Regular", Consolas, monospace;
}

.studio-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--accent);
  box-shadow: 0 0 12px var(--accent);
}

.studio-sep {
  color: var(--line-strong);
}

.studio-caption {
  display: flex;
  width: 100%;
  max-width: 360px;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 12px;
  color: var(--muted);
  font: 9px/1.5 "SFMono-Regular", Consolas, monospace;
}

.studio-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 4px;
}

.studio-actions .image-action {
  flex: 1 1 0;
  min-height: 34px;
  padding: 6px 8px;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  background: var(--ground);
  color: var(--muted);
  font: 10px/1.3 "SFMono-Regular", Consolas, monospace;
}

.studio-actions .image-action:hover {
  border-color: var(--line-strong);
  background: var(--surface-2);
  color: var(--ink);
}
</style>
