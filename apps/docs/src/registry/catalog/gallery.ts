import type { ComponentMeta } from '../types'

export const gallery: ComponentMeta = {
  slug: 'gallery',
  name: 'Gallery & Players',
  packageName: 'gallery',
  importPath: 'familiar-vue/gallery',
  importNames: ['GalleryGrid', 'MusicPlayer', 'VideoPlayer'],
  description: 'A masonry wall whose cards open into a detail stage, plus the audio disc and video window the stage hands its media to — all sharing one grow-from-the-rect animation.',
  longDescription:
    'Three pieces that behave as one motion. The wall is a masonry of work cards: image, video poster or music sleeve, each with a caption and a hairline frame that lifts four pixels under the pointer. Pressing a card captures its bounding rect and grows the detail panel out of it — translate, scale and corner radius all tween from the card — then folds the panel back into that exact rect when it closes. Video and music cards can host their player right in the stage through the `stage` slot, so pressing play keeps the dialog open; the minimize button then hands the media on at the same second to the floating pieces: a compact audio disc with turning artwork, a progress ring and controls that slide out on hover, which expands into a now-playing panel with an LRC lyric list that seeks on click; and a floating video window with hover transport, picture-in-picture, fullscreen and a theater mode that keeps the same video element. Both players animate from their own rect and back. Esc closes the detail, the theater and the now-playing panel; reduced motion opens everything in place. The detail, the now-playing panel and the theater share three width steps — sm 760px, md 1020px, lg 1280px — each still shrinking to fit the viewport.',
  category: 'Interface',
  tags: ['gallery', 'masonry', 'cards', 'shared element', 'flip', 'detail', 'music', 'audio', 'video', 'player', 'lyrics', 'theater'],
  status: 'beta',
  sourceUrl: 'https://github.com',
  runtime: 'DOM',
  featured: false,
  props: [
    { name: 'items', type: 'GalleryItem[]', description: 'The works. Each item carries id, title, kind (`image` | `video` | `music`), src, thumbnail / cover / poster, meta, description, prompt and an optional width × height ratio.' },
    { name: 'columns', type: 'number', defaultValue: '3', description: 'Masonry column count. Collapses to one column under 560px.' },
    { name: 'gap', type: 'number', defaultValue: '14', description: 'Gap between cards, in px.' },
    { name: 'corner', type: 'number', defaultValue: '20', description: 'Media corner radius, in px. The detail panel inherits it plus eight.' },
    { name: 'label', type: 'string', defaultValue: "'Gallery'", description: 'Accessible name of the detail dialog.' },
    { name: 'size', type: "'sm' | 'md' | 'lg'", defaultValue: "'md'", description: 'All three pieces: the expanded width step. `sm` 760px, `md` 1020px, `lg` 1280px. Each still shrinks to fit the viewport, and below 880px the panels take the full screen.' },
    { name: 'palette', type: 'GalleryPalette', description: 'Ink, muted, surface, sunken, accent and backdrop colors. Shared by all three pieces.' },
    { name: '@open', type: 'GalleryItem', description: 'Fires when a card opens its detail.' },
    { name: '@close', type: 'void', description: 'Fires after the detail has folded back into its card.' },
    { name: '@play', type: 'GalleryItem', description: 'Fires from the built-in play call to action of a video or music card — hand the item to a player. The button is hidden when a `stage` slot is provided.' },
    { name: 'track', type: 'MusicTrack | null', description: 'MusicPlayer: the track to show. Setting it mounts the compact disc; nesting `lyrics` as LRC adds the lyric list.' },
    { name: 'media', type: 'VideoMedia | null', description: 'VideoPlayer: the video to show. Setting it mounts the floating window.' },
    { name: 'autoplay', type: 'boolean', defaultValue: 'false', description: 'Both players: start playback as soon as a track or video arrives.' },
    { name: 'embedded', type: 'boolean', defaultValue: 'false', description: 'Both players: render the player in place inside a host stage (the grid\'s `stage` slot) instead of the floating disc or window. Pressing play then keeps the dialog open; the header\'s minimize button emits `collapse` instead of closing. Call `startAt(seconds)` on a floating player to resume at that point.' },
    { name: '@expand', type: 'boolean', description: 'Both players: fires when the now-playing panel or the theater opens (`true`) or folds back (`false`).' },
    { name: '@collapse', type: 'number', description: 'Both players: fires from an embedded player\'s minimize button with the current playback time, ready to hand to a floating player.' },
  ],
  usage: `<script setup lang="ts">
import { nextTick, ref } from 'vue'
import { GalleryGrid, MusicPlayer, VideoPlayer } from 'familiar-vue/gallery'
import type { GalleryItem, MusicTrack, VideoMedia } from 'familiar-vue/gallery'

const works: GalleryItem[] = [
  { id: 'one', title: 'Aurora Bloom', kind: 'image', src: '/aurora.jpg', width: 1200, height: 1500 },
  { id: 'two', title: 'Intro Loop', kind: 'video', src: '/intro.mp4', poster: '/poster.jpg' },
  { id: 'three', title: 'Solar Bloom', kind: 'music', cover: '/cover.jpg', style: 'Ambient' },
]

const track = ref<MusicTrack | null>(null)
const video = ref<VideoMedia | null>(null)
const music = ref<InstanceType<typeof MusicPlayer> | null>(null)
const player = ref<InstanceType<typeof VideoPlayer> | null>(null)

/* The stage player's minimize button hands over the time it reached, so the
   floating player picks the media up where the dialog left it. */
function handOff(item: GalleryItem, at: number) {
  if (item.kind === 'music') {
    track.value = { src: '/track.mp3', title: item.title, cover: item.cover }
    nextTick(() => music.value?.startAt(at))
  } else if (item.kind === 'video') {
    video.value = { src: item.src!, title: item.title, poster: item.poster }
    nextTick(() => player.value?.startAt(at))
  }
}
</script>

<template>
  <GalleryGrid :items="works" :columns="3" size="md">
    <template #stage="{ item }">
      <VideoPlayer
        v-if="item.kind === 'video'"
        embedded
        :media="{ src: item.src!, title: item.title, poster: item.poster }"
        @collapse="handOff(item, $event)"
      />
      <MusicPlayer
        v-else-if="item.kind === 'music'"
        embedded
        :track="{ src: '/track.mp3', title: item.title, cover: item.cover }"
        @collapse="handOff(item, $event)"
      />
    </template>
  </GalleryGrid>
  <MusicPlayer ref="music" :track="track" size="md" @close="track = null" />
  <VideoPlayer ref="player" :media="video" size="md" @close="video = null" />
</template>`,
  preview: { kind: 'gallery', accent: '#5856d6' },
  demo: () => import('../../demos/GalleryDemo.vue'),
}
