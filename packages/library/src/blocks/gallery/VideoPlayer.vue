<script setup lang="ts">
/* ══ Video Player — a floating window that becomes a theater ═════════════
 *
 * A small window sits at the corner while a video is loaded: poster or first
 * frame, a play pause overlay, and transport that fades in on hover. Theater
 * keeps the same element and grows the frame out of its own rect; collapsing
 * folds it back. Picture-in-picture and fullscreen are on the header.
 */
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import {
  CloseGlyph,
  MaximizeGlyph,
  MinimizeGlyph,
  PauseGlyph,
  PipGlyph,
  PlayGlyph,
  VideoGlyph,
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
  trapTab,
  useGalleryTheme,
} from './support'
import type { VideoPlayerProps } from './types'

defineOptions({ name: 'VideoPlayer' })
ensureGalleryStyles()

const props = withDefaults(defineProps<VideoPlayerProps>(), {
  media: null,
  corner: 18,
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
const frameRef = ref<HTMLDivElement | null>(null)
const videoEl = ref<HTMLVideoElement | null>(null)
const theaterButtonRef = ref<HTMLButtonElement | null>(null)
const theater = ref(false)
const closing = ref(false)
const playing = ref(false)
const current = ref(0)
const duration = ref(0)
const muted = ref(false)
const hovered = ref(false)
let sourceRect: DOMRect | null = null
let releaseScroll: (() => void) | null = null
let closeFallback: ReturnType<typeof setTimeout> | undefined
let pendingStart: number | null = null
/** Bumped on every theater change, so a fold-back still settling cannot
 *  tear down a theater that was reopened in the meantime. */
let phaseToken = 0

const rootStyle = computed(() => ({
  ...paletteStyle(props.palette),
  '--fv-vid-corner': `${Math.max(0, props.corner)}px`,
  '--fv-dialog-w': DIALOG_WIDTHS[props.size],
}))
const title = computed(() => props.media?.title || 'Untitled video')
const progress = computed(() =>
  duration.value > 0 ? Math.min(100, Math.max(0, (current.value / duration.value) * 100)) : 0,
)
const sliderBackground = computed(() =>
  `linear-gradient(to right, #fff ${progress.value}%, rgba(255, 255, 255, 0.26) ${progress.value}%)`,
)

function onPlay() { playing.value = true }
function onPause() { playing.value = false }
function onEnded() { playing.value = false; current.value = duration.value }
function onTime() {
  const element = videoEl.value
  if (!element) return
  current.value = element.currentTime
  if (Number.isFinite(element.duration)) duration.value = element.duration
}
function onMeta() {
  const element = videoEl.value
  if (!element) return
  if (Number.isFinite(element.duration)) duration.value = element.duration
  element.muted = muted.value
  if (applyPendingStart()) return
  if (props.autoplay && element.paused) void element.play().catch(() => { playing.value = false })
}

/** Resume at a handed-over position once the media can seek. */
function applyPendingStart(): boolean {
  const element = videoEl.value
  if (!element || pendingStart === null) return false
  const time = pendingStart
  pendingStart = null
  if (element.readyState < 1) { pendingStart = time; return false }
  try { element.currentTime = time } catch { /* seek not ready */ }
  void element.play().catch(() => { playing.value = false })
  return true
}

watch(() => props.media?.src, async () => {
  current.value = 0
  duration.value = 0
  playing.value = false
  muted.value = false
  await nextTick()
  const element = videoEl.value
  if (!element) return
  element.load()
  element.muted = muted.value
  if (props.autoplay) void element.play().catch(() => { playing.value = false })
})

function start() {
  const element = videoEl.value
  if (!element) return
  void element.play().catch(() => { playing.value = false })
}

function toggle() {
  const element = videoEl.value
  if (!element) return
  if (element.paused) start()
  else element.pause()
}

function seek(time: number) {
  const element = videoEl.value
  const next = Math.min(duration.value || time, Math.max(0, time))
  if (element) element.currentTime = next
  current.value = next
}

function toggleMute() {
  muted.value = !muted.value
  const element = videoEl.value
  if (element) element.muted = muted.value
}

function releasePanel() {
  releaseScroll?.()
  releaseScroll = null
  window.removeEventListener('keydown', onKeydown)
}

/** Play from a handed-over second, used when the floating window takes over
 *  from an embedded stage. */
function startAt(time: number) {
  pendingStart = Math.max(0, Number.isFinite(time) ? time : 0)
  applyPendingStart()
}

/** Embedded: hand the video back to the host's floating window. */
function collapseToPlayer() {
  videoEl.value?.pause()
  emit('collapse', current.value)
}

function expand() {
  if (!props.media || theater.value || props.embedded) return
  const token = ++phaseToken
  clearTimeout(closeFallback)
  // The frame survives the mode switch, so any tween still holding a final
  // frame would both mis-measure the window and fight the new tween.
  frameRef.value?.getAnimations().forEach((animation) => animation.cancel())
  sourceRect = frameRef.value?.getBoundingClientRect() ?? null
  closing.value = false
  theater.value = true
  emit('expand', true)
  releaseScroll = lockScroll()
  window.addEventListener('keydown', onKeydown)
  void (async () => {
    await nextTick()
    requestAnimationFrame(() => theaterButtonRef.value?.focus({ preventScroll: true }))
    await nextFrame()
    const element = frameRef.value
    if (element && theater.value && token === phaseToken) animateFromRect(element, sourceRect, { opacity: 0.8, duration: 440 })
  })()
}

function collapse() {
  if (!theater.value || closing.value) return
  closing.value = true
  const token = ++phaseToken
  const element = frameRef.value
  const animation = element ? animateToRect(element, sourceRect, { opacity: 1, duration: 320 }) : null
  let done = false
  const finish = () => {
    if (done || token !== phaseToken) return
    done = true
    clearTimeout(closeFallback)
    // Drop the pinned final frame before the frame falls back to the small
    // layout; otherwise the window would stay shrunk and offset.
    frameRef.value?.getAnimations().forEach((item) => item.cancel())
    theater.value = false
    closing.value = false
    releasePanel()
    emit('expand', false)
  }
  if (!animation) { finish(); return }
  animation.onfinish = finish
  animation.oncancel = finish
  closeFallback = setTimeout(finish, 520)
}

function closePlayer() {
  phaseToken += 1
  clearTimeout(closeFallback)
  const element = videoEl.value
  if (element) {
    element.pause()
    element.removeAttribute('src')
    element.load()
  }
  theater.value = false
  playing.value = false
  releasePanel()
  emit('close')
}

function togglePip() {
  const element = videoEl.value
  if (!element) return
  try {
    if (document.pictureInPictureElement) void document.exitPictureInPicture()
    else void element.requestPictureInPicture()
  } catch { /* not supported */ }
}

function toggleFullscreen() {
  const frame = frameRef.value
  if (!frame) return
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
  else void frame.requestFullscreen().catch(() => {})
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    collapse()
    return
  }
  trapTab(event, frameRef.value)
}

onBeforeUnmount(() => {
  releasePanel()
  clearTimeout(closeFallback)
})

defineExpose({ expand, collapse, toggle, start, startAt, close: closePlayer })
</script>

<template>
  <div
    v-if="media"
    class="fv-vid"
    :class="{ 'is-theater': theater, 'is-closing': closing, 'is-embedded': embedded }"
    :data-theme="theme"
    :style="rootStyle"
    @mouseenter="hovered = true"
    @mouseleave="hovered = false"
  >
    <button v-if="theater && !embedded" type="button" class="fv-vid-backdrop" aria-label="Collapse video player" @click="collapse" />
    <div ref="frameRef" class="fv-vid-frame">
      <header class="fv-vid-header" :class="{ 'is-visible': hovered || !playing }">
        <div class="fv-vid-title">
          <span class="fv-vid-badge"><VideoGlyph :size="11" />{{ theater ? 'Theater' : 'Video' }}</span>
          <span class="fv-vid-name" :title="title">{{ title }}</span>
        </div>
        <div class="fv-vid-actions">
          <button v-if="!embedded" type="button" class="fv-vid-icon-btn" title="Picture in picture" aria-label="Picture in picture" @click="togglePip">
            <PipGlyph :size="14" />
          </button>
          <button
            v-if="embedded"
            type="button"
            class="fv-vid-icon-btn"
            title="Collapse to player"
            aria-label="Collapse to player"
            @click="collapseToPlayer"
          >
            <MinimizeGlyph :size="14" />
          </button>
          <button
            v-if="theater"
            ref="theaterButtonRef"
            type="button"
            class="fv-vid-icon-btn"
            title="Collapse to window"
            aria-label="Collapse to window"
            @click="collapse"
          >
            <MinimizeGlyph :size="14" />
          </button>
          <button v-else-if="!embedded" type="button" class="fv-vid-icon-btn" title="Theater mode" aria-label="Theater mode" @click="expand">
            <MaximizeGlyph :size="14" />
          </button>
          <button v-if="!embedded" type="button" class="fv-vid-icon-btn is-danger" title="Close player" aria-label="Close player" @click="closePlayer">
            <CloseGlyph :size="15" />
          </button>
        </div>
      </header>

      <div class="fv-vid-stage" @click="toggle">
        <video
          ref="videoEl"
          class="fv-vid-el"
          :src="media.src"
          :poster="media.poster"
          playsinline
          preload="auto"
          @play="onPlay"
          @pause="onPause"
          @ended="onEnded"
          @timeupdate="onTime"
          @loadedmetadata="onMeta"
        />
        <div v-if="!playing" class="fv-vid-pause" aria-hidden="true">
          <span><PlayGlyph :size="22" /></span>
        </div>
      </div>

      <div class="fv-vid-controls" :class="{ 'is-visible': hovered || !playing }">
        <div class="fv-vid-progress">
          <input
            class="fv-vid-slider"
            type="range"
            min="0"
            :max="duration || 100"
            step="0.1"
            :value="Math.min(current, duration || 100)"
            aria-label="Playback position"
            :style="{ background: sliderBackground }"
            @input="seek(Number(($event.target as HTMLInputElement).value))"
            @click.stop
          />
        </div>
        <div class="fv-vid-buttons">
          <div class="fv-vid-buttons-left">
            <button type="button" class="fv-vid-btn" :aria-label="playing ? 'Pause' : 'Play'" :title="playing ? 'Pause' : 'Play'" @click.stop="toggle">
              <PauseGlyph v-if="playing" :size="16" /><PlayGlyph v-else :size="16" />
            </button>
            <span class="fv-vid-time">{{ formatTime(current) }} / {{ formatTime(duration) }}</span>
          </div>
          <div class="fv-vid-buttons-right">
            <button type="button" class="fv-vid-btn" :aria-label="muted ? 'Unmute' : 'Mute'" :title="muted ? 'Unmute' : 'Mute'" @click.stop="toggleMute">
              <VolumeOffGlyph v-if="muted" :size="16" /><VolumeOnGlyph v-else :size="16" />
            </button>
            <button v-if="theater" type="button" class="fv-vid-btn" title="Collapse to window" aria-label="Collapse to window" @click.stop="collapse">
              <MinimizeGlyph :size="16" />
            </button>
            <button v-else-if="!embedded" type="button" class="fv-vid-btn" title="Theater mode" aria-label="Theater mode" @click.stop="expand">
              <MaximizeGlyph :size="16" />
            </button>
            <button type="button" class="fv-vid-btn" title="Fullscreen" aria-label="Fullscreen" @click.stop="toggleFullscreen">
              <MaximizeGlyph :size="16" />
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
