<script setup lang="ts">
/* ══ Gallery Grid — cards that open into a detail stage ═════════════════
 *
 * A masonry wall of works. Clicking a card captures the card's rect and
 * grows the detail panel out of it: translate, scale and the corner radius
 * all tween from the card to the panel. Closing folds the panel back into
 * the exact rect the card occupied, even if the wall has scrolled away.
 *
 * Image cards open their image. Video and music cards open a poster or
 * cover with a play call to action; pressing it emits `play` so the host
 * can hand the item to <VideoPlayer> / <MusicPlayer>.
 */
import { computed, nextTick, onBeforeUnmount, ref, useSlots } from 'vue'
import {
  CheckGlyph,
  CloseGlyph,
  CopyGlyph,
  ImageGlyph,
  MusicGlyph,
  PlayGlyph,
  VideoGlyph,
} from './icons'
import { ensureGalleryStyles } from './styles'
import {
  DIALOG_WIDTHS,
  animateFromRect,
  animateToRect,
  lockScroll,
  nextFrame,
  paletteStyle,
  trapTab,
  useGalleryTheme,
} from './support'
import type { GalleryGridProps, GalleryItem, GalleryKind } from './types'

defineOptions({ name: 'GalleryGrid' })
ensureGalleryStyles()

const props = withDefaults(defineProps<GalleryGridProps>(), {
  items: () => [],
  columns: 3,
  gap: 14,
  corner: 20,
  label: 'Gallery',
  size: 'md',
  palette: undefined,
})

const emit = defineEmits<{
  open: [item: GalleryItem]
  close: []
  play: [item: GalleryItem]
}>()

defineSlots<{
  /** Video and music details: the media column. Host a player here to play
   *  in place; the built-in poster and play button step aside. */
  stage(props: { item: GalleryItem; close: () => void }): unknown
  /** Side column of the detail, under the heading. */
  detail(props: { item: GalleryItem; close: () => void }): unknown
  /** Shown instead of the empty state. */
  empty(): unknown
}>()

const theme = useGalleryTheme()
const slots = useSlots()
const active = ref<GalleryItem | null>(null)
const panelRef = ref<HTMLDivElement | null>(null)
const closeButtonRef = ref<HTMLButtonElement | null>(null)
const closing = ref(false)
const copied = ref(false)
const failed = ref(new Set<string>())
let sourceRect: DOMRect | null = null
let releaseScroll: (() => void) | null = null
let closeFallback: ReturnType<typeof setTimeout> | undefined
let copyTimer: ReturnType<typeof setTimeout> | undefined
/** Bumped on every open and close, so a fold-back still settling from the
 *  previous item cannot tear down the one that just opened. */
let closeToken = 0

const rootStyle = computed(() => ({
  ...paletteStyle(props.palette),
  '--fv-gal-cols': String(Math.max(1, props.columns)),
  '--fv-gal-gap': `${Math.max(0, props.gap)}px`,
  '--fv-gal-corner': `${Math.max(0, props.corner)}px`,
  '--fv-gal-detail-corner': `${Math.max(0, props.corner) + 8}px`,
  '--fv-dialog-w': DIALOG_WIDTHS[props.size],
}))

const kindOf = (item: GalleryItem): GalleryKind => item.kind ?? 'image'
const kindLabel = (item: GalleryItem) => ({
  image: 'Image',
  video: 'Video',
  music: 'Music',
})[kindOf(item)]
const imageSrc = (item: GalleryItem) => item.thumbnail || item.src || ''
const stageImage = (item: GalleryItem) => item.src || item.thumbnail || ''
const coverOf = (item: GalleryItem) => item.cover || item.poster || item.thumbnail || ''
const posterOf = (item: GalleryItem) => item.poster || item.cover || item.thumbnail || ''
const ratioOf = (item: GalleryItem) =>
  kindOf(item) === 'image' && item.width && item.height ? `${item.width} / ${item.height}` : undefined
const ctaLabel = (item: GalleryItem) =>
  kindOf(item) === 'video' ? 'Play video' : kindOf(item) === 'music' ? 'Play track' : ''
/** A host stage (usually a player) replaces the poster and its play button. */
const hostStage = computed(() => !!slots.stage)
const hint = computed(() => {
  if (!active.value) return ''
  if (kindOf(active.value) === 'image') return 'Opened from the wall · Esc to close'
  return hostStage.value ? 'Plays right here · Esc to close' : 'The player floats where you left the wall'
})

