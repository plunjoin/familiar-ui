/** Jelly Surface — a parametric 3D acrylic-jelly material.
 *
 *  A shared WebGL renderer draws a bevelled, transmissive slab through a
 *  PMREM studio environment; the default slot (or `label` + `icon`) is real
 *  DOM above it, so the surface keeps native focus, keyboard and click
 *  behaviour. Width, height and corner radius cover micro-rounded squares,
 *  squircles, capsules and circles.
 */

export type JellyIcon =
  | 'mi'
  | 'nike'
  | 'music'
  | 'wechat'
  | 'ins'
  | 'fb'
  | 'play'
  | 'heart'
  | 'bolt'
  | 'sparkles'
  | 'bell'
  | 'none'

/**
 * `clear` is the transmissive physical slab under the studio environment;
 * `frosted` is the analytic SDF finish with the soft, diffused pigment body,
 * bevel caustic and rim highlight tubes.
 */
export type JellyFinish = 'clear' | 'frosted'

export interface JellySurfaceProps {
  /** Surface width. A number is px; a string is any CSS length. Default `108`. */
  width?: number | string
  /** Surface height. A number is px; a string is any CSS length. Default `108`. */
  height?: number | string
  /**
   * Corner radius as a fraction of half the shorter side: `0.06` soft
   * corners, `0.46` a squircle, `1` a full capsule — a perfect circle when
   * width equals height. Default `0.45`.
   */
  radius?: number
  /** Body colour, any CSS colour. Default `'#ff6700'`. */
  color?: string
  /**
   * Colour stops for a gradient body, comma-separated, painted
   * bottom-left → top-right (`'#6214e8,#a818d9,#e1306c,#fd7e14,#ffc800'`).
   * Takes precedence over `color`; ignored when `crystal` is set.
   */
  gradient?: string
  /** Ice-clear white acrylic instead of a coloured body. Default `false`. */
  crystal?: boolean
  /**
   * Ink for the icon, label and slot content. By default near-black for
   * crystal and white for a coloured body.
   */
  textColor?: string
  /** A built-in vector icon above or beside the label. Default `'none'`. */
  icon?: JellyIcon
  /** Label rendered in the overlay. The default slot can be used instead. */
  label?: string
  /** Optical index of refraction, 1.1–2.2. Default `1.52`. */
  ior?: number
  /** Refraction thickness in local units, 0.3–2.6. Default `1.45`. */
  thickness?: number
  /** Surface roughness, 0–1. Default `0.03`. Ignored by the frosted finish. */
  roughness?: number
  /**
   * Material finish. `clear` (default) is the physical transmissive slab;
   * `frosted` is the analytic, soft-diffused acrylic finish.
   */
  finish?: JellyFinish
  /**
   * React to the pointer: tilt toward it, lift on hover and squash under a
   * press, springing back when released. Default `true`.
   */
  interactive?: boolean
  /** Dim the material and stop the pointer response. Default `false`. */
  disabled?: boolean
  /** Play the reference's tiny down/up Web Audio click. Default `true`. */
  sound?: boolean
  /** Accessible name for the internal button. Defaults to `label`. */
  ariaLabel?: string
}
