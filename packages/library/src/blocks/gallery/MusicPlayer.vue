<script setup lang="ts">
/* ══ Music Player — a compact disc that becomes the now-playing panel ════
 *
 * The disc floats at the corner while a track is loaded: artwork that turns
 * while playing, a progress ring, and controls that slide out on hover.
 * Pressing expand keeps the disc audio running and grows the full panel out
 * of the disc's own rect — artwork, ring, lyric list and transport. Closing
 * the panel folds it back into the disc, exactly where it sits.
 */
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import {
  CheckGlyph,
  CloseGlyph,
  ForwardGlyph,
  MaximizeGlyph,
  MinimizeGlyph,
  MusicGlyph,
  PauseGlyph,
  PlayGlyph,
  RewindGlyph,
  VolumeOffGlyph,
  VolumeOnGlyph,
} from './icons'
import { ensureGalleryStyles } from './styles'
import {
  DIALOG_WIDTHS,
  animateFromRect,
  animateToRect,
  formatTime,
  lockScroll,
  nextFrame,
  paletteStyle,
  parseLrc,
  reducedMotion,
  trapTab,
  useGalleryTheme,
} from './support'
import type { MusicPlayerProps } from './types'

defineOptions({ name: 'MusicPlayer' })
ensureGalleryStyles()

const props = withDefaults(defineProps<MusicPlayerProps>(), {
  track: null,
  corner: 28,
  size: 'md',
  embedded: false,
  autoplay: false,
  palette: undefined,
})

const emit = defineEmits<{
  close: []
  expand: [open: boolean]
  collapse: [time: number]
}>()

const theme = useGalleryTheme()
const audioEl = ref<HTMLAudioElement | null>(null)
const discRef = ref<HTMLButtonElement | null>(null)
const panelRef = ref<HTMLElement | null>(null)
const closeButtonRef = ref<HTMLButtonElement | null>(null)
const expanded = ref(false)
const closing = ref(false)
const playing = ref(false)
const current = ref(0)
const duration = ref(0)
const muted = ref(false)
const rate = ref(1)
const copied = ref(false)
const lyricEls = new Map<number, HTMLElement>()
let sourceRect: DOMRect | null = null
let releaseScroll: (() => void) | null = null
let closeFallback: ReturnType<typeof setTimeout> | undefined
let copyTimer: ReturnType<typeof setTimeout> | undefined
let pendingStart: number | null = null
/** Bumped on every expand and collapse, so a fold-back still settling cannot
 *  tear down a panel that was reopened in the meantime. */
let phaseToken = 0

const rootStyle = computed(() => ({
  ...paletteStyle(props.palette),
  '--fv-mus-corner': `${Math.max(0, props.corner)}px`,
  '--fv-dialog-w': DIALOG_WIDTHS[props.size],
}))

const subtitle = computed(() => props.track?.style || props.track?.artist || 'Original music')
const lyrics = computed(() => parseLrc(props.track?.lyrics))
const activeLyric = computed(() =>
  lyrics.value.reduce((acc, line, index) => (current.value >= line.time ? index : acc), -1),
)
const activeText = computed(() => (activeLyric.value >= 0 ? lyrics.value[activeLyric.value]?.text : ''))
const progress = computed(() =>
  duration.value > 0 ? Math.min(100, Math.max(0, (current.value / duration.value) * 100)) : 0,
)
const ringDash = computed(() => 295.31)
const ringOffset = computed(() => ringDash.value * (1 - progress.value / 100))
const sliderBackground = computed(() =>
  `linear-gradient(to right, var(--fv-gal-accent) ${progress.value}%, color-mix(in srgb, var(--fv-gal-ink) 16%, transparent) ${progress.value}%)`,
)
const trackLabel = computed(() => props.track?.title ?? 'No track')

function applyOutput() {
  const element = audioEl.value
  if (!element) return
  element.muted = muted.value
  try { element.playbackRate = rate.value } catch { /* not ready */ }
}

function onPlay() { playing.value = true }
function onPause() { playing.value = false }
function onEnded() { playing.value = false; current.value = duration.value }
function onTime() {
  const element = audioEl.value
  if (!element) return
  current.value = element.currentTime
  if (Number.isFinite(element.duration)) duration.value = element.duration
}
function onMeta() {
  applyOutput()
  const element = audioEl.value
  if (!element) return
  if (Number.isFinite(element.duration)) duration.value = element.duration
  if (applyPendingStart()) return
  if (props.autoplay && element.paused) void element.play().catch(() => { playing.value = false })
}