function open(item: GalleryItem, event?: Event) {
  closeToken += 1
  clearTimeout(closeFallback)
  // A detail still folding away may hold the scroll lock; hand it back before
  // the new one takes it, or the lock would be acquired twice and released once.
  releaseScroll?.()
  releaseScroll = null
  const target = event?.currentTarget instanceof HTMLElement ? event.currentTarget.closest('article') : null
  sourceRect = target?.getBoundingClientRect() ?? null
  closing.value = false
  active.value = item
  emit('open', item)
  void openAnimation()
}

function finishClose() {
  clearTimeout(closeFallback)
  releaseScroll?.()
  releaseScroll = null
  window.removeEventListener('keydown', onKeydown)
  active.value = null
  closing.value = false
  copied.value = false
  emit('close')
}

function close() {
  if (!active.value || closing.value) return
  closing.value = true
  const token = ++closeToken
  const element = panelRef.value
  const animation = element ? animateToRect(element, sourceRect, { opacity: 0, duration: 320 }) : null
  if (!animation) { finishClose(); return }
  const finish = () => { if (token === closeToken) finishClose() }
  animation.onfinish = finish
  animation.oncancel = finish
  closeFallback = setTimeout(finish, 520)
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    close()
    return
  }
  trapTab(event, panelRef.value)
}

async function openAnimation() {
  const token = closeToken
  releaseScroll = lockScroll()
  window.addEventListener('keydown', onKeydown)
  await nextTick()
  requestAnimationFrame(() => closeButtonRef.value?.focus({ preventScroll: true }))
  // Let the panel paint at its final size first; the tween is then pure
  // compositor work (transform + opacity) with no repaint of its contents.
  await nextFrame()
  const element = panelRef.value
  if (element && active.value && token === closeToken) animateFromRect(element, sourceRect, { opacity: 0.8, duration: 440 })
}

function play(item: GalleryItem) {
  emit('play', item)
}

async function copyPrompt(item: GalleryItem) {
  if (!item.prompt) return
  try {
    await navigator.clipboard.writeText(item.prompt)
    copied.value = true
  } catch {
    copied.value = false
  }
  clearTimeout(copyTimer)
  copyTimer = setTimeout(() => { copied.value = false }, 1800)
}

function markFailed(id: string) {
  failed.value = new Set(failed.value).add(id)
}

onBeforeUnmount(() => {
  releaseScroll?.()
  window.removeEventListener('keydown', onKeydown)
  clearTimeout(closeFallback)
  clearTimeout(copyTimer)
})

defineExpose({ close, open })
</script>

