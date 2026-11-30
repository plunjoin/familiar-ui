/** Four readings of the same draggable value.
 *  - `elastic`: press past an end and the whole pill stretches, then springs back.
 *  - `slosh`: the handle stays under the pointer while the fill lags, leans and coasts.
 *  - `wake`: a row of bars springs taller in the wake of a fast drag.
 *  - `liquid`: a gooey silhouette trails the handle with liquid rubber and a droplet tail.
 */
export type SliderMode = 'elastic' | 'slosh' | 'wake' | 'liquid'

export interface SliderChange {
  /** Rounded percentage, 0..100. */
  value: number
  mode: SliderMode
}

/** Appearance tokens. Any CSS color works; `var()` is welcome. */
export interface SliderPalette {
  /** Text and active marks. Default `var(--cd-ink, #17181a)`. */
  ink?: string
  /** Raised surface / liquid fill. Default `var(--cd-slab, #f4f4f2)`. */
  slab?: string
  /** Recessed well / inactive marks. Default a mix of ink into slab. */
  well?: string
  /** Keyboard focus ring. Default `var(--accent, #b8e986)`. */
  accent?: string
}

/** Raw physics escape hatch for the liquid thumb, merged last. */
export interface LiquidAdvanced {
  /** Spring pulling the silhouette after the thumb. Default 380. */
  stiffness?: number
  /** Spring damping. Default 18. */
  damping?: number
  /** Max axial stretch at speed, 0..1 (0 = rigid). Default 0.18. */
  stretch?: number
  /** Trailing droplet size as a fraction of the body. Default 0.46. */
  tail?: number
  /** How far past the trailing edge the droplet may lag. Default 0.5. */
  force?: number
}

/** `liquid` mode tuning. 0..1 knobs map onto the thumb's own move physics. */
export interface SliderLiquidTuning {
  /** How tightly the liquid chases the thumb, 0..1. Default 0.5. */
  springiness?: number
  /** How much the surface overshoots and wobbles, 0..1. Default 0.5. */
  wobble?: number
  /** Velocity stretch of the drop, 0..1. Default 0.36. */
  stretch?: number
  /** Trailing droplet size, 0..1. 0 disables the tail. Default 0.575. */
  trail?: number
  /** Goo blur sigma in px. Default 6. */
  blur?: number
  /** Alpha-contrast slope. Default 18. */
  contrast?: number
  /** Silhouette color. Defaults to a mix of ink into slab. */
  fill?: string
  /** Optional CSS box-shadow rendered on the merged liquid silhouette. */
  shadow?: string
  /** Raw spring override, merged last. */
  advanced?: LiquidAdvanced
}

export interface SliderProps {
  /** Which behaviour to show. Default 'elastic'. */
  mode?: SliderMode
  /** Controlled value, 0..100. Omit for an uncontrolled slider. */
  modelValue?: number
  /** Initial value for an uncontrolled slider. Default 62. */
  defaultValue?: number
  /** Accessible name; also used as the label when `showLabel` is true. */
  label?: string
  /** Show the label and readout above the track. Default true except in slosh. */
  showLabel?: boolean
  /** Track width in px. Default 320. */
  width?: number
  /** Track corner radius in px. Default 16; clamped per mode. */
  corner?: number
  /** Colors. Defaults to the library's ink/slab CSS tokens. */
  palette?: SliderPalette

  /** elastic: how far past an end the rubber stretches, 0..100. Default 50. */
  stretch?: number
  /** elastic: how lively the snap-back is, 0..100. Default 50. */
  bounce?: number

  /** slosh: fill softness, 0..100. 0 is a rigid fill. Default 15. */
  viscosity?: number
  /** slosh: coast after release, 0..100. Default 55. */
  momentum?: number
  /** slosh: leading-edge lean, 0..100. Default 45. */
  tilt?: number

  /** wake: number of bars, 12..64. Default 36. */
  bars?: number
  /** wake: how high the bars spring, 0..100. Default 60. */
  wake?: number

  /** liquid: goo + move tuning. Defaults to the tuned liquid dynamics. */
  liquid?: SliderLiquidTuning
}

/** Returned by `expose()` for consumers that need to manage focus. */
export interface SliderHandle {
  focus: () => void
  blur: () => void
}
