/** Theme Reveal — a themed surface that swaps palettes with a circular reveal.
 *
 *  The incoming theme is uncovered by a circle growing out of the point the
 *  user clicked — or the centre, or any corner. The circle is clipped to the
 *  component's own box, so the rest of the page never repaints.
 *
 *  It leans on the View Transitions API for the old/new snapshots. Where that
 *  is unavailable — or where the user asks for reduced motion — the palette
 *  swaps in one frame with no animation at all.
 */

/** Where the reveal circle starts inside the surface.
 *
 *  `pointer` follows the click that triggered the change; when a change is
 *  triggered without pointer coordinates (a keyboard press, a script call) it
 *  falls back to the centre.
 */
export type ThemeRevealOrigin =
  | 'pointer'
  | 'center'
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right'

/** Which way the reveal reads.
 *
 *  `expand` grows the incoming theme out of the origin, over the outgoing one.
 *  `collapse` pulls the outgoing theme into the origin, uncovering the
 *  incoming theme behind it.
 */
export type ThemeRevealDirection = 'expand' | 'collapse'

export interface ThemeRevealProps {
  /** Themes to cycle through when `toggle()` is called. Default `['dark', 'light']`. */
  themes?: string[]
  /** Theme written on the surface before any v-model value exists. Default `'dark'`. */
  defaultTheme?: string
  /** Attribute written on the surface with the current theme. Default `'data-theme'`.
   *  Pass an empty string to write nothing and drive appearance with the slot prop instead. */
  attribute?: string
  /** Reveal duration in milliseconds. Default `480`. */
  duration?: number
  /** Any CSS easing for the circle. Default `cubic-bezier(0.22, 1, 0.36, 1)`. */
  easing?: string
  /** Where the circle starts. Default `'pointer'`. */
  origin?: ThemeRevealOrigin
  /** Grow the incoming theme (`expand`) or pull the outgoing theme in (`collapse`).
   *  Default `'expand'`. */
  direction?: ThemeRevealDirection
  /** Ignore `toggle()` and `setTheme()` calls. Default `false`. */
  disabled?: boolean
  /** Skip the animation when `prefers-reduced-motion: reduce` is set. Default `true`. */
  respectReducedMotion?: boolean
}

export interface ThemeRevealChange {
  /** The theme that is now applied. */
  theme: string
  /** The theme it replaced. */
  previous: string
}

/** What the default slot is handed. */
export interface ThemeRevealSlotProps {
  /** The current theme. */
  theme: string
  /** True while a reveal is running; further calls are ignored until it ends. */
  busy: boolean
  /** Advance to the next theme in `themes`. Pass the triggering event for a
   *  pointer-centred circle; pass nothing to reveal from the surface centre. */
  toggle: (event?: MouseEvent) => void
  /** Switch to a named theme, optionally from the event's point. */
  setTheme: (theme: string, event?: MouseEvent) => void
}