<template>
  <div class="fv-gal-root" :data-theme="theme" :style="rootStyle">
    <div v-if="items.length" class="fv-gal-grid" role="list">
      <article
        v-for="item in items"
        :key="item.id"
        class="fv-gal-card"
        :class="`is-${kindOf(item)}`"
        role="listitem"
      >
        <div class="fv-gal-frame">
          <div class="fv-gal-media" :class="{ 'has-ratio': ratioOf(item) }" :style="ratioOf(item) ? { aspectRatio: ratioOf(item) } : undefined">
            <template v-if="kindOf(item) === 'image'">
              <img
                v-if="imageSrc(item) && !failed.has(item.id)"
                :src="imageSrc(item)"
                :alt="item.title"
                loading="lazy"
                @error="markFailed(item.id)"
              />
              <div v-else class="fv-gal-placeholder">
                <ImageGlyph :size="26" />
                <span>{{ item.title }}</span>
              </div>
            </template>
            <div v-else-if="kindOf(item) === 'video'" class="fv-gal-poster" :class="{ 'has-poster': posterOf(item) }">
              <img v-if="posterOf(item)" :src="posterOf(item)" alt="" loading="lazy" />
              <span v-else class="fv-gal-poster-glow"><VideoGlyph :size="30" /></span>
              <span class="fv-gal-play-chip" aria-hidden="true"><PlayGlyph :size="17" /></span>
            </div>
            <div v-else class="fv-gal-music-art">
              <img v-if="coverOf(item)" :src="coverOf(item)" alt="" loading="lazy" />
              <template v-else>
                <MusicGlyph :size="34" />
                <span>{{ item.title }}</span>
              </template>
            </div>
            <span class="fv-gal-kind" aria-hidden="true">{{ kindLabel(item) }}</span>
          </div>
          <div class="fv-gal-caption">
            <strong :title="item.title">{{ item.title }}</strong>
            <span>{{ item.meta || kindLabel(item) }}</span>
          </div>
          <button
            type="button"
            class="fv-gal-open"
            :aria-label="`Open ${item.title}`"
            @click="open(item, $event)"
          />
        </div>
      </article>
    </div>
    <div v-else class="fv-gal-empty"><slot name="empty">No works yet.</slot></div>

    <Teleport to="body">
      <div
        v-if="active"
        class="fv-gal-detail"
        :class="{ 'is-closing': closing }"
        :data-theme="theme"
        :style="rootStyle"
        role="dialog"
        aria-modal="true"
        :aria-label="`${kindLabel(active)} detail: ${active.title}`"
      >
        <button type="button" class="fv-gal-backdrop" :aria-label="`Close ${label} detail`" @click="close" />
        <div ref="panelRef" class="fv-gal-panel">
          <section
            class="fv-gal-stage"
            :class="{ 'has-host-stage': hostStage && kindOf(active) !== 'image' }"
            :aria-label="`${active.title} media`"
          >
            <template v-if="kindOf(active) === 'image'">
              <img
                v-if="stageImage(active) && !failed.has(active.id)"
                class="fv-gal-stage-media"
                :src="stageImage(active)"
                :alt="active.title"
                @error="markFailed(active.id)"
              />
              <div v-else class="fv-gal-stage-missing">
                <ImageGlyph :size="30" />
                <span>Image unavailable</span>
              </div>
            </template>
            <slot v-else-if="hostStage" name="stage" :item="active" :close="close" />
            <div v-else-if="kindOf(active) === 'video'" class="fv-gal-stage-poster">
              <img v-if="posterOf(active)" :src="posterOf(active)" alt="" />
              <button type="button" class="fv-gal-big-play" @click="play(active)">
                <PlayGlyph :size="18" />Play video
              </button>
            </div>
            <div v-else class="fv-gal-stage-music">
              <div class="fv-gal-stage-cover">
                <img v-if="coverOf(active)" :src="coverOf(active)" alt="" />
                <span v-else class="fv-gal-stage-glyph"><MusicGlyph :size="62" /></span>
              </div>
              <div class="fv-gal-stage-meta">
                <strong>{{ active.title }}</strong>
                <span>{{ active.style || active.meta || 'Original music' }}</span>
              </div>
              <button type="button" class="fv-gal-big-play" @click="play(active)">
                <PlayGlyph :size="18" />Play track
              </button>
            </div>
          </section>

          <aside class="fv-gal-side">
            <header class="fv-gal-head">
              <div>
                <span class="fv-gal-kicker">{{ kindLabel(active) }}<template v-if="active.meta"> · {{ active.meta }}</template></span>
                <h2>{{ active.title }}</h2>
              </div>
              <button ref="closeButtonRef" type="button" class="fv-gal-close" aria-label="Close detail" @click="close">
                <CloseGlyph :size="17" />
              </button>
            </header>

            <div class="fv-gal-scroll">
              <slot name="detail" :item="active" :close="close">
                <section v-if="active.prompt" class="fv-gal-block">
                  <div class="fv-gal-block-head">
                    <span>Prompt</span>
                    <button type="button" class="fv-gal-copy" @click="copyPrompt(active)">
                      <CheckGlyph v-if="copied" :size="12" /><CopyGlyph v-else :size="12" />
                      {{ copied ? 'Copied' : 'Copy' }}
                    </button>
                  </div>
                  <p class="fv-gal-prompt">{{ active.prompt }}</p>
                </section>
                <section v-if="active.description" class="fv-gal-block">
                  <div class="fv-gal-block-head"><span>About</span></div>
                  <p class="fv-gal-text">{{ active.description }}</p>
                </section>
                <dl class="fv-gal-params">
                  <div><dt>Type</dt><dd>{{ kindLabel(active) }}</dd></div>
                  <div v-if="active.width && active.height"><dt>Size</dt><dd>{{ active.width }} × {{ active.height }}</dd></div>
                  <div v-if="active.style"><dt>Style</dt><dd>{{ active.style }}</dd></div>
                </dl>
              </slot>
            </div>

            <footer class="fv-gal-foot">
              <button v-if="ctaLabel(active) && !hostStage" type="button" class="fv-gal-cta" @click="play(active)">
                <PlayGlyph :size="17" />{{ ctaLabel(active) }}
              </button>
              <p class="fv-gal-hint">{{ hint }}</p>
            </footer>
          </aside>
        </div>
      </div>
    </Teleport>
  </div>
</template>
