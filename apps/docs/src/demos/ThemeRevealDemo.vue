<script setup lang="ts">
import { computed, ref } from 'vue'
import LabSection from '../components/LabSection.vue'
import { ThemeReveal } from 'familiar-vue/theme-reveal'
import type {
  ThemeRevealChange,
  ThemeRevealDirection,
  ThemeRevealOrigin,
} from 'familiar-vue/theme-reveal'

const ORIGINS: Array<{ id: ThemeRevealOrigin; label: string }> = [
  { id: 'pointer', label: 'Pointer' },
  { id: 'center', label: 'Centre' },
  { id: 'top-left', label: 'Top left' },
  { id: 'top-right', label: 'Top right' },
  { id: 'bottom-left', label: 'Bottom left' },
  { id: 'bottom-right', label: 'Bottom right' },
]

const DIRECTION: Array<{ id: ThemeRevealDirection; label: string }> = [
  { id: 'expand', label: 'Grow in' },
  { id: 'collapse', label: 'Pull out' },
]

const EASINGS = [
  { id: 'smooth', label: 'Smooth', value: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  { id: 'glide', label: 'Glide', value: 'cubic-bezier(0.16, 1, 0.3, 1)' },
  { id: 'spring', label: 'Spring', value: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
  { id: 'linear', label: 'Linear', value: 'linear' },
]

const theme = ref('dark')
const origin = ref<ThemeRevealOrigin>('pointer')
const direction = ref<ThemeRevealDirection>('expand')
const duration = ref(480)
const easingId = ref('smooth')
const easing = computed(() => EASINGS.find((item) => item.id === easingId.value)?.value ?? EASINGS[0].value)

const reveal = ref<{ toggle: (event?: MouseEvent) => void } | null>(null)
const flips = ref(0)
const lastChange = ref('—')

const bars = [34, 58, 42, 76, 51, 64, 88]

function onChange(change: ThemeRevealChange) {
  flips.value += 1
  lastChange.value = `${change.previous} → ${change.theme}`
}

/* A click on the switch itself is handled by the switch; everything else in
 * the card starts a reveal at the click point. */
function onSurfaceClick(event: MouseEvent, toggle: (event?: MouseEvent) => void) {
  const target = event.target as HTMLElement | null
  if (target?.closest('button, a, input, select, textarea')) return
  toggle(event)
}
</script>

<template>
  <LabSection
    id="theme-reveal"
    index="13"
    title="Theme Reveal"
    package-name="theme-reveal"
    description="A themed surface that changes palette inside a circle. The circle starts where you click, or at the centre or a corner, and its size, speed and easing are yours. Only the card is revealed — the page around it never repaints."
    source-url="https://github.com"
  >
    <template #stage>
      <div class="trv-stage">
        <ThemeReveal
          ref="reveal"
          v-model:theme="theme"
          class="trv-surface"
          :duration="duration"
          :easing="easing"
          :origin="origin"
          :direction="direction"
          @change="onChange"
        >
          <template #default="{ theme: surfaceTheme, toggle, busy }">
            <article class="trv-app" @click="onSurfaceClick($event, toggle)">
              <header class="trv-top">
                <span class="trv-brand">
                  <span class="trv-mark" aria-hidden="true"></span>
                  Aurora Studio
                </span>
                <button
                  class="trv-switch"
                  type="button"
                  :disabled="busy"
                  :aria-label="`Switch to ${surfaceTheme === 'dark' ? 'light' : 'dark'} theme`"
                  @click.stop="toggle($event)"
                >
                  <svg viewBox="0 0 20 20" aria-hidden="true">
                    <path v-if="surfaceTheme === 'dark'" d="M16 12.2A7 7 0 0 1 7.8 4 7 7 0 1 0 16 12.2Z" />
                    <g v-else>
                      <circle cx="10" cy="10" r="3.4" />
                      <path d="M10 1v2M10 17v2M1 10h2M17 10h2M3.6 3.6l1.4 1.4M15 15l1.4 1.4M16.4 3.6 15 5M5 15l-1.4 1.4" />
                    </g>
                  </svg>
                  <span>{{ surfaceTheme === 'dark' ? 'Dark' : 'Light' }}</span>
                </button>
              </header>

              <p class="trv-kicker">Live palette</p>
              <h3 class="trv-headline">Design in the dark.<br />Ship in the light.</h3>
              <p class="trv-copy">
                Click anywhere in this card — the new theme grows out of that exact point.
                The stage around the card never changes.
              </p>

              <div class="trv-bars" aria-hidden="true">
                <span v-for="(height, index) in bars" :key="index" :style="{ height: `${height}%` }"></span>
              </div>

              <footer class="trv-foot">
                <span>Theme · {{ surfaceTheme }}</span>
                <span>{{ busy ? 'Revealing…' : 'Click to flip' }}</span>
              </footer>
            </article>
          </template>
        </ThemeReveal>

        <p class="trv-state">Theme {{ theme }} <span>{{ flips }} flips · last {{ lastChange }}</span></p>
      </div>
    </template>

    <template #controls>
      <p class="panel-label">Reveal controls</p>

      <div class="control">
        <div class="control-head"><span>Origin</span><output>{{ origin }}</output></div>
        <div class="segmented trv-grid" role="group" aria-label="Reveal origin">
          <button
            v-for="option in ORIGINS"
            :key="option.id"
            type="button"
            :aria-pressed="origin === option.id"
            @click="origin = option.id"
          >{{ option.label }}</button>
        </div>
      </div>

      <div class="control">
        <div class="control-head"><span>Direction</span><output>{{ direction }}</output></div>
        <div class="segmented" role="group" aria-label="Reveal direction">
          <button
            v-for="option in DIRECTION"
            :key="option.id"
            type="button"
            :aria-pressed="direction === option.id"
            @click="direction = option.id"
          >{{ option.label }}</button>
        </div>
      </div>

      <label class="control">
        <span class="control-head"><span>Duration</span><output>{{ duration }}ms</output></span>
        <input v-model.number="duration" type="range" min="120" max="1200" step="20" aria-label="Reveal duration" />
      </label>

      <label class="control">
        <span class="control-head"><span>Easing</span><output>{{ easingId }}</output></span>
        <select v-model="easingId" aria-label="Reveal easing">
          <option v-for="option in EASINGS" :key="option.id" :value="option.id">{{ option.label }}</option>
        </select>
      </label>

      <button type="button" class="button secondary trv-flip" @click="reveal?.toggle()">Switch theme</button>

      <p class="lab-note">
        <strong>Pointer</strong> starts the circle at the click; the other origins ignore it.
        <strong>Grow in</strong> uncovers the incoming theme, <strong>Pull out</strong> pulls the
        outgoing one into the point. Reduced motion and browsers without View Transitions swap
        palettes in one frame.
      </p>
    </template>
  </LabSection>
</template>

<style scoped>
.trv-stage {
  display: flex;
  width: 100%;
  flex-direction: column;
  align-items: center;
  gap: 14px;
}
.trv-surface {
  width: min(520px, 100%);
  overflow: hidden;
  border-radius: 22px;
  background: var(--trv-bg);
  color: var(--trv-ink);
  box-shadow: 0 24px 70px rgba(0, 0, 0, 0.3), inset 0 0 0 1px var(--trv-line);
}
.trv-surface[data-theme="dark"] {
  --trv-bg: #101318;
  --trv-panel: #171b22;
  --trv-ink: #f2f3f5;
  --trv-muted: #98a0ac;
  --trv-line: #272c35;
  --trv-accent: #b8e986;
}
.trv-surface[data-theme="light"] {
  --trv-bg: #f7f4ee;
  --trv-panel: #fffdf9;
  --trv-ink: #1b1d20;
  --trv-muted: #666a70;
  --trv-line: #e2ddd2;
  --trv-accent: #3f7226;
}
.trv-app {
  padding: 26px;
  cursor: pointer;
  user-select: none;
}
.trv-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.trv-brand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  font-weight: 600;
}
.trv-mark {
  width: 14px;
  height: 14px;
  border-radius: 4px;
  background: var(--trv-accent);
  transform: rotate(12deg);
}
.trv-switch {
  display: inline-flex;
  min-height: 30px;
  align-items: center;
  gap: 6px;
  padding: 0 10px;
  border: 1px solid var(--trv-line);
  border-radius: 999px;
  background: transparent;
  color: var(--trv-muted);
  font: 11px/1.3 var(--font-mono);
  transition: color 120ms ease, border-color 120ms ease;
}
.trv-switch:hover { color: var(--trv-ink); border-color: color-mix(in srgb, var(--trv-ink) 28%, transparent); }
.trv-switch:disabled { cursor: progress; opacity: 0.55; }
.trv-switch svg { width: 13px; height: 13px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; }
.trv-switch svg path[d^="M16"] { fill: currentColor; stroke: none; }
.trv-kicker {
  margin: 26px 0 8px;
  color: var(--trv-accent);
  font: 500 10px/1.4 var(--font-mono);
  letter-spacing: 1.4px;
  text-transform: uppercase;
}
.trv-headline {
  margin: 0;
  font-size: clamp(24px, 3vw, 32px);
  font-weight: 500;
  line-height: 1.08;
  letter-spacing: -0.035em;
}
.trv-copy {
  max-width: 400px;
  margin: 12px 0 20px;
  color: var(--trv-muted);
  font-size: 12.5px;
  line-height: 1.65;
}
.trv-bars {
  display: flex;
  height: 64px;
  align-items: flex-end;
  gap: 6px;
  padding: 10px;
  border: 1px solid var(--trv-line);
  border-radius: 12px;
  background: var(--trv-panel);
}
.trv-bars span {
  flex: 1;
  border-radius: 3px 3px 0 0;
  background: linear-gradient(var(--trv-accent), color-mix(in srgb, var(--trv-accent) 32%, transparent));
}
.trv-foot {
  display: flex;
  justify-content: space-between;
  margin-top: 18px;
  color: var(--trv-muted);
  font: 10px/1.4 var(--font-mono);
}
.trv-state {
  display: flex;
  gap: 10px;
  margin: 0;
  color: var(--muted);
  font: 11px/1.4 var(--font-mono);
}
.trv-state span { color: var(--text-secondary); }
.trv-grid { display: grid; grid-template-columns: repeat(3, 1fr); }
.trv-flip { width: 100%; margin-bottom: 16px; }
.lab-note strong { color: var(--text); font-weight: 500; }
</style>
