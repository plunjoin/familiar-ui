import LiquidRoot from './Liquid.vue'
import LiquidItemRoot from './LiquidItem.vue'

/** Item component. Kept as a named export so Vue templates can use
 *  `<LiquidItem>` directly (dotted `<Liquid.Item>` tags are not a Vue
 *  convention, but the static is there for JS users). */
export const LiquidItem = LiquidItemRoot

/** The liquid group: renders the merged silhouette (goo + real shadows)
 *  behind your crisp content. Provide group tuning as props and put
 *  `<LiquidItem>`s inside the default slot. */
export const Liquid = Object.assign(LiquidRoot, { Item: LiquidItemRoot })

export type {
  BendTuning,
  CornerRadii,
  DissolveOptions,
  EvolveOptions,
  ImageMeltOptions,
  LiquidEffect,
  LiquidItemProps,
  LiquidProps,
  MorphTuning,
  ObservedOptions,
  SpringConfig,
  Transition,
  TransitionPreset,
} from './types'

export { EVOLVE_DEFAULTS, OBSERVED_DEFAULTS } from './engine/observer'
export { easingFunction, presets } from './engine/spring'
export { IMAGE_MELT_DEFAULTS } from '../../internal/melt/engine'
export type { ShadowLayer } from './engine/shadow'
