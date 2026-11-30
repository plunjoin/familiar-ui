<script setup lang="ts">
import { ref } from 'vue'
import LabSection from '../components/LabSection.vue'
import { ThinkingOrb } from 'familiar-vue/orbs'
import type { OrbSize, OrbState } from 'familiar-vue/orbs'

const states: Array<{ id: OrbState; label: string; note: string }> = [
  { id: 'working', label: 'Working', note: 'tilted orbits' },
  { id: 'searching', label: 'Searching', note: 'scan meridian' },
  { id: 'solving', label: 'Solving', note: 'scramble → solved' },
  { id: 'listening', label: 'Listening', note: 'waveform rings' },
  { id: 'connecting', label: 'Connecting', note: 'constellation' },
  { id: 'weaving', label: 'Weaving', note: 'three-strand plait' },
  { id: 'composing', label: 'Composing', note: 'undulating sash' },
  { id: 'breathing', label: 'Breathing', note: 'morphing ring' },
  { id: 'shaping', label: 'Shaping', note: 'circle → triangle → square' }
]

const size = ref<OrbSize>(64)
const speed = ref(1)
const dots = ref(1)
const paused = ref(false)

const sizes: OrbSize[] = [64, 32, 20]
</script>

<template>
  <LabSection
    id="orbs"
    index="01"
    title="Thinking Orbs"
    package-name="thinking-orbs"
    description="Nine dotted canvas states for agent UIs. Every orb shares one clock, pauses offscreen, follows the page theme live and renders a representative still frame under reduced motion."
    source-url="https://github.com/tree/main/packages/thinking-orbs"
  >
    <template #stage>
      <div class="orb-board" :data-size="size">
        <div v-for="state in states" :key="state.id" class="orb-cell">
          <ThinkingOrb
            :state="state.id"
            :size="size"
            :speed="speed"
            :dots="dots"
            :paused="paused"
          />
          <span class="orb-label">{{ state.label }}</span>
          <span class="orb-note">{{ state.note }}</span>
        </div>
      </div>
    </template>

    <template #controls>
      <p class="panel-label">Orb controls</p>

      <div class="control">
        <div class="control-head"><span>Size preset</span><output>{{ size }}px</output></div>
        <div class="segmented" role="group" aria-label="Orb size">
          <button
            v-for="option in sizes"
            :key="option"
            type="button"
            :aria-pressed="size === option"
            @click="size = option"
          >
            {{ option }}
          </button>
        </div>
      </div>

      <label class="control">
        <span class="control-head"><span>Speed</span><output>{{ speed.toFixed(2) }}×</output></span>
        <input v-model.number="speed" type="range" min="0.25" max="2" step="0.05" />
      </label>

      <label class="control">
        <span class="control-head"><span>Density</span><output>{{ dots.toFixed(2) }}×</output></span>
        <input v-model.number="dots" type="range" min="0.4" max="1.8" step="0.05" />
      </label>

      <div class="switch-row">
        <span>Pause all</span>
        <input v-model="paused" type="checkbox" aria-label="Pause all orbs" />
      </div>

      <p class="lab-note">
        Sizes 64 and 20 are hand-tuned designs; 32 interpolates between them. All nine
        orbs pause while the section is offscreen, so the idle cost stays near zero.
      </p>
    </template>
  </LabSection>
</template>

<style scoped>
.orb-board {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  width: min(100%, 640px);
}

.orb-cell {
  display: flex;
  min-height: 116px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  padding: 14px 8px;
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: color-mix(in srgb, var(--surface-2) 62%, transparent);
}

.orb-board[data-size="20"] .orb-cell {
  min-height: 84px;
}

.orb-label {
  margin-top: 8px;
  color: var(--ink);
  font-size: 11px;
  font-weight: 500;
}

.orb-note {
  color: var(--muted);
  font: 9px/1.35 "SFMono-Regular", Consolas, monospace;
  text-align: center;
}

@media (max-width: 620px) {
  .orb-board {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 380px) {
  .orb-board {
    grid-template-columns: 1fr;
  }
  .orb-cell {
    min-height: 88px;
  }
}
</style>
