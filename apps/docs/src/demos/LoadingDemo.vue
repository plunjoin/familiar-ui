<script setup lang="ts">
import { computed, ref } from 'vue'
import LabSection from '../components/LabSection.vue'
import { BreathingRing, CloudLoading, Loading } from 'familiar-vue/loading'

const PROGRESS_STEPS = 24

/* ── Plain spinner ─────────────────────────────────────────────────────── */
const progress = ref(62)
const clamped = computed(() => Math.min(100, Math.max(0, Math.round(progress.value))))

/* ── Breathing ring around controls ────────────────────────────────────── */
const ringOn = ref(true)
const rhythm = ref(2.6)

/* ── Cloud loading inside the stage card ───────────────────────────────── */
const inlineBusy = ref(false)
const inlineProgress = ref<number | null>(null)
let inlineTimer = 0
let tickTimer = 0

function runInline() {
  if (inlineBusy.value) return
  inlineBusy.value = true
  inlineProgress.value = 0
  let step = 0
  tickTimer = window.setInterval(() => {
    step += 1
    inlineProgress.value = Math.min(100, Math.round((step / PROGRESS_STEPS) * 100))
    if (step >= PROGRESS_STEPS) window.clearInterval(tickTimer)
  }, 120)
  inlineTimer = window.setTimeout(() => {
    inlineBusy.value = false
  }, PROGRESS_STEPS * 120 + 3000)
}

/* ── Cloud loading over the whole page ─────────────────────────────────── */
const pageBusy = ref(false)
let pageTimer = 0
const lastDissipated = ref('—')

function runPage() {
  if (pageBusy.value) return
  pageBusy.value = true
  pageTimer = window.setTimeout(() => {
    pageBusy.value = false
  }, 3000)
}

function onDissipated() {
  lastDissipated.value = new Date().toLocaleTimeString()
}
</script>

<template>
  <LabSection
    id="loading"
    index="16"
    title="Loading"
    package-name="loading"
    description="Three ways to wait: a spinner for inline loading, a breathing light band that laps the border of a button or input, and a full-screen overlay where procedural clouds gather from every edge until the page is completely fogged — then evaporate the moment the work ends. The fog tints itself to the page background, so it melts into light and dark alike."
    source-url="https://github.com"
  >
    <template #stage>
      <div class="cl-stage">
        <div class="cl-spinners">
          <Loading size="sm" label="Small" />
          <Loading size="md" label="Medium" />
          <Loading size="lg" label="Large" />
          <Loading size="md" label="Uploading" :progress="clamped" />
          <label class="cl-progress">
            <span>progress</span>
            <input v-model.number="progress" type="range" min="0" max="100" step="1" aria-label="Spinner progress" />
            <output>{{ clamped }}%</output>
          </label>
        </div>

        <div class="cl-rings">
          <div class="cl-ring-row">
            <BreathingRing :active="ringOn" :speed="rhythm" :duration="rhythm" radius="999px">
              <button type="button" class="cl-button">Join waitlist</button>
            </BreathingRing>

            <BreathingRing :active="ringOn" color="#8ee6c0" :speed="rhythm" :duration="rhythm">
              <input class="cl-input" type="search" placeholder="Search projects" aria-label="Search projects" />
            </BreathingRing>

            <BreathingRing :active="ringOn" color="#ffb36b" :speed="rhythm" :duration="rhythm" radius="12px">
              <button type="button" class="cl-button">Save changes</button>
            </BreathingRing>
          </div>

          <div class="cl-ring-controls">
            <button type="button" class="cl-button" @click="ringOn = !ringOn">
              {{ ringOn ? 'Pause the ring' : 'Resume the ring' }}
            </button>
            <label class="cl-progress">
              <span>rhythm</span>
              <input v-model.number="rhythm" type="range" min="1" max="5" step="0.1" aria-label="Breathing rhythm" />
              <output>{{ rhythm.toFixed(1) }}s</output>
            </label>
            <p class="cl-state">The band follows the child's radius.</p>
          </div>
        </div>

        <div class="cl-card-host">
          <article class="cl-card">
            <header class="cl-card-head">
              <strong>Deploy preview</strong>
              <button type="button" class="cl-button" :disabled="inlineBusy" @click="runInline">
                {{ inlineBusy ? 'Deploying…' : 'Deploy again' }}
              </button>
            </header>
            <div class="cl-rows" aria-hidden="true">
              <span v-for="n in 6" :key="n" class="cl-row" :style="{ width: `${52 + (n % 4) * 13}%` }"></span>
            </div>
            <footer class="cl-card-foot">Clouds cover the card, not the page</footer>
          </article>

          <CloudLoading
            v-model="inlineBusy"
            :fullscreen="false"
            label="Deploying"
            :progress="inlineProgress"
            :gather-duration="1300"
            :dissipate-duration="1200"
            @dissipated="onDissipated"
          />
        </div>

        <div class="cl-page-row">
          <button type="button" class="cl-button" :disabled="pageBusy" @click="runPage">
            {{ pageBusy ? 'Look up — it is already foggy' : 'Cover the whole page' }}
          </button>
          <p class="cl-state">Dissipated at {{ lastDissipated }}</p>
        </div>

        <CloudLoading
          v-model="pageBusy"
          label="Loading the whole page"
          :gather-duration="1800"
          :dissipate-duration="1400"
          @dissipated="onDissipated"
        />
      </div>
    </template>
    <template #controls>
      <p class="panel-label">Family</p>
      <p class="lab-note">
        <strong>Loading</strong> is the inline spinner — indeterminate, or
        determinate with a 0–100 <code>progress</code> and a label.
        <strong>BreathingRing</strong> wraps any button or input and runs a
        light band around its edge: a bright arc with a long tail laps the
        border while the whole band brightens and dims on a regular breath.
        It picks up the child's radius automatically; set <code>color</code>,
        <code>speed</code>, <code>duration</code> or <code>active</code> to
        tune it.
        <strong>CloudLoading</strong> binds with <code>v-model</code>: clouds
        stream in from every edge until the screen is fully fogged, the label
        surfaces once covered, and flipping the model back sends the fog
        evaporating upward before the overlay leaves the DOM. The overlay is
        teleported to <code>body</code>; set <code>fullscreen: false</code> to
        fog a single card instead. Without WebGL a CSS fog stands in, and
        reduced motion covers and clears in one frame.
      </p>
    </template>
  </LabSection>
