<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import LabSection from '../components/LabSection.vue'
import { Liquid, LiquidItem } from 'familiar-vue/gooey'
import type { LiquidEffect } from 'familiar-vue/gooey'

// ── Effect switcher (matches the reference playground) ────────────────────
const EFFECTS: Array<{ key: LiquidEffect; label: string }> = [
  { key: 'morph', label: 'Morph' },
  { key: 'bend', label: 'Bend' },
  { key: 'melt', label: 'Melt' },
]
const effect = ref<LiquidEffect>('morph')

// ── Shared goo controls ───────────────────────────────────────────────────
const blur = ref(6)
const contrast = ref(18)
const waviness = ref(0)

// ── Fill (Surface / Light / Sky) ─────────────────────────────────────────
const FILLS: Record<'surface' | 'light' | 'sky', { value: string; ink: string }> = {
  surface: { value: '#202020', ink: '#f2f2ef' },
  light: { value: '#f2f2ef', ink: '#16181d' },
  sky: { value: '#9cc7ff', ink: '#0e1c2a' },
}
const fillKey = ref<'surface' | 'light' | 'sky'>('surface')
const fill = computed(() => FILLS[fillKey.value].value)
const ink = computed(() => FILLS[fillKey.value].ink)

// The reference liquid is glossy, not flat: a soft outer shadow, a hairline
// dark ring hugging the silhouette, a white rim light around the whole edge,
// and a white top highlight (light-from-above bevel).
const shadowValue = computed(() =>
  '0 2px 6px rgba(0, 0, 0, 0.05), 0 4px 42px rgba(0, 0, 0, 0.24), ' +
    '0 0 0 1px rgba(0, 0, 0, 0.06), ' +
    'inset 0 0 0 1px rgba(255, 255, 255, 0.04), inset 0 1px 0 rgba(255, 255, 255, 0.03)',
)

// ── Morph: plus-menu that splits like droplets ────────────────────────────
const open = ref(false)
const bounce = ref(0.5)
const stagger = ref(40)

const satellites = [
  { key: 'share', label: 'Share', glyph: '↗', x: -58, y: -30 },
  { key: 'upload', label: 'Upload', glyph: '↑', x: 0, y: -70 },
  { key: 'more', label: 'More', glyph: '···', x: 58, y: -30 },
]

// Bounce drives the back-out overshoot of the transition's cubic-bezier;
// 0.5 lands exactly on the reference's `cubic-bezier(0.34, 1.56, 0.64, 1)`.
const morphTransition = computed(() => {
  const overshoot = 1 + bounce.value * 1.1
  return { duration: 550, ease: `cubic-bezier(0.34, ${overshoot.toFixed(3)}, 0.64, 1)` }
})

// ── Bend: draggable card that deforms with velocity ──────────────────────
const BEND_W = 640
const BEND_H = 210
const bendX = ref(0)
const bendY = ref(0)
const bendStageEl = ref<HTMLDivElement | null>(null)

// ── Melt: two images run molten where they touch ─────────────────────────
const meltOverlap = ref(20)
const meltBlur = ref(7)
const meltMix = ref(1)

const meltTuning = computed(() => ({ blur: meltBlur.value, mix: meltMix.value }))
const auroraMelt = computed(() => ({ src: '/aurora.svg', ...meltTuning.value }))
const emberMelt = computed(() => ({ src: '/ember.svg', ...meltTuning.value }))

// ── Drag handling (Bend) ─────────────────────────────────────────────────
interface DragState {
  startClientX: number
  startClientY: number
  startX: number
  startY: number
}

let drag: DragState | null = null

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v))
}

function bindDrag(): void {
  window.addEventListener('pointermove', onDrag, { passive: false })
  window.addEventListener('pointerup', endDrag)
  window.addEventListener('pointercancel', endDrag)
}

