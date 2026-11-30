/** Text Stream — streaming text, revealed one of two ways.
 *
 *  Feed the accumulated response into `text` as chunks arrive. By default
 *  it reads like a normal streaming conversation: characters wait in a
 *  ghost ink as they arrive, then commit to the text as the sweep passes.
 *  `effect="ascii"` swaps in the band of churning glyphs instead — new
 *  characters appear as churning ascii inside the band, then settle into
 *  the real text behind it, glowing briefly as they cool. Either way the
 *  settled prefix stays a plain text node — selectable, searchable, and
 *  the only thing a screen reader hears; the incoming region is
 *  aria-hidden noise.
 */

/** How the incoming text shows up while the sweep is still moving. */
export type TextStreamEffect = 'plain' | 'ascii'

/** Which ramp the churning glyphs are drawn from. Any other string is used
 *  verbatim as the ramp, so a custom set of characters is one prop away. */
export type TextStreamCharset = 'ascii' | 'blocks' | 'binary' | 'matrix'

export interface TextStreamProps {
  /** The accumulated streaming text. Grow it chunk by chunk like a real
   *  SSE response; shrinking it resets the stream. Default `''`. */
  text?: string
  /** Which reveal the sweep performs: `plain` reads like a normal
   *  streaming conversation — characters wait in a ghost ink, then commit —
   *  while `ascii` runs the band of churning glyphs. Default `plain`. */
  effect?: TextStreamEffect
  /** How fast the band sweeps, in characters per second. Default `320`. */
  speed?: number
  /** Width of the churning band in characters. Default `16`. */
  band?: number
  /** Length of the glow left behind the band, as a fraction of `band`.
   *  Default `0.75`. */
  trail?: number
  /** How ragged the decode edge is. Higher tears the boundary apart row by
   *  row, the way the band eats text lines. Default `0.5`. */
  turbulence?: number
  /** Glyph ramp for the churn. A named `TextStreamCharset` or any string
   *  used verbatim. Default `'ascii'`. */
  charset?: TextStreamCharset | string
  /** Color of the churning characters and the settle glow, as any CSS
   *  color. Default `'#4ade80'`. */
  color?: string
  /** Soft phosphor glow around the characters (0 to 2). Default `2`. */
  glow?: number
  /** How much characters blank out while churning (0 to 1). Default `0.35`. */
  flicker?: number
  /** Share of cells inside the band that light up (0 to 1). Default `0.9`. */
  density?: number
  /** Show the block caret at the sweep head. It blinks while the stream is
   *  open and lingers until the glow cools. Default `true`. */
  caret?: boolean
  /** Settle instantly when `prefers-reduced-motion: reduce` is set.
   *  Default `true`. */
  respectReducedMotion?: boolean
}

/** A character inside or just behind the band, as the template renders it. */
export interface TextStreamCell {
  /** Index of the character in the full text. */
  index: number
  /** The real character. Newlines render as themselves even while churning,
   *  so the line structure never flickers. */
  char: string
  /** The glyph shown instead of the real character while churning, or
   *  `null` once the character has settled. */
  glyph: string | null
  /** Settle glow, 1 just behind the band down to 0 as the trail cools. */
  glow: number
  /** True in the plain effect for characters waiting inside the band —
   *  the real character, shown in the ghost ink. */
  ghost?: boolean
}
