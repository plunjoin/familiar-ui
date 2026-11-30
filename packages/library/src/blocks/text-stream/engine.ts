/** Ascii Stream — glyph ramps and the timing math the band runs on.
 *
 *  Everything here is pure: the same cell and tick always hash to the same
 *  glyph, so a character churns deterministically, and the decode edge keeps
 *  the shape it tore itself into instead of crawling. The SFC owns the rAF
 *  loop; this file owns the character-level decisions.
 */

/** Named glyph ramps — the pool the churn picks from. Any other string passed
 *  as `charset` is used verbatim, so a custom ramp is one prop change. */
export const RAMPS: Record<string, string> = {
  /** The classic decode pool — punctuation that reads as "resolving". */
  ascii: '!<>-_\\/[]{}—=+*^?#$%&',
  /** Shade blocks, for a terminal feel. */
  blocks: '░▒▓█',
  /** Binary digits. */
  binary: '01',
  /** Half-width katakana + digits, for the look of rain. */
  matrix: 'ﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾗﾘﾜ0123456789',
}

/** Largest ramp we cache a glyph table for. */
const MAX_RAMP = 64

/** Glyph pool per resolved ramp string, so churn picks are a table lookup
 *  instead of charCodeAt per cell per frame. */
const rampCache = new Map<string, string[]>()

export function resolveRamp(charset?: string): string[] {
  const ramp = RAMPS[charset ?? ''] ?? charset ?? RAMPS.ascii
  let pool = rampCache.get(ramp)
  if (!pool) {
    pool = Array.from(ramp.slice(0, MAX_RAMP))
    rampCache.set(ramp, pool)
  }
  return pool
}

/** One turn of the fract-sin hash the reference shader uses: the same input
 *  always lands on the same pseudo-random 0..1. */
export function hash01(n: number): number {
  const s = Math.sin(n) * 43758.5453
  return s - Math.floor(s)
}

/** How far the decode edge for one character sits from the band head, in
 *  characters.
 *
 *  WHY TIME-INDEPENDENT: seeds derive from the character index and its line
 *  only, never from the clock. A time-dependent seed would make the edge
 *  crawl along the text as the band advances; a fixed one tears the boundary
 *  apart row by row once, and the tear stays put while the band moves past.
 */
export function edgeJitter(
  line: number,
  index: number,
  turbulence: number,
  band: number,
): number {
  const rowSeed = hash01(line * 19.7 + 5.2) - 0.5
  const cellSeed = hash01(index * 0.37 + 3.1) - 0.5
  return (rowSeed * 0.8 + cellSeed * 0.4) * turbulence * band * 0.6
}

/** The glyph a churning cell shows on this 15 Hz tick, or null when the cell
 *  stays dark.
 *
 *  WHY 15 HZ: characters hold their glyph for a few frames, which reads as
 *  churning text rather than per-frame noise — the reference shader calls
 *  this the "churn" nudge.
 */
export function churnGlyph(
  index: number,
  tick: number,
  ramp: string[],
  flicker: number,
  density: number,
): string | null {
  const seed = index * 37.1 + tick * 101.3
  // Density decides whether the cell lights up at all.
  if (hash01(seed + 11.3) > density) return null
  // Flicker blanks some cells outright on some ticks.
  if (flicker > 0 && hash01(seed + 7.7) < flicker * 0.4) return null
  return ramp[Math.floor(hash01(seed) * ramp.length)] ?? null
}
