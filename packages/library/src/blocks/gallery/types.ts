/** Gallery — a masonry wall of works whose cards open into a detail stage,
 *  plus the two floating players the stage hands its media to: a compact
 *  audio disc that becomes a now-playing panel, and a video window that
 *  becomes a theater. The card, the disc and the video frame all travel to
 *  their expanded place with one shared-element animation, and travel back
 *  to the exact rect they came from when they close.
 */

/** What a gallery item holds. Default `image`. */
export type GalleryKind = 'image' | 'video' | 'music'

/** Expanded width of the three dialogs, in three steps: `sm` 760px,
 *  `md` 1020px, `lg` 1280px. Every one still shrinks to the viewport.
 *  Default `md`. */
export type GallerySize = 'sm' | 'md' | 'lg'

/** One card in the wall. */
export interface GalleryItem {
  /** Stable key; also passed back on every event. */
  id: string
  /** Caption, detail heading and media accessible name. */
  title: string
  /** Media family. Default `image`. */
  kind?: GalleryKind
  /** Full-size media URL: the image, the video, or the audio track. */
  src?: string
  /** Grid thumbnail for an image. Falls back to `src`. */
  thumbnail?: string
  /** Cover art for music, or the poster of a video when `poster` is absent. */
  cover?: string
  /** Explicit video poster, ahead of `cover` and `thumbnail`. */
  poster?: string
  /** One line under the caption in the grid and beside the kind in detail. */
  meta?: string
  /** Body copy shown in the detail panel. */
  description?: string
  /** Prompt / recipe shown in the detail panel's first block. */
  prompt?: string
  /** Intrinsic width, used with `height` to keep the card's aspect ratio. */
  width?: number
  /** Intrinsic height, used with `width` to keep the card's aspect ratio. */
  height?: number
  /** Music style line, shown in the detail and handed to the music player. */
  style?: string
  /** LRC-formatted lyrics for music, handed to the music player. */
  lyrics?: string
}

/** Appearance tokens shared by the three gallery pieces. Any CSS color
 *  works; `var()` is welcome. Omitted values keep the light/dark defaults. */
export interface GalleryPalette {
  /** Text ink. */
  ink?: string
  /** Secondary text. */
  muted?: string
  /** Card and panel surface. */
  surface?: string
  /** Media wells and the detail stage. */
  sunken?: string
  /** Selection, rings and the play call to action. */
  accent?: string
  /** Detail and theater backdrop. */
  backdrop?: string
}

export interface GalleryGridProps {
  /** The works to show. */
  items?: GalleryItem[]
  /** Masonry column count. Default 3. */
  columns?: number
  /** Gap between cards, in px. Default 14. */
  gap?: number
  /** Media corner radius, in px. Default 20. */
  corner?: number
  /** Accessible name of the detail dialog. Default `Gallery`. */
  label?: string
  /** Width step of the detail dialog: `sm` / `md` / `lg`. Default `md`. */
  size?: GallerySize
  /** Ink, surface and accent overrides. */
  palette?: GalleryPalette
}

/** A track the music player can open. */
export interface MusicTrack {
  /** Audio URL. */
  src: string
  /** Now-playing title. */
  title: string
  /** Cover art URL; without it the disc shows a music glyph. */
  cover?: string
  /** Style / genre line under the title. */
  style?: string
  /** Artist line, shown under the title when `style` is absent. */
  artist?: string
  /** LRC-formatted lyrics. Clicking a line seeks to it. */
  lyrics?: string
}

export interface MusicPlayerProps {
  /** The track to show. Setting it mounts the compact disc. */
  track?: MusicTrack | null
  /** Corner radius of the expanded panel, in px. Default 28. */
  corner?: number
  /** Width step of the now-playing panel: `sm` / `md` / `lg`. Default `md`. */
  size?: GallerySize
  /** Render the now-playing panel in place, inside the host, instead of the
   *  floating disc. The header's collapse button then emits `collapse`
   *  instead of closing. Default false. */
  embedded?: boolean
  /** Start playback as soon as a track arrives. Default false. */
  autoplay?: boolean
  /** Ink, surface and accent overrides. */
  palette?: GalleryPalette
}

/** A video the player can show. */
export interface VideoMedia {
  /** Video URL. */
  src: string
  /** Title shown in the window header. */
  title?: string
  /** Poster URL, shown until the first frame paints. */
  poster?: string
}

export interface VideoPlayerProps {
  /** The video to show. Setting it mounts the floating window. */
  media?: VideoMedia | null
  /** Corner radius, in px. Default 18. */
  corner?: number
  /** Width step of the theater: `sm` / `md` / `lg`. Default `md`. */
  size?: GallerySize
  /** Render the player in place, inside the host, instead of the floating
   *  window. The header's collapse button then emits `collapse` instead of
   *  closing. Default false. */
  embedded?: boolean
  /** Start playback as soon as a video arrives. Default false. */
  autoplay?: boolean
  /** Ink, surface and accent overrides. */
  palette?: GalleryPalette
}
