<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import LabSection from '../components/LabSection.vue'
import { GalleryGrid, MusicPlayer, VideoPlayer } from 'familiar-vue/gallery'
import type { GalleryItem, MusicTrack, VideoMedia } from 'familiar-vue/gallery'

const columns = ref(2)
const corner = ref(20)
const size = ref<'sm' | 'md' | 'lg'>('md')
const sizes = [
  { id: 'sm', label: 'S', title: 'Small — 760px', width: 760 },
  { id: 'md', label: 'M', title: 'Medium — 1020px', width: 1020 },
  { id: 'lg', label: 'L', title: 'Large — 1280px', width: 1280 },
] as const
const sizeWidth = computed(() => sizes.find((option) => option.id === size.value)?.width ?? 1020)
const galleryRef = ref<InstanceType<typeof GalleryGrid> | null>(null)
const musicRef = ref<InstanceType<typeof MusicPlayer> | null>(null)
const videoRef = ref<InstanceType<typeof VideoPlayer> | null>(null)

const track = ref<MusicTrack | null>(null)
const video = ref<VideoMedia | null>(null)
const audioUrl = ref('')

const LYRICS = `[00:00.00]A quiet signal in the dark
[00:02.40]We build the light from parts
[00:04.80]A little heat behind the glass
[00:07.20]Enough to make it last
[00:09.60]Every note a small horizon
[00:12.00]Every frame a door
[00:14.40]Play it once and let it settle
[00:16.80]Then play it once more`

/* A short generative loop, encoded in the page so the demo has sound
   without shipping a media file: an A-minor arpeggio over a soft pad. */
function buildLoop(): string {
  const rate = 22050
  const seconds = 24
  const frames = rate * seconds
  const samples = new Float32Array(frames)
  const notes = [220, 261.63, 329.63, 392, 329.63, 261.63]
  const beat = 0.375
  for (let i = 0; i < frames; i++) {
    const t = i / rate
    const index = Math.floor(t / beat)
    const note = notes[index % notes.length]
    const local = t - index * beat
    const env = Math.exp(-local * 3.4)
    let sample = Math.sin(2 * Math.PI * note * t) * 0.18 * env
    sample += Math.sin(2 * Math.PI * note * 2 * t) * 0.055 * env
    sample += Math.sin(2 * Math.PI * 110 * t) * 0.045
    sample += Math.sin(2 * Math.PI * 164.81 * t) * 0.035
    samples[i] = Math.tanh(sample * 1.15) * 0.62
  }
  const buffer = new ArrayBuffer(44 + frames * 2)
  const view = new DataView(buffer)
  const text = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i))
  }
  text(0, 'RIFF'); view.setUint32(4, 36 + frames * 2, true); text(8, 'WAVE')
  text(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true)
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true)
  text(36, 'data'); view.setUint32(40, frames * 2, true)
  for (let i = 0; i < frames; i++) {
    view.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), true)
  }
  return URL.createObjectURL(new Blob([view], { type: 'audio/wav' }))
}

const works = computed<GalleryItem[]>(() => [
  {
    id: 'aurora',
    title: 'Aurora Bloom',
    kind: 'image',
    src: '/aurora.svg',
    width: 1200,
    height: 1500,
    meta: 'Today',
    prompt: 'Soft aurora ribbons folding through a midnight sky, wide lens, deep blues and mint highlights, gallery print.',
    description: 'One of six studies from the night-light series. The wall keeps each work at its native ratio, so the opening panel can grow out of the card without a jump.',
  },
  {
    id: 'familiarbox',
    title: 'Familiarbox Intro',
    kind: 'video',
    src: '/gallery/familiarbox-intro.mp4',
    poster: '/ember.svg',
    meta: 'Today',
    description: 'A short brand loop. Pressing play hands the item to the floating video window; theater mode grows that same window out of its corner.',
  },
  {
    id: 'solar-bloom',
    title: 'Solar Bloom',
    kind: 'music',
    src: audioUrl.value,
    cover: '/tide.svg',
    style: 'Ambient · Generative',
    meta: 'Today',
    lyrics: LYRICS,
    description: 'A twenty-four second generative loop, synthesized in the demo. The disc keeps playing while the now-playing panel opens over it.',
  },
  {
    id: 'ember',
    title: 'Ember Field',
    kind: 'image',
    src: '/ember.svg',
    width: 1200,
    height: 900,
    meta: 'Yesterday',
    prompt: 'Low ember light across a quiet field, long exposure, warm orange against cold slate.',
  },
  {
    id: 'tide',
    title: 'Tide Study',
    kind: 'image',
    src: '/tide.svg',
    width: 1200,
    height: 800,
    meta: 'Yesterday',
    description: 'A quieter frame from the same session. The card lifts four pixels on hover; the detail panel does the rest.',
  },
  {
    id: 'ember-drift',
    title: 'Ember Drift',
    kind: 'music',
    src: audioUrl.value,
    cover: '/ember.svg',
    style: 'Downtempo · Instrumental',
    meta: 'Yesterday',
    lyrics: LYRICS,
    description: 'The same loop, a different sleeve. Only one disc lives on screen — a second card swaps the track in place.',
  },
  {
    id: 'night-square',
    title: 'Night Square',
    kind: 'image',
    src: '/aurora.svg',
    width: 1200,
    height: 1200,
    meta: 'Monday',
    prompt: 'Square crop of the aurora series, centred ribbons, generous negative space.',
  },
  {
    id: 'tide-portrait',
    title: 'Tide Portrait',
    kind: 'image',
    src: '/tide.svg',
    width: 1200,
    height: 1400,
    meta: 'Monday',
    description: 'The tallest card in the wall — proof the masonry keeps its rhythm while the corner radius scales with the panel.',
  },
])