</template>

<style scoped>
.cl-stage {
  display: flex;
  width: 100%;
  flex-direction: column;
  gap: 18px;
}
.cl-spinners {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 22px;
  padding: 16px 18px;
  border: 1px solid var(--line, #2a2d34);
  border-radius: 14px;
  background: var(--panel, #191c22);
  color: var(--text, #e8eaee);
}
.cl-rings {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 20px 18px;
  border: 1px solid var(--line, #2a2d34);
  border-radius: 14px;
  background: var(--panel, #191c22);
  color: var(--text, #e8eaee);
}
.cl-ring-row,
.cl-ring-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 22px;
}
.cl-ring-controls { gap: 16px; }
.cl-input {
  width: 190px;
  padding: 9px 14px;
  border: 1px solid var(--line, #2a2d34);
  border-radius: 10px;
  background: color-mix(in srgb, var(--text, #e8eaee) 6%, transparent);
  color: var(--text, #e8eaee);
  font: 500 12.5px/1.3 var(--font-ui, system-ui);
  outline: none;
}
.cl-input::placeholder { color: var(--muted, #9aa1ac); }
.cl-input:focus { border-color: color-mix(in srgb, var(--accent, #9ec5ff) 60%, transparent); }
.cl-progress {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--muted, #9aa1ac);
  font: 11px/1.4 var(--font-mono, monospace);
}
.cl-progress input { width: 120px; }
.cl-card-host {
  position: relative;
  overflow: hidden;
  border-radius: 16px;
}
.cl-card {
  padding: 18px;
  border: 1px solid var(--line, #2a2d34);
  border-radius: 16px;
  background: var(--panel, #191c22);
}
.cl-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
  font-size: 13px;
}
.cl-button {
  padding: 6px 14px;
  border: 1px solid var(--line, #2a2d34);
  border-radius: 999px;
  background: transparent;
  color: var(--text, #e8eaee);
  font: 500 12px/1.3 var(--font-ui, system-ui);
  cursor: pointer;
  transition: border-color 120ms ease, opacity 120ms ease;
}
.cl-button:hover:not(:disabled) { border-color: color-mix(in srgb, var(--accent, #9ec5ff) 60%, transparent); }
.cl-button:disabled { cursor: progress; opacity: 0.55; }
.cl-rows {
  display: flex;
  flex-direction: column;
  gap: 9px;
  margin-bottom: 14px;
}
.cl-row {
  height: 10px;
  border-radius: 5px;
  background: color-mix(in srgb, var(--text, #e8eaee) 12%, transparent);
}
.cl-card-foot,
.cl-state {
  margin: 0;
  color: var(--muted, #9aa1ac);
  font: 10.5px/1.5 var(--font-mono, monospace);
}
.cl-page-row {
  display: flex;
  align-items: center;
  gap: 14px;
}
</style>
