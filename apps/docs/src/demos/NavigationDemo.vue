<script setup lang="ts">
import { computed, ref } from 'vue'
import LabSection from '../components/LabSection.vue'
import { NavigationBar, defaultNavigationItems } from 'familiar-vue/navigation'
import type { NavigationAxis, NavigationChange, NavigationItem, NavigationMode } from 'familiar-vue/navigation'

const modes: Array<{ id: NavigationMode; label: string; note: string }> = [
  { id: 'stretch', label: 'Icon bar', note: 'the selection pill dilates across the old and new slots' },
  { id: 'jelly', label: 'Jelly tabs', note: 'four springs swell the chosen pill and nudge its neighbours' },
  { id: 'expand', label: 'Tab bar', note: 'a measured tile slides under the label as it opens' },
  { id: 'dock', label: 'Magnifying dock', note: 'glyphs swell toward the pointer, and the dot sprints to the chosen tab' },
]

const mode = ref<NavigationMode>('stretch')
const note = computed(() => modes.find((entry) => entry.id === mode.value)?.note ?? '')
const items = computed<NavigationItem[]>(() => defaultNavigationItems(mode.value))
const selected = ref(mode.value === 'jelly' ? '1×' : 'home')
const change = ref('—')

const dilate = ref(100)
const bounce = ref(50)
const speed = ref(50)
const corner = ref(20)
const axis = ref<NavigationAxis>('row')
const wobble = ref(67)
const magnify = ref(1.32)
const spread = ref(2)
const lift = ref(8)
const tooltips = ref(true)
const surface = ref<'auto' | 'glass' | 'flat'>('auto')

function setMode(next: NavigationMode) {
  if (next === mode.value) return
  mode.value = next
  selected.value = defaultNavigationItems(next)[next === 'jelly' ? 1 : 0].id ?? ''
  change.value = '—'
}
function onChange(event: NavigationChange) {
  change.value = `${event.item.label} · ${event.index}`
}
</script>

<template>
  <LabSection
    id="navigation"
    index="07"
    title="Navigation Bar"
    package-name="navigation-bar"
    description="Four Pro navigation blocks merged into one component. Switch modes to see the same selection API wear a stretching pill, jelly faces, an expanding tile, or a magnifying glass dock."
    source-url="https://github.com"
  >
    <template #stage>
      <div class="nav-stage" :class="`is-${mode}`">
        <NavigationBar
          v-model="selected"
          :mode="mode"
          :items="items"
          :dilate="dilate"
          :bounce="bounce"
          :speed="speed"
          :corner="corner"
          :axis="axis"
          :wobble="wobble"
          :magnify="magnify"
          :spread="spread"
          :lift="lift"
          :tooltips="tooltips"
          :surface="surface"
          aria-label="Adaptive navigation demo"
          @change="onChange"
        />
      </div>
      <p class="nav-state">Selected: {{ selected }} <span>Last change: {{ change }}</span></p>
    </template>

    <template #controls>
      <p class="panel-label">Navigation controls</p>
      <div class="control">
        <div class="control-head"><span>Mode</span><output>{{ mode }}</output></div>
        <div class="segmented modes" role="group" aria-label="Navigation mode">
          <button
            v-for="option in modes"
            :key="option.id"
            type="button"
            :aria-pressed="mode === option.id"
            @click="setMode(option.id)"
          >{{ option.label }}</button>
        </div>
        <p class="nav-note">{{ note }}</p>
      </div>

      <div class="control">
        <div class="control-head"><span>Surface</span><output>{{ surface }}</output></div>
        <div class="segmented" role="group" aria-label="Surface material">
          <button v-for="option in (['auto', 'glass', 'flat'] as const)" :key="option" type="button" :aria-pressed="surface === option" @click="surface = option">{{ option }}</button>
        </div>
      </div>

      <template v-if="mode === 'stretch'">
        <label class="control">
          <span class="control-head"><span>Dilate</span><output>{{ dilate }}</output></span>
          <input v-model.number="dilate" type="range" min="0" max="100" step="1" />
        </label>
        <label class="control">
          <span class="control-head"><span>Bounce</span><output>{{ bounce }}</output></span>
          <input v-model.number="bounce" type="range" min="0" max="100" step="1" />
        </label>
        <label class="control">
          <span class="control-head"><span>Speed</span><output>{{ speed }}</output></span>
          <input v-model.number="speed" type="range" min="0" max="100" step="1" />
        </label>
        <div class="control">
          <span class="control-head"><span>Axis</span></span>
          <div class="segmented" role="group" aria-label="Bar axis">
            <button v-for="option in (['row', 'column'] as const)" :key="option" type="button" :aria-pressed="axis === option" @click="axis = option">{{ option }}</button>
          </div>
        </div>
        <label class="control">
          <span class="control-head"><span>Corner</span><output>{{ corner }}px</output></span>
          <input v-model.number="corner" type="range" min="0" max="30" step="1" />
        </label>
      </template>

      <template v-else-if="mode === 'jelly'">
        <label class="control">
          <span class="control-head"><span>Wobble</span><output>{{ wobble }}</output></span>
          <input v-model.number="wobble" type="range" min="0" max="100" step="1" />
        </label>
      </template>

      <template v-else-if="mode === 'expand'">
        <label class="control">
          <span class="control-head"><span>Bounce</span><output>{{ bounce }}</output></span>
          <input v-model.number="bounce" type="range" min="0" max="100" step="5" />
        </label>
        <label class="control">
          <span class="control-head"><span>Corner</span><output>{{ corner }}px</output></span>
          <input v-model.number="corner" type="range" min="4" max="25" step="1" />
        </label>
      </template>

      <template v-else>
        <label class="control">
          <span class="control-head"><span>Magnify</span><output>{{ magnify.toFixed(2) }}×</output></span>
          <input v-model.number="magnify" type="range" min="1" max="1.8" step="0.02" />
        </label>
        <label class="control">
          <span class="control-head"><span>Spread</span><output>{{ spread }}</output></span>
          <input v-model.number="spread" type="range" min="0" max="4" step="1" />
        </label>
        <label class="control">
          <span class="control-head"><span>Lift</span><output>{{ lift }}px</output></span>
          <input v-model.number="lift" type="range" min="0" max="20" step="1" />
        </label>
        <div class="switch-row">
          <span>Tooltips</span>
          <input v-model="tooltips" type="checkbox" aria-label="Show dock tooltips" />
        </div>
      </template>
    </template>
  </LabSection>
</template>

<style scoped>
.nav-stage {
  display: flex;
  min-height: 300px;
  align-items: center;
  justify-content: center;
  padding: 32px;
  border-radius: 18px;
  background:
    radial-gradient(circle at 34% 28%, color-mix(in srgb, var(--accent) 12%, transparent), transparent 44%),
    linear-gradient(135deg, var(--surface-2), var(--surface-sunken));
}
.nav-stage.is-jelly { min-height: 260px; }
.nav-state {
  display: flex;
  gap: 20px;
  justify-content: center;
  margin: 10px 0 0;
  color: var(--muted);
  font: 11px/1.4 var(--font-mono);
}
.nav-note { margin: 8px 0 0; color: var(--muted); font-size: 12px; line-height: 1.45; }
.modes { display: grid; grid-template-columns: 1fr 1fr; }
</style>
