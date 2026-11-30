import GalleryGridRoot from './GalleryGrid.vue'
import MusicPlayerRoot from './MusicPlayer.vue'
import VideoPlayerRoot from './VideoPlayer.vue'

/** A masonry wall of works. Clicking a card grows its detail panel out of
 *  the card's own rect and folds it back on close. Video and music cards
 *  open a poster stage whose play call to action emits `play`, ready to be
 *  handed to the players below.
 *
 *  ```
 *  <GalleryGrid :items="works" @play="openMedia" />
 *  <MusicPlayer ref="music" :track="track" />
 *  <VideoPlayer ref="video" :media="video" />
 *  ```
 */
export const GalleryGrid = GalleryGridRoot

/** A compact audio disc — artwork, progress ring, hover controls — that
 *  expands into a now-playing panel with lyrics and transport. */
export const MusicPlayer = MusicPlayerRoot

/** A floating video window that becomes a theater, keeping the same video
 *  element; picture-in-picture and fullscreen included. */
export const VideoPlayer = VideoPlayerRoot

export type {
  GalleryGridProps,
  GalleryItem,
  GalleryKind,
  GalleryPalette,
  GallerySize,
  MusicPlayerProps,
  MusicTrack,
  VideoMedia,
  VideoPlayerProps,
} from './types'

export { ensureGalleryStyles } from './styles'