/* The detail stage hosts the player itself: pressing play there keeps the
   dialog open. Its collapse button hands the media — at the same second —
   to the floating disc or window and folds the dialog away. */
function videoOf(item: GalleryItem): VideoMedia {
  return { src: item.src ?? '', title: item.title, poster: item.poster }
}

function musicOf(item: GalleryItem): MusicTrack {
  return {
    src: item.src || audioUrl.value,
    title: item.title,
    cover: item.cover,
    style: item.style,
    lyrics: item.lyrics,
  }
}

/* A work opens with its own player in the stage, so a floating one from a
   previous work is dismissed rather than left hovering above the dialog. */
function onOpen() {
  track.value = null
  video.value = null
}

function collapseToPlayer(item: GalleryItem, time: number) {
  galleryRef.value?.close()
  if (item.kind === 'music') {
    video.value = null
    track.value = musicOf(item)
    void nextTick(() => musicRef.value?.startAt(time))
  } else if (item.kind === 'video') {
    track.value = null
    video.value = videoOf(item)
    void nextTick(() => videoRef.value?.startAt(time))
  }
}

onMounted(() => { audioUrl.value = buildLoop() })
onBeforeUnmount(() => {
  if (audioUrl.value) URL.revokeObjectURL(audioUrl.value)
})
</script>

<template>
  <LabSection
    id="gallery"
    index="17"
    title="Gallery & Players"
    package-name="gallery"
    description="A masonry wall of works whose cards open into a detail stage, with the two players able to live inside that stage. The card, the audio disc and the video window all travel to their expanded place with one shared-element animation, then fold back into the exact rect they came from. Open a video or music card: its player is embedded in the stage, so pressing play keeps the dialog open — the player's minimize button hands the media to the floating disc or window instead."
    source-url="https://github.com"
  >
    <template #stage>
      <div class="gallery-stage">
        <GalleryGrid
          ref="galleryRef"
          :items="works"
          :columns="columns"
          :corner="corner"
          :size="size"
          label="Work gallery"
          @open="onOpen"
        >
          <template #stage="{ item }">
            <div class="gallery-embed">
              <VideoPlayer
                v-if="item.kind === 'video'"
                embedded
                :media="videoOf(item)"
                @collapse="(time) => collapseToPlayer(item, time)"
              />
              <MusicPlayer
                v-else-if="item.kind === 'music'"
                embedded
                :track="musicOf(item)"
                @collapse="(time) => collapseToPlayer(item, time)"
              />
            </div>
          </template>
        </GalleryGrid>
      </div>
      <MusicPlayer ref="musicRef" :track="track" :size="size" @close="track = null" />
      <VideoPlayer ref="videoRef" :media="video" :size="size" @close="video = null" />
    </template>

    <template #controls>
      <p class="panel-label">Gallery controls</p>

      <label class="control">
        <span class="control-head"><span>Columns</span><output>{{ columns }}</output></span>
        <input v-model.number="columns" type="range" min="2" max="4" step="1" aria-label="Masonry column count" />
      </label>

      <label class="control">
        <span class="control-head"><span>Corner</span><output>{{ corner }}px</output></span>
        <input v-model.number="corner" type="range" min="8" max="34" step="1" aria-label="Media corner radius" />
      </label>

      <div class="control">
        <div class="control-head"><span>Dialog width</span><output>{{ sizeWidth }}px</output></div>
        <div class="segmented" role="group" aria-label="Dialog width step">
          <button
            v-for="option in sizes"
            :key="option.id"
            type="button"
            :title="option.title"
            :aria-label="option.title"
            :aria-pressed="size === option.id"
            @click="size = option.id"
          >
            {{ option.label }}
          </button>
        </div>
        <p class="size-note">The detail, the now-playing panel and the theater share one width step; each still shrinks to the viewport.</p>
      </div>

      <p class="lab-note">
        Click a card to open it: the panel grows out of the card's rect, carrying its corner radius.
        Video and music cards open with their player embedded in the stage — pressing play keeps the
        dialog open. The player's minimize button hands the media to the floating disc or window at
        the same second, so playback carries on after the dialog folds away.
      </p>
      <p class="lab-note">
        Esc closes the detail, the theater and the now-playing panel. Reduced motion skips the travel
        and opens in place.
      </p>
    </template>
  </LabSection>
</template>

<style scoped>
.size-note {
  margin: 8px 0 0;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.55;
}

.gallery-embed {
  display: flex;
  width: 100%;
  height: 100%;
  align-items: center;
  justify-content: center;
}

.gallery-stage {
  display: flex;
  width: 100%;
  max-width: 760px;
  align-items: flex-start;
  justify-content: center;
}
</style>
