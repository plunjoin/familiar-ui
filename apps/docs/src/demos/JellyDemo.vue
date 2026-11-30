<script setup lang="ts">
import { computed, ref } from 'vue'
import LabSection from '../components/LabSection.vue'
import { JellySurface } from 'familiar-vue/jelly'

const width = ref(210)
const height = ref(68)
const radius = ref(1)
const ior = ref(1.52)
const thickness = ref(1.45)
const crystal = ref(false)
const gradient = ref(true)
const interactive = ref(true)
const sound = ref(true)
const frosted = ref(false)
const color = ref('#e1306c')
const presses = ref(0)
const tunedEl = ref<InstanceType<typeof JellySurface> | null>(null)

const sunset = '#6214e8,#a818d9,#e1306c,#fd7e14,#ffc800'
const palette = ['#ff6700', '#e1306c', '#18c84b', '#0a6cff', '#1e293b', '#f8fafc']

const tuned = computed(() => ({
  color: color.value,
  gradient: gradient.value ? sunset : '',
  crystal: crystal.value,
  textColor: crystal.value ? '#0f172a' : '#ffffff',
}))

function pick(col: string) {
  color.value = col
  gradient.value = false
  crystal.value = false
}
</script>

<template>
  <LabSection
    id="jelly"
    index="18"
    title="Jelly Surface"
    package-name="jelly"
    description="A parametric 3D acrylic-jelly material: a clear transmissive slab under a PMREM studio softbox, or an analytic frosted SDF finish with a soft-diffused pigment body and bevel caustic — all instances on one shared WebGL context."
    source-url="https://github.com"
  >
    <template #stage>
      <div class="jelly-stage">
        <div class="jelly-tuned">
          <JellySurface
            ref="tunedEl"
            :sound="sound"
            :finish="frosted ? 'frosted' : 'clear'"
            v-bind="tuned"
            :width="width"
            :height="height"
            :radius="radius"
            :ior="ior"
            :thickness="thickness"
            :interactive="interactive"
            icon="sparkles"
            label="Press the slab"
            @press="presses += 1"
          />
          <p class="jelly-caption">
            {{ width }} × {{ height }} · r {{ radius.toFixed(2) }} · n {{ ior.toFixed(2) }} ·
            {{ frosted ? 'frosted' : 'clear' }} · pressed {{ presses }}×
          </p>
        </div>

        <div class="jelly-row">
          <JellySurface
            :sound="sound"
            :width="210"
            :height="68"
            :radius="1"
            :gradient="sunset"
            icon="sparkles"
            label="Generate with AI"
            @press="presses += 1"
          />

          <JellySurface
            :sound="sound"
            :width="210"
            :height="68"
            :radius="1"
            color="#1e293b"
            text-color="#fde047"
            icon="bolt"
            label="Fast render PRO"
            @press="presses += 1"
          />

          <JellySurface
            :sound="sound"
            :width="94"
            :height="94"
            :radius="1"
            crystal
            icon="play"
            aria-label="Play preview"
            @press="presses += 1"
          />

          <JellySurface
            :sound="sound"
            :width="94"
            :height="94"
            :radius="0.18"
            color="#ff6700"
            icon="mi"
            aria-label="Mi home"
            @press="presses += 1"
          />
        </div>

        <div class="jelly-row">
          <JellySurface
            :sound="sound"
            :width="96"
            :height="96"
            :radius="0.46"
            color="#18c84b"
            icon="wechat"
            aria-label="WeChat"
            @press="presses += 1"
          />

          <JellySurface
            :sound="sound"
            :width="96"
            :height="96"
            :radius="1"
            color="#e60012"
            text-color="#fde047"
            icon="music"
            aria-label="Music"
            @press="presses += 1"
          />

          <JellySurface
            :sound="sound"
            :width="96"
            :height="96"
            :radius="1"
            crystal
            text-color="#0f172a"
            icon="nike"
            aria-label="Nike"
            @press="presses += 1"
          />

          <JellySurface
            :sound="sound"
            :width="96"
            :height="96"
            :radius="0.46"
            color="#0a6cff"
            icon="ins"
            aria-label="Instagram"
            @press="presses += 1"
          />
        </div>

        <div class="jelly-caption">finish="frosted" · soft diffused pigment, bevel caustic and rim tubes</div>

        <div class="jelly-row">
          <JellySurface
            :sound="sound"
            :width="104"
            :height="104"
            :radius="0.18"
            color="#ff6700"
            icon="mi"
            finish="frosted"
            aria-label="Frosted Xiaomi orange"
            @press="presses += 1"
          />

          <JellySurface
            :sound="sound"
            :width="104"
            :height="104"
            :radius="0.46"
            color="#18c84b"
            icon="wechat"
            finish="frosted"
            aria-label="Frosted WeChat green"
            @press="presses += 1"
          />

          <JellySurface
            :sound="sound"
            :width="106"
            :height="106"
            :radius="1"
            color="#e60012"
            text-color="#fde047"
            icon="music"
            finish="frosted"
            aria-label="Frosted NetEase red"
            @press="presses += 1"
          />

          <JellySurface
            :sound="sound"
            :width="106"
            :height="106"
            :radius="1"
            crystal
            text-color="#0f172a"
            icon="nike"
            finish="frosted"
            aria-label="Frosted crystal"
            @press="presses += 1"
          />
        </div>

        <div class="jelly-row jelly-badges">
          <JellySurface
            :sound="sound"
            :width="116"
            :height="46"
            :radius="1"
            color="#f43f5e"
            icon="heart"
            label="99+ likes"
            @press="presses += 1"
          />

          <JellySurface
            :sound="sound"
            :width="128"
            :height="46"
            :radius="1"
            color="#111827"
            text-color="#fde047"
            icon="sparkles"
            label="SVIP member"
            @press="presses += 1"
          />

          <JellySurface
            :sound="sound"
            :width="134"
            :height="46"
            :radius="1"
            crystal
            text-color="#0f172a"
            icon="bell"
            label="3 new"
            @press="presses += 1"
          />
        </div>

        <JellySurface
          :sound="sound"
          :width="360"
          :height="102"
          :radius="0.38"
          color="#0f172a"
          gradient="#1e1b4b,#312e81,#4338ca,#0ea5e9"
          @press="presses += 1"
        >
          <div class="jelly-banner">
            <span class="jelly-banner-icon" aria-hidden="true">◈</span>
            <span class="jelly-banner-copy">
              <strong>AirPods Pro connected</strong>
              <small>98% battery · press the banner to feel the rebound</small>
            </span>
            <span class="jelly-banner-cta">Settings</span>
          </div>
        </JellySurface>

        <p class="jelly-hint">
          Hover to lift · press to squash and hear the 220→115 / 240→520 Hz click · the internal
          button keeps the focus ring
        </p>
      </div>
    </template>

    <template #controls>
      <p class="panel-label">Parametric controls</p>

      <label class="control">
        <span class="control-head"><span>Width</span><output>{{ width }}px</output></span>
        <input v-model.number="width" type="range" min="120" max="340" step="2" />
      </label>

      <label class="control">
        <span class="control-head"><span>Height</span><output>{{ height }}px</output></span>
        <input v-model.number="height" type="range" min="44" max="140" step="2" />
      </label>

      <label class="control">
        <span class="control-head"><span>Radius</span><output>{{ radius.toFixed(2) }}</output></span>
        <input v-model.number="radius" type="range" min="0.06" max="1" step="0.02" />
      </label>

      <label class="control">
        <span class="control-head"><span>Index of refraction</span><output>{{ ior.toFixed(2) }}</output></span>
        <input v-model.number="ior" type="range" min="1.1" max="2.2" step="0.02" />
      </label>

      <label class="control">
        <span class="control-head"><span>Thickness</span><output>{{ thickness.toFixed(2) }}</output></span>
        <input v-model.number="thickness" type="range" min="0.3" max="2.6" step="0.05" />
      </label>

      <div class="control">
        <span class="control-head"><span>Body</span></span>
        <div class="jelly-swatches">
          <button
            v-for="col in palette"
            :key="col"
            type="button"
            class="jelly-swatch"
            :style="{ background: col }"
            :aria-label="`Body colour ${col}`"
            :aria-pressed="!gradient && !crystal && color === col"
            @click="pick(col)"
          ></button>
        </div>
      </div>

      <div class="switch-row">
        <span>Sunset gradient</span>
        <input v-model="gradient" type="checkbox" aria-label="Sunset gradient" />
      </div>
      <div class="switch-row">
        <span>Crystal</span>
        <input v-model="crystal" type="checkbox" aria-label="Crystal" />
      </div>
      <div class="switch-row">
        <span>Pointer play</span>
        <input v-model="interactive" type="checkbox" aria-label="Pointer play" />
      </div>
      <div class="switch-row">
        <span>Tactile sound</span>
        <input v-model="sound" type="checkbox" aria-label="Tactile sound" />
      </div>
      <div class="switch-row">
        <span>Frosted finish</span>
        <input v-model="frosted" type="checkbox" aria-label="Frosted finish" />
      </div>

      <button type="button" class="jelly-pulse" @click="tunedEl?.pulse()">Trigger pulse()</button>

      <p class="lab-note">
        Every surface renders through one shared WebGL renderer; each instance mirrors its own
        padded viewport into a local canvas so the material respects the component's stacking and
        clipping. <code>finish="clear"</code> is the physical transmissive slab;
        <code>finish="frosted"</code> is an analytic SDF finish with a soft-diffused pigment body,
        internal caustic rim and studio rim tubes. The DOM overlay stays real, so the internal
        <code>button</code> keeps focus and keyboard activation.
      </p>
    </template>
  </LabSection>
