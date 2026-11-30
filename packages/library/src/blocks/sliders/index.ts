import SliderRoot from './Slider.vue'

/** One range control with four expressive behaviours: elastic, slosh,
 *  wake and the liquid-gooey Move effect. */
export const ExpressiveSlider = SliderRoot

export type {
  LiquidAdvanced,
  SliderChange,
  SliderHandle,
  SliderLiquidTuning,
  SliderMode,
  SliderPalette,
  SliderProps,
} from './types'

export { ensureStylesInjected } from './styles'