function unbindDrag(): void {
  window.removeEventListener('pointermove', onDrag)
  window.removeEventListener('pointerup', endDrag)
  window.removeEventListener('pointercancel', endDrag)
}

function startBendDrag(e: PointerEvent): void {
  drag = { startClientX: e.clientX, startClientY: e.clientY, startX: bendX.value, startY: bendY.value }
  bindDrag()
}

function onDrag(e: PointerEvent): void {
  if (!drag) return
  const dx = e.clientX - drag.startClientX
  const dy = e.clientY - drag.startClientY
  bendX.value = clamp(drag.startX + dx, -180, 180)
  bendY.value = clamp(drag.startY + dy, -75, 75)
}

function endDrag(): void {
  drag = null
  unbindDrag()
}

onBeforeUnmount(unbindDrag)

const bendTransform = computed(() => `translate(${bendX.value}px, ${bendY.value}px)`)
</script>

<template>
  <LabSection
    id="gooey"
    index="02"
    title="Liquid Gooey"
    package-name="liquid-gooey"
    description="A gooey silhouetted layer runs behind crisp, live DOM. Morph merges touching pieces, Bend bows a card with velocity, and Melt runs two images molten where they meet — while text, icons and hit targets stay untouched. The dragged-thumb move effect now lives in Expressive Slider."
    source-url="https://github.com"
  >
    <template #stage>
      <!-- Morph: a plus-menu that splits like droplets -->
      <div v-if="effect === 'morph'" class="morph-stage">
        <Liquid class="morph-group" :blur="blur" :contrast="contrast" :fill="fill" :waviness="waviness" :shadow="shadowValue">
          <LiquidItem
            v-for="(item, i) in satellites"
            :key="item.key"
            class="gooey-item"
            :x="open ? item.x : 0"
            :y="open ? item.y : 0"
            :transition="morphTransition"
            :delay="i * stagger"
          >
            <button
              type="button"
              class="gooey-btn"
              :style="{ color: ink, opacity: open ? 1 : 0 }"
              :aria-label="item.label"
              :tabindex="open ? 0 : -1"
              :aria-hidden="!open"
            >
              {{ item.glyph }}
            </button>
          </LiquidItem>

          <LiquidItem class="gooey-item" :x="0" :y="0">
            <button
              type="button"
              class="gooey-btn gooey-plus"
              :style="{ color: ink }"
              :aria-expanded="open"
              aria-label="Toggle menu"
              @click="open = !open"
            >
              <span class="plus-glyph" :data-open="open">+</span>
            </button>
          </LiquidItem>
        </Liquid>
        <p class="gooey-hint">Tap the plus — the droplets split and merge like liquid.</p>
      </div>

      <!-- Bend: the body bows with velocity while the card stays crisp -->
      <div v-else-if="effect === 'bend'" class="bend-stage" ref="bendStageEl">
        <Liquid class="bend-liquid" :blur="blur" :contrast="contrast" :fill="fill" :waviness="waviness" :shadow="shadowValue">
          <LiquidItem effect="bend" :bend="{ vertical: 0.6, horizontal: 0.35 }">
            <div
              class="bend-card"
              :style="{ color: ink, transform: bendTransform }"
              @pointerdown.prevent="startBendDrag"
            >
              <span class="bend-chip" aria-hidden="true">
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M14.5 12.5A1.5 1.5 0 0 1 13 14H3a1.5 1.5 0 0 1-1.5-1.5V3A1.5 1.5 0 0 1 3 1.5h3L7.5 4H13a1.5 1.5 0 0 1 1.5 1.5z" />
                </svg>
              </span>
              <span class="bend-title">Gooey Project</span>
              <span class="bend-count">45 files</span>
            </div>
          </LiquidItem>
        </Liquid>
        <p class="gooey-hint">Drag the card — the edges arc and the caps reshape as you pull.</p>
      </div>

      <!-- Melt: two images melt into each other where they touch -->
      <div v-else class="melt-stage">
        <Liquid class="melt-group" :blur="18" :contrast="24" fill="var(--ground)">
          <LiquidItem effect="melt" :melt="auroraMelt">
            <div class="melt-card" :style="{ marginRight: `-${meltOverlap}px` }">
              <img src="/aurora.svg" alt="" draggable="false" />
              <span class="melt-tag">aurora</span>
            </div>
          </LiquidItem>
          <LiquidItem effect="melt" :melt="emberMelt">
            <div class="melt-card">
              <img src="/ember.svg" alt="" draggable="false" />
              <span class="melt-tag">ember</span>
            </div>
          </LiquidItem>
        </Liquid>
        <p class="gooey-hint">Drag the overlap slider — the two cards run molten where they meet.</p>
      </div>
    </template>

    <template #controls>
      <p class="panel-label">Effect</p>
      <div class="segmented" role="radiogroup" aria-label="Gooey effect">
        <button
          v-for="option in EFFECTS"
          :key="option.key"
          type="button"
          role="radio"
          :aria-checked="effect === option.key"
          :aria-pressed="effect === option.key"
          @click="effect = option.key"
        >
          {{ option.label }}
        </button>
      </div>

      <label class="control">
        <span class="control-head"><span>Go blur</span><output>{{ blur }}</output></span>
        <input v-model.number="blur" type="range" min="0" max="16" step="0.5" aria-label="Go blur" />
      </label>

      <label class="control">
        <span class="control-head"><span>Contrast</span><output>{{ contrast }}</output></span>
        <input v-model.number="contrast" type="range" min="4" max="40" step="1" aria-label="Contrast" />
      </label>

      <label class="control">
        <span class="control-head"><span>Waviness</span><output>{{ waviness }}px</output></span>
        <input v-model.number="waviness" type="range" min="0" max="8" step="1" aria-label="Waviness" />
      </label>

      <div class="control">
        <div class="control-head"><span>Fill</span><output>{{ fillKey }}</output></div>
        <div class="segmented" role="radiogroup" aria-label="Liquid fill">
          <button
            v-for="option in (['surface', 'light', 'sky'] as const)"
            :key="option"
            type="button"
            role="radio"
            :aria-checked="fillKey === option"
            :aria-pressed="fillKey === option"
            @click="fillKey = option"
          >
            {{ option }}
          </button>
        </div>
      </div>

      <template v-if="effect === 'morph'">
        <label class="control">
          <span class="control-head"><span>Bounce</span><output>{{ bounce.toFixed(2) }}</output></span>
          <input v-model.number="bounce" type="range" min="0" max="1" step="0.01" aria-label="Bounce" />
        </label>

        <label class="control">
          <span class="control-head"><span>Stagger</span><output>{{ stagger }}ms</output></span>
          <input v-model.number="stagger" type="range" min="0" max="120" step="1" aria-label="Stagger" />
        </label>
      </template>

      <template v-else-if="effect === 'melt'">
        <label class="control">
          <span class="control-head"><span>Overlap</span><output>{{ meltOverlap }}px</output></span>
          <input v-model.number="meltOverlap" type="range" min="0" max="80" step="1" aria-label="Melt overlap" />
        </label>

        <label class="control">
          <span class="control-head"><span>Melt blur</span><output>{{ meltBlur }}px</output></span>
          <input v-model.number="meltBlur" type="range" min="2" max="14" step="1" aria-label="Melt blur" />
        </label>

        <label class="control">
          <span class="control-head"><span>Melt mix</span><output>{{ meltMix.toFixed(2) }}</output></span>
          <input v-model.number="meltMix" type="range" min="0" max="1" step="0.05" aria-label="Melt mix" />
        </label>
      </template>

      <p class="lab-note">
        The goo filter runs on SVG content, never on the DOM, so text and icons
        stay crisp. Morph merges automatically; Bend follows a measured element
        every frame; Melt paints the two cards through a dedicated SVG layer —
        the real <code>&lt;img&gt;</code> stays hidden and interactive only as
        layout.
      </p>
    </template>
  </LabSection>
