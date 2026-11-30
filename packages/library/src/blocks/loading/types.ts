/** Cloud Loading — a full-screen loading overlay of procedural clouds that
 *  gathers over the page, holds while the work runs, and evaporates when it
 *  ends. Pairs with the plain `Loading` spinner from the same family.
 */

/** Visual state of the cloud overlay. `holding` means the screen is fully
 *  covered and the loading content is shown. */
export type CloudLoadingPhase =
  | 'gathering'
  | 'holding'
  | 'dissipating'
  | 'idle'

/** How big the plain spinner renders. */
export type LoadingSize = 'sm' | 'md' | 'lg'

export interface LoadingProps {
  /** Text under the spinner. Default `'Loading'`. */
  label?: string
  /** Completion 0–100; omit for an indeterminate spinner. Default `null`. */
  progress?: number | null
  /** Spinner size. Default `'md'`. */
  size?: LoadingSize
}

/** A light band that laps the border of whatever it wraps — a button or
 *  input — brightening and dimming on a regular breath. */
export interface BreathingRingProps {
  /** Light the band while true. Default `true`. */
  active?: boolean
  /** Band colour as any CSS color. Default `'#8ab4ff'`. */
  color?: string
  /** Seconds for one full lap around the child. Default `2.6`. */
  speed?: number
  /** Seconds for one breath (brightness cycle). Default `2.6`. */
  duration?: number
  /** Band thickness in pixels. Default `2`. */
  thickness?: number
  /** Corner radius as a px number or CSS length. Defaults to the child's
   *  own border-radius. */
  radius?: string | number
  /** Outer glow blur in pixels. Default `6`. */
  glow?: number
  /** Hold the band still when `prefers-reduced-motion: reduce` is set.
   *  Default `true`. */
  respectReducedMotion?: boolean
}

export interface CloudLoadingProps {
  /** v-model — true while the work runs. The clouds gather when it turns
   *  true and dissipate when it turns false. Default `true`. */
  modelValue?: boolean
  /** Text shown once the screen is covered. Default `'Loading'`. */
  label?: string
  /** Completion 0–100; shows a thin meter and the percentage. Omit for an
   *  indeterminate load. Default `null`. */
  progress?: number | null
  /** Draw the spinner above the fog. Default `true`. */
  showSpinner?: boolean
  /** Cover the whole viewport (`true`) or the nearest positioned ancestor
   *  (`false`). Default `true`. */
  fullscreen?: boolean
  /** Stack height of the overlay. Default `2000`. */
  zIndex?: number
  /** Freeze page scrolling while the clouds are up. Default `true`. */
  lockScroll?: boolean
  /** Clouds stream in over this many milliseconds. Default `1600`. */
  gatherDuration?: number
  /** The fog evaporates over this many milliseconds. Default `1400`. */
  dissipateDuration?: number
  /** Drift speed of the clouds (0 to 5). Default `0.5`. */
  speed?: number
  /** How sharply cloud shapes condense (0 to 16). Default `2.2`. */
  density?: number
  /** Cloud pattern scale (0.3 to 3). Lower values make bigger clouds.
   *  Default `1`. */
  scale?: number
  /** Peak fog opacity once covered (0 to 1). Default `0.96`. */
  opacity?: number
  /** Render resolution fraction (0.2 to 1). Default `0.66`. */
  quality?: number
  /** Cloud tint as any CSS color, or `'auto'` to resolve the page
   *  background so the fog melts into it. Default `'auto'`. */
  color?: 'auto' | string
  /** Skip the animations when `prefers-reduced-motion: reduce` is set.
   *  Default `true`. */
  respectReducedMotion?: boolean
}

/** What the default slot is handed. */
export interface CloudLoadingSlotProps {
  /** Visual state of the overlay. */
  phase: CloudLoadingPhase
  /** Rounded progress 0–100, or `null` while indeterminate. */
  progress: number | null
}
