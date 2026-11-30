import type { CornerRadii } from './engine/geometry'
import type { EvolveOptions, ObservedOptions } from './engine/observer'
import type { SpringConfig, Transition, TransitionPreset } from './engine/spring'
import type { ImageMeltOptions } from '../../internal/melt/engine'

export type {
  CornerRadii,
  EvolveOptions,
  ImageMeltOptions,
  ObservedOptions,
  SpringConfig,
  Transition,
  TransitionPreset,
}

/** The ported liquid behaviors.
 *  - 'morph' (default): touching pieces merge through the group goo filter.
 *  - 'melt': two image-filled cards melt into each other where they touch.
 *  - 'bend': the body bows with velocity while staying glued to content. */
export type LiquidEffect = 'morph' | 'melt' | 'bend'

/** Full tuning surface of the contact melt ("dissolve"), ported unchanged. */
export interface DissolveOptions {
  /** Melt blur in px. Default 8. */
  blur?: number
  /** Displacement strength of the liquid warp. Default 26. */
  warp?: number
  /** Magnetic drift toward the contact, px. Default 4. */
  pull?: number
  /** Distance where melting starts (defaults from the group's goo blur). */
  range?: number
  /** Size of the melt zone around the contact, px. */
  zone?: number
  /** 0..1 — two-liquid mixing: erodes the melted copy into tendrils so the
   *  liquid behind shows through the gaps. Default 0.7 when dissolving. */
  mix?: number
  /** Px the melt is drawn toward the neighbour's centre (flow gravity). */
  gravity?: number
  /** 0..1 — how pointy that flow tapers toward the neighbour. */
  taper?: number
  /** Noise frequency multiplier: <1 broad swirls, >1 fine veins. */
  warpFreq?: number
  /** Px/s the noise field drifts so the liquid churns. 0 = static. */
  flowSpeed?: number
  /** 'fractalNoise' (soft billows) or 'turbulence' (veinier). */
  warpStyle?: 'fractalNoise' | 'turbulence'
  /** Noise octaves; higher = finer swirls. */
  detail?: number
  /** While false the melt fades out over `releaseMs`, regardless of
   *  proximity. Wire it to a drag's pressed state. */
  active?: boolean
  /** Structural release time when `active` goes false, ms. Default 240. */
  releaseMs?: number
  /** Ms the melt takes to evaporate (opacity -> 0), independent of
   *  `releaseMs`. Defaults to `releaseMs`. */
  fadeMs?: number
  /** 0..1 — overall dissolve intensity, independent of proximity. Default 1. */
  strength?: number
  /** How deep this piece may sink into its neighbour before the melt is fully
   *  gone, as a fraction of the smaller body. Default 0.8. */
  sink?: number
  /** What the liquid is made of: the group fill ('liquid', default) or the
   *  item's own imagery ('image'). */
  surface?: 'liquid' | 'image'
  /** Blur (px) of the seam-blend layer; 0 disables. Defaults to 1.6x `blur`. */
  seamBlur?: number
}

/** Simple tuning for effect="morph". All knobs are normalized; defaults are
 *  the library's tuned look. Raw physics live under `advanced`. */
export interface MorphTuning {
  /** Liquid shape-change physics: the surface springs behind size changes,
   *  travels as a droplet and settles like jelly. Off by default — plain
   *  merge needs no engine. */
  shape?: boolean
  /** Speed multiplier for the shape physics. 1 = default, 2 = twice as fast. */
  speed?: number
  /** 0..1 — how much the shape physics overshoot and wobble. 0 = calm and
   *  critically damped, 1 = very springy. Default 0.5. */
  bounce?: number
  /** Max px your CONTENT cross-blurs by while the liquid is in motion,
   *  sharpening as the shape settles. Applies with `shape`. Default 7,
   *  `0` disables. */
  contentBlur?: number
  /** Full escape hatch: raw engine options, merged over the mapped values. */
  advanced?: {
    evolve?: EvolveOptions
    /** Shrink the blob by px per side so opaque content fully covers its own
     *  liquid (e.g. round photos). */
    blobInset?: number
    /** Px the blob swells back out near a neighbour — a visible liquid coat
     *  that necks into the other surface. */
    bridgeGrow?: number
  }
}

/** Tuning for effect="bend": the surface stays glued to the content and the
 *  BODY deforms with velocity. The live bend is published on the item as
 *  --lg-bend-x/-y (px) and --lg-bend-xn/-yn (unitless) CSS variables. */
export interface BendTuning {
  /** Vertical bow strength, 0..1. Default 0.6. */
  vertical?: number
  /** Horizontal cap deformation, 0..1. Default 0.35. */
  horizontal?: number
  /** Raw observed-spring escape hatch, merged last. */
  advanced?: ObservedOptions
}

/** Group (`<Liquid>`) props. Standard div attributes and listeners fall
 *  through to the root element as usual in Vue. */
export interface LiquidProps {
  /** Goo blur sigma in px — how far apart pieces start bridging. Default 6. */
  blur?: number
  /** Alpha-contrast slope — how sharp the liquid edge is. Default 18. */
  contrast?: number
  /** Fill of the liquid surface. Any CSS color, `var()` welcome. Default '#fff'. */
  fill?: string
  /** `box-shadow` syntax; rendered on the MERGED silhouette. `inset` layers
   *  paint inside the liquid edge (inner rings / top highlights). */
  shadow?: string
  /** Extra filter-region slack in px for blobs travelling outside the group
   *  box. Default 24. */
  filterPadding?: number
  /** Max px the liquid boundary undulates. 0 (default) keeps the calm edge. */
  waviness?: number
  /** Noise frequency of the undulation; lower = longer, lazier waves. */
  wavinessFreq?: number
  /** Escape hatch: raw SVG filter primitives that REPLACE the goo chain.
   *  The input is `SourceGraphic`; the last primitive's output is what paints.
   *  Inset and spread shadows normally read a binarised `shape` result — keep
   *  that name if you keep them. */
  filter?: string
}

/** Item (`<LiquidItem>`) props. Standard div attributes and listeners fall
 *  through to the root element as usual in Vue. */
export interface LiquidItemProps {
  /** 'morph' (default), 'melt' or 'bend'. */
  effect?: LiquidEffect
  /** Tuning for effect="morph" (merge is automatic; `shape` adds physics). */
  morph?: MorphTuning
  /** Tuning for effect="bend". */
  bend?: BendTuning
  /** Tuning for effect="melt": the image source (auto-detected from a child
   *  <img> when omitted) plus the melt's physics. */
  melt?: ImageMeltOptions & { src?: string }
  /** Melt this item's imagery into a touching neighbour at the contact point
   *  — a liquid warp, not a blur. `true` for the tuned look, `0..1` to scale
   *  it, or the raw `DissolveOptions` for full control. */
  dissolve?: boolean | number | DissolveOptions
  /** Component-driven position: the wrapper and its liquid are animated from
   *  the same JS clock. Ignored for observed items. */
  x?: number
  y?: number
  scale?: number
  /** Spring preset/config or `{ duration, ease }` for x/y. Default 'smooth'. */
  transition?: Transition
  /** Transition delay in ms (stagger). Default 0. */
  delay?: number
  /** Plain-merge items animated by YOUR code: the liquid follows the child's
   *  rendered rect. Implied by `morph.shape`, `dissolve`, and `effect="bend"`. */
  observe?: boolean
  /** Override the measured border-radius for the liquid (px or per-corner). */
  radius?: number | CornerRadii
}