</template>

<style scoped>
/* ── Shared ─────────────────────────────────────────────────────────────── */
.gooey-hint {
  position: absolute;
  bottom: -30px;
  left: 50%;
  width: max-content;
  max-width: 90%;
  margin: 0;
  transform: translateX(-50%);
  color: var(--muted);
  font: 10px/1.5 "SFMono-Regular", Consolas, monospace;
  text-align: center;
}

/* ── Morph ─────────────────────────────────────────────────────────────── */
.morph-stage {
  position: relative;
  width: 240px;
  height: 240px;
}

.morph-group {
  width: 100%;
  height: 100%;
}

.gooey-item {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 56px;
  height: 56px;
  margin: -28px 0 0 -28px;
}

.gooey-btn {
  display: grid;
  width: 56px;
  height: 56px;
  place-items: center;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  font: 500 18px/1 "SFMono-Regular", Consolas, monospace;
  cursor: pointer;
  transition: opacity 140ms ease;
}

.gooey-btn:focus-visible {
  outline-color: var(--ground);
}

.gooey-plus {
  font-size: 27px;
}

.plus-glyph {
  display: block;
  transition: transform 220ms cubic-bezier(0.2, 0.9, 0.2, 1.2);
}

.plus-glyph[data-open="true"] {
  transform: rotate(45deg);
}

