/** Jelly Surface — a parametric 3D acrylic-jelly material.
 *
 *  ```
 *  <JellySurface
 *    icon="sparkles"
 *    label="Generate with AI"
 *    color="#e1306c"
 *    gradient="#6214e8,#a818d9,#e1306c,#fd7e14,#ffc800"
 *    :width="210"
 *    :height="68"
 *    :radius="1"
 *  />
 *  ```
 *
 *  One shared WebGL renderer draws every instance; the overlay and the
 *  default slot stay real DOM above the material.
 */

export { default as JellySurface } from './JellySurface.vue'
export { default } from './JellySurface.vue'

export { getParametricJellyGeometry, buildStructuredPerimeterSamples } from './engine/geometry'
export { PRESET_ICON_SVGS } from './engine/icons'
export type { JellyIconName } from './engine/icons'
export type { JellyFinish, JellyIcon, JellySurfaceProps } from './types'