/** Resume at a handed-over position once the media can seek. */
function applyPendingStart(): boolean {
  const element = audioEl.value
  if (!element || pendingStart === null) return false
  const time = pendingStart
  pendingStart = null
  if (element.readyState < 1) { pendingStart = time; return false }
  try { element.currentTime = time } catch { /* seek not ready */ }
  void element.play().catch(() => { playing.value = false })
  return true
}

watch(() => props.track?.src, async () => {
  current.value = 0
  duration.value = 0
  playing.value = false
  muted.value = false
  rate.value = 1
  await nextTick()
  const element = audioEl.value
  if (!element) return
  element.load()
  applyOutput()
  if (props.autoplay) void element.play().catch(() => { playing.value = false })
})

watch(activeLyric, async (index) => {
  if (!expanded.value || index < 0) return
  await nextTick()
  lyricEls.get(index)?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'center' })
})

function start() {
  const element = audioEl.value
  if (!element) return
  void element.play().catch(() => { playing.value = false })
}

function toggle() {
  const element = audioEl.value
  if (!element) return
  if (element.paused) start()
  else element.pause()
}

function seek(time: number) {
  const element = audioEl.value
  const next = Math.min(duration.value || time, Math.max(0, time))
  if (element) element.currentTime = next
  current.value = next
}

function jump(delta: number) {
  seek(current.value + delta)
}

function toggleMute() {
  muted.value = !muted.value
  applyOutput()
}

function cycleRate() {
  const rates = [1, 1.25, 1.5, 2]
  const index = rates.indexOf(rate.value)
  rate.value = rates[(index + 1) % rates.length]
  applyOutput()
}

function setLyricEl(index: number, element: unknown) {
  if (element instanceof HTMLElement) lyricEls.set(index, element)
  else lyricEls.delete(index)
}

function releasePanel() {
  releaseScroll?.()
  releaseScroll = null
  window.removeEventListener('keydown', onKeydown)
}

/** Play from a handed-over second, used when a player takes over from the
 *  embedded stage of a detail dialog. */
function startAt(time: number) {
  pendingStart = Math.max(0, Number.isFinite(time) ? time : 0)
  applyPendingStart()
}

/** Embedded: hand the track to the host's floating player instead of
 *  leaving the panel; the host decides where it lands. */
function collapseToPlayer() {
  audioEl.value?.pause()
  emit('collapse', current.value)
}

function expand() {
  if (!props.track || expanded.value || props.embedded) return
  const token = ++phaseToken
  clearTimeout(closeFallback)
  sourceRect = discRef.value?.getBoundingClientRect() ?? null
  closing.value = false
  expanded.value = true
  emit('expand', true)
  releaseScroll = lockScroll()
  window.addEventListener('keydown', onKeydown)
  void (async () => {
    await nextTick()
    requestAnimationFrame(() => closeButtonRef.value?.focus({ preventScroll: true }))
    await nextFrame()
    const element = panelRef.value
    if (element && expanded.value && token === phaseToken) animateFromRect(element, sourceRect, { opacity: 0.8, duration: 440 })
  })()
}

function collapse() {
  if (!expanded.value || closing.value) return
  const token = ++phaseToken
  const element = panelRef.value
  const animation = element ? animateToRect(element, sourceRect, { opacity: 0, duration: 320 }) : null
  let done = false
  const finish = () => {
    if (done || token !== phaseToken) return
    done = true
    clearTimeout(closeFallback)
    expanded.value = false
    closing.value = false
    releasePanel()
    emit('expand', false)
  }
  if (!animation) { finish(); return }
  closing.value = true
  animation.onfinish = finish
  animation.oncancel = finish
  closeFallback = setTimeout(finish, 520)
}

function closePlayer() {
  phaseToken += 1
  clearTimeout(closeFallback)
  const element = audioEl.value
  if (element) {
    element.pause()
    element.removeAttribute('src')
    element.load()
  }
  expanded.value = false
  playing.value = false
  releasePanel()
  emit('close')
}

async function copyLyrics() {
  if (!props.track?.lyrics) return
  try {
    await navigator.clipboard.writeText(props.track.lyrics)
    copied.value = true
  } catch {
    copied.value = false
  }
  clearTimeout(copyTimer)
  copyTimer = setTimeout(() => { copied.value = false }, 1800)
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    collapse()
    return
  }
  trapTab(event, panelRef.value)
}

onBeforeUnmount(() => {
  releasePanel()
  clearTimeout(closeFallback)
  clearTimeout(copyTimer)
})