/* ── Bend ──────────────────────────────────────────────────────────────── */
.bend-stage {
  position: relative;
  width: 640px;
  height: 210px;
}

.bend-liquid {
  width: 100%;
  height: 100%;
}

.bend-card {
  position: absolute;
  left: 50%;
  top: 50%;
  display: flex;
  align-items: center;
  gap: 11px;
  width: 261px;
  height: 46px;
  margin: -23px 0 0 -130px;
  padding: 0 18px;
  border-radius: 23px;
  cursor: grab;
  touch-action: none;
  user-select: none;
}

.bend-card:active {
  cursor: grabbing;
}

.bend-chip {
  display: grid;
  flex: none;
  width: 24px;
  height: 24px;
  place-items: center;
  border-radius: 7px;
  background: color-mix(in srgb, currentColor 12%, transparent);
}

.bend-chip svg {
  width: 15px;
  height: 15px;
}

.bend-title {
  font-size: 13px;
  font-weight: 600;
  letter-spacing: -0.2px;
}

.bend-count {
  margin-left: auto;
  color: color-mix(in srgb, currentColor 55%, transparent);
  font: 500 11px/1 "SFMono-Regular", Consolas, monospace;
}

/* ── Melt ──────────────────────────────────────────────────────────────── */
.melt-stage {
  position: relative;
  display: flex;
  justify-content: center;
}

.melt-group {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 320px;
  height: 240px;
}

.melt-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  width: 132px;
  height: 176px;
  overflow: hidden;
  border-radius: 18px;
  background: var(--surface);
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.28);
}

.melt-card img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.melt-tag {
  position: relative;
  z-index: 1;
  margin-bottom: 10px;
  padding: 3px 9px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--ground) 72%, transparent);
  color: var(--ink);
  font: 500 10px/1 "SFMono-Regular", Consolas, monospace;
  letter-spacing: 0.4px;
}

/* ── Responsive ────────────────────────────────────────────────────────── */
@media (max-width: 860px) {
  .bend-stage {
    width: 100%;
    max-width: 560px;
  }

  .bend-card {
    width: 224px;
    height: 44px;
    margin: -22px 0 0 -112px;
    border-radius: 22px;
  }
}

@media (max-width: 460px) {
  .morph-stage {
    width: 220px;
    height: 220px;
  }

  .melt-group {
    width: 280px;
    height: 220px;
  }

  .melt-card {
    width: 118px;
    height: 156px;
  }
}
</style>
