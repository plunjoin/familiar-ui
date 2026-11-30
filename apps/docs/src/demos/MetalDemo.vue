<script setup lang="ts">
import { computed, ref } from 'vue'
import LabSection from '../components/LabSection.vue'
import { MetalBadge, MetalFx, MetalText } from 'familiar-vue/metal'
import type { MetalFxPreset, MetalFxReflectionTarget } from 'familiar-vue/metal'

defineProps<{ theme: 'dark' | 'light' }>()

const preset = ref<MetalFxPreset>('chromatic')
const strength = ref(1)
const glowGain = ref(1)
const paused = ref(false)
const disableGlow = ref(false)
const innerShadow = ref(true)
const clicks = ref(0)

const presets: MetalFxPreset[] = ['chromatic', 'silver', 'gold']

// ── Proximity reflection ──────────────────────────────────────────────────
// The circle anchor below mirrors its liquid metal onto a neighbouring surface
// in dark mode. `surfaceEl` is a plain template ref; the computed re-emits a
// fresh target array once the element exists, so the MetalFx watch re-syncs.
const surfaceEl = ref<HTMLElement | null>(null)
const reflectionTargets = computed<MetalFxReflectionTarget[]>(() =>
  surfaceEl.value ? [{ ref: surfaceEl, strength: 1 }] : []
)
</script>

<template>
  <LabSection
    id="metal"
    index="04"
    title="Liquid Metal"
    package-name="metal-fx"
    description="A WebGL liquid-metal shader wrapped around real controls. Button rings, circular icons, metal-filled text and a badge share one offscreen GL canvas while the wrapped DOM stays crisp and interactive."
    source-url="https://github.com/tree/main/packages/metal-fx"
  >
    <template #stage>
      <div class="metal-stage">
        <div class="metal-word-row">
          <MetalText
            font="600 46px/1 Inter, sans-serif"
            color="#777777"
            text="LIQUID"
            :theme="theme"
            :strength="strength"
            :glow-gain="glowGain"
            :inner-shadow="innerShadow ? undefined : null"
          />
          <MetalBadge text="NEW" :theme="theme" :scale="1.15" :strength="strength" />
        </div>

        <div class="metal-row">
          <MetalFx
            variant="button"
            :preset="preset"
            :theme="theme"
            :strength="strength"
            :glow-gain="glowGain"
            :paused="paused"
            :disable-glow="disableGlow"
            :inner-shadow="innerShadow"
            style="border-radius: 999px"
          >
            <button type="button" class="metal-cta" @click="clicks += 1">
              Get started
              <span aria-hidden="true">→</span>
            </button>
          </MetalFx>

          <MetalFx
            variant="circle"
            :preset="preset"
            :theme="theme"
            :strength="strength"
            :glow-gain="glowGain"
            :paused="paused"
            :disable-glow="disableGlow"
            :inner-shadow="innerShadow"
            style="border-radius: 999px"
          >
            <button type="button" class="metal-round" aria-label="Send" @click="clicks += 1">
              ↑
            </button>
          </MetalFx>
        </div>

        <div class="metal-reflect">
          <div class="metal-reflect-row">
            <MetalFx
              variant="circle"
              :preset="preset"
              :theme="theme"
              :strength="strength"
              :glow-gain="glowGain"
              :paused="paused"
              :disable-glow="disableGlow"
              :inner-shadow="innerShadow"
              :reflection-targets="reflectionTargets"
              style="border-radius: 999px"
            >
              <button type="button" class="metal-round" aria-label="Reflection anchor" @click="clicks += 1">
                ◈
              </button>
            </MetalFx>

            <div ref="surfaceEl" class="metal-surface" aria-hidden="true">
              <span class="metal-surface-tag">surface</span>
            </div>
          </div>
          <p class="metal-hint">
            proximity reflection · dark mode only — the ring mirrors onto the neighbouring card
          </p>
        </div>

        <p class="metal-count">
          wrapped DOM stays clickable · <strong>{{ clicks }}</strong> click{{ clicks === 1 ? '' : 's' }}
        </p>
      </div>
    </template>

    <template #controls>
      <p class="panel-label">Metal controls</p>

      <div class="control">
        <div class="control-head"><span>Shot</span><output>{{ preset }}</output></div>
        <div class="segmented" role="group" aria-label="Metal preset">
          <button
            v-for="option in presets"
            :key="option"
            type="button"
            :aria-pressed="preset === option"
            @click="preset = option"
          >
            {{ option }}
          </button>
        </div>
      </div>

      <label class="control">
        <span class="control-head"><span>Strength</span><output>{{ strength.toFixed(2) }}</output></span>
        <input v-model.number="strength" type="range" min="0" max="1" step="0.01" />
      </label>

      <label class="control">
        <span class="control-head"><span>Glow gain</span><output>{{ glowGain.toFixed(2) }}</output></span>
        <input v-model.number="glowGain" type="range" min="0" max="2" step="0.01" />
      </label>

      <div class="switch-row">
        <span>Halo glow</span>
        <input v-model="disableGlow" type="checkbox" aria-label="Disable glow" />
      </div>
      <div class="switch-row">
        <span>Inner rim</span>
        <input v-model="innerShadow" type="checkbox" aria-label="Inner rim" />
      </div>
      <div class="switch-row">
        <span>Freeze buttons</span>
        <input v-model="paused" type="checkbox" aria-label="Pause button shader" />
      </div>

      <p class="lab-note">
        The shader ring is punched out around the wrapped child; every overlay is
        pointer-events: none, so focus rings and click handlers keep working on the
        real button.
      </p>
    </template>
  </LabSection>
</template>

<style scoped>
.metal-stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 34px;
}

.metal-word-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 16px;
}

.metal-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 20px;
}

.metal-cta {
  display: inline-flex;
  align-items: center;
  gap: 14px;
  padding: 15px 26px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: -0.2px;
  cursor: pointer;
}

.metal-cta span {
  color: var(--muted);
  transition: transform 160ms ease;
}

.metal-cta:hover span {
  transform: translateX(3px);
}

.metal-round {
  display: grid;
  width: 52px;
  height: 52px;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: inherit;
  font-size: 20px;
  cursor: pointer;
}

.metal-count {
  margin: 0;
  color: var(--muted);
  font: 10px/1.5 "SFMono-Regular", Consolas, monospace;
}

.metal-reflect {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
}

.metal-reflect-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 18px;
}

.metal-surface {
  position: relative;
  display: flex;
  align-items: center;
  width: 132px;
  height: 56px;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--surface);
}

.metal-surface-tag {
  position: absolute;
  right: 12px;
  color: var(--muted);
  font: 500 10px/1 "SFMono-Regular", Consolas, monospace;
  letter-spacing: 0.6px;
  text-transform: uppercase;
}

.metal-hint {
  margin: 0;
  color: var(--muted);
  font: 10px/1.5 "SFMono-Regular", Consolas, monospace;
  text-align: center;
}

.metal-count strong {
  color: var(--ink);
  font-weight: 500;
}

@media (max-width: 540px) {
  .metal-word-row :deep(span) {
    font-size: 34px !important;
  }
}
</style>