defineExpose({ expand, collapse, toggle, start, startAt, close: closePlayer })
</script>

<template>
  <div v-if="track" class="fv-mus" :class="{ 'is-embedded': embedded }" :data-theme="theme" :style="rootStyle">
    <audio
      ref="audioEl"
      :src="track.src"
      preload="auto"
      @play="onPlay"
      @pause="onPause"
      @ended="onEnded"
      @timeupdate="onTime"
      @loadedmetadata="onMeta"
    />

    <aside v-if="!expanded && !embedded" class="fv-mus-disc-wrap" :aria-label="`Music player: ${trackLabel}`">
      <button
        ref="discRef"
        type="button"
        class="fv-mus-disc"
        :aria-label="`${playing ? 'Pause' : 'Play'}: ${trackLabel}`"
        :title="`${trackLabel} · ${playing ? 'Pause' : 'Play'}`"
        @click="toggle"
      >
        <svg class="fv-mus-ring" viewBox="0 0 100 100" aria-hidden="true">
          <circle class="is-track" cx="50" cy="50" r="47" fill="none" stroke-width="2.4" />
          <circle
            class="is-value"
            cx="50"
            cy="50"
            r="47"
            fill="none"
            stroke-width="2.4"
            :stroke-dasharray="ringDash"
            :stroke-dashoffset="ringOffset"
            transform="rotate(-90 50 50)"
          />
        </svg>
        <span class="fv-mus-cover" :class="{ 'is-spinning': playing }">
          <img v-if="track.cover" :src="track.cover" alt="" />
          <MusicGlyph v-else :size="24" />
        </span>
        <span class="fv-mus-disc-toggle" aria-hidden="true">
          <PauseGlyph v-if="playing" :size="17" /><PlayGlyph v-else :size="17" />
        </span>
      </button>

      <div class="fv-mus-disc-controls">
        <button type="button" :aria-label="playing ? 'Pause' : 'Play'" :title="playing ? 'Pause' : 'Play'" @click="toggle">
          <PauseGlyph v-if="playing" :size="15" /><PlayGlyph v-else :size="15" />
        </button>
        <button type="button" aria-label="Expand player" title="Expand player" @click="expand">
          <MaximizeGlyph :size="15" />
        </button>
        <button type="button" :aria-label="muted ? 'Unmute' : 'Mute'" :title="muted ? 'Unmute' : 'Mute'" @click="toggleMute">
          <VolumeOffGlyph v-if="muted" :size="15" /><VolumeOnGlyph v-else :size="15" />
        </button>
        <button type="button" class="is-danger" aria-label="Close player" title="Close player" @click="closePlayer">
          <CloseGlyph :size="15" />
        </button>
      </div>
    </aside>

    <Teleport to="body" :disabled="embedded">
      <div
        v-if="expanded || embedded"
        class="fv-mus-stage"
        :class="{ 'is-closing': closing, 'is-embedded': embedded }"
        :data-theme="theme"
        :style="rootStyle"
        :role="embedded ? 'group' : 'dialog'"
        :aria-modal="embedded ? undefined : 'true'"
        :aria-label="`Now playing: ${trackLabel}`"
      >
        <button v-if="!embedded" type="button" class="fv-mus-backdrop" aria-label="Collapse music player" @click="collapse" />
        <section ref="panelRef" class="fv-mus-panel">
          <div class="fv-mus-art">
            <div class="fv-mus-cover-wrap">
              <div class="fv-mus-cover-big" :class="{ 'is-spinning': playing }">
                <img v-if="track.cover" :src="track.cover" :alt="`${track.title} cover`" />
                <MusicGlyph v-else :size="64" />
              </div>
              <svg class="fv-mus-ring" viewBox="0 0 100 100" aria-hidden="true">
                <circle class="is-track" cx="50" cy="50" r="47.4" fill="none" stroke-width="1.5" />
                <circle
                  class="is-value"
                  cx="50"
                  cy="50"
                  r="47.4"
                  fill="none"
                  stroke-width="1.8"
                  :stroke-dasharray="298.0"
                  :stroke-dashoffset="298.0 * (1 - progress / 100)"
                  transform="rotate(-90 50 50)"
                />
              </svg>
            </div>
            <div class="fv-mus-now">
              <span class="fv-mus-badge">AI AUDIO</span>
              <h2>{{ track.title }}</h2>
              <p>{{ subtitle }}</p>
            </div>
            <div class="fv-mus-eq" :class="{ 'is-active': playing }" aria-hidden="true">
              <span v-for="n in 6" :key="n" />
            </div>
            <p v-if="activeText" class="fv-mus-live">{{ activeText }}</p>
          </div>

          <div class="fv-mus-side">
            <header class="fv-mus-head">
              <div style="min-width: 0">
                <span class="fv-mus-kicker">Now playing</span>
                <strong class="fv-mus-title" :title="track.title">{{ track.title }}</strong>
              </div>
              <div class="fv-mus-head-actions">
                <button type="button" :aria-label="muted ? 'Unmute' : 'Mute'" :title="muted ? 'Unmute' : 'Mute'" @click="toggleMute">
                  <VolumeOffGlyph v-if="muted" :size="16" /><VolumeOnGlyph v-else :size="16" />
                </button>
                <button
                  v-if="embedded"
                  type="button"
                  aria-label="Collapse to player"
                  title="Collapse to player"
                  @click="collapseToPlayer"
                >
                  <MinimizeGlyph :size="16" />
                </button>
                <button v-else ref="closeButtonRef" type="button" class="is-danger" aria-label="Collapse player" title="Collapse player" @click="collapse">
                  <CloseGlyph :size="16" />
                </button>
              </div>
            </header>

            <div class="fv-mus-lyrics">
              <div v-if="lyrics.length" class="fv-mus-lyric-list">
                <button
                  v-for="(line, index) in lyrics"
                  :key="`${index}-${line.time}`"
                  :ref="(element) => setLyricEl(index, element)"
                  type="button"
                  class="fv-mus-lyric"
                  :class="{ 'is-active': index === activeLyric }"
                  :title="`Seek to ${formatTime(line.time)}`"
                  @click="seek(line.time)"
                >
                  <span class="fv-mus-lyric-time">{{ formatTime(line.time) }}</span>
                  <span class="fv-mus-lyric-text">{{ line.text }}</span>
                </button>
              </div>
              <div v-else class="fv-mus-empty">
                <MusicGlyph :size="30" />
                <span>No aligned lyrics for this track</span>
              </div>
            </div>

            <footer class="fv-mus-foot">
              <div class="fv-mus-progress">
                <span>{{ formatTime(current) }}</span>
                <input
                  class="fv-mus-slider"
                  type="range"
                  min="0"
                  :max="duration || 100"
                  step="0.1"
                  :value="Math.min(current, duration || 100)"
                  aria-label="Playback position"
                  :style="{ background: sliderBackground }"
                  @input="seek(Number(($event.target as HTMLInputElement).value))"
                />
                <span>{{ formatTime(duration) }}</span>
              </div>
              <div class="fv-mus-controls">
                <div class="fv-mus-controls-side">
                  <button type="button" title="Playback speed" :aria-label="`Playback speed ${rate} times`" @click="cycleRate">
                    <span class="fv-mus-speed">{{ rate }}x</span>
                  </button>
                  <button v-if="track.lyrics" type="button" :title="copied ? 'Lyrics copied' : 'Copy lyrics'" aria-label="Copy lyrics" @click="copyLyrics">
                    <CheckGlyph v-if="copied" :size="16" /><svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M15 5.5A2.5 2.5 0 0 0 12.5 3h-7A2.5 2.5 0 0 0 3 5.5v7A2.5 2.5 0 0 0 5.5 15" /></svg>
                  </button>
                </div>
                <div class="fv-mus-center">
                  <button type="button" class="fv-mus-jump" aria-label="Back 5 seconds" title="Back 5 seconds" @click="jump(-5)">
                    <RewindGlyph :size="18" />
                  </button>
                  <button type="button" class="fv-mus-play" :aria-label="playing ? 'Pause' : 'Play'" @click="toggle">
                    <PauseGlyph v-if="playing" :size="23" /><PlayGlyph v-else :size="23" />
                  </button>
                  <button type="button" class="fv-mus-jump" aria-label="Forward 5 seconds" title="Forward 5 seconds" @click="jump(5)">
                    <ForwardGlyph :size="18" />
                  </button>
                </div>
                <div class="fv-mus-controls-side is-right">
                  <button type="button" :aria-label="muted ? 'Unmute' : 'Mute'" :title="muted ? 'Unmute' : 'Mute'" @click="toggleMute">
                    <VolumeOffGlyph v-if="muted" :size="16" /><VolumeOnGlyph v-else :size="16" />
                  </button>
                </div>
              </div>
            </footer>
          </div>
        </section>
      </div>
    </Teleport>
  </div>
</template>