</template>

<style scoped>
.jelly-stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 28px;
}

.jelly-tuned {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.jelly-caption,
.jelly-hint {
  margin: 0;
  color: var(--muted);
  font: 10px/1.5 'SFMono-Regular', Consolas, monospace;
  letter-spacing: 0.2px;
  text-align: center;
}

.jelly-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 20px;
}

.jelly-badges {
  gap: 14px;
}

.jelly-banner {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  text-align: left;
}

.jelly-banner-icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 44px;
  height: 44px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.2);
  font-size: 20px;
}

.jelly-banner-copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.jelly-banner-copy strong {
  font-size: 13px;
  font-weight: 800;
  letter-spacing: 0.01em;
}

.jelly-banner-copy small {
  color: inherit;
  font-size: 11px;
  opacity: 0.84;
}

.jelly-banner-cta {
  flex: none;
  padding: 5px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.22);
  font-size: 11px;
  font-weight: 700;
}

.jelly-swatches {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 4px;
}

.jelly-swatch {
  width: 26px;
  height: 26px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  border-radius: 50%;
  cursor: pointer;
  transition:
    transform 140ms ease,
    box-shadow 140ms ease;
}

.jelly-swatch:hover {
  transform: scale(1.1);
}

.jelly-swatch[aria-pressed='true'] {
  box-shadow:
    0 0 0 2px var(--color-canvas),
    0 0 0 4px var(--accent);
}

.jelly-pulse {
  width: 100%;
  padding: 9px 12px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--surface-2);
  color: var(--text);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.jelly-pulse:hover {
  border-color: var(--accent);
}

@media (max-width: 540px) {
  .jelly-row {
    gap: 14px;
  }
}
</style>
