import TooltipRoot from './Tooltip.vue'

/** One tooltip host for the whole page. Mount it once; every element with a
 *  `data-tip` attribute then shows that text on hover and on keyboard focus.
 *
 *  ```
 *  <Tooltip :path="route.fullPath" />
 *  <button data-tip="Rename">…</button>
 *  ```
 */
export const Tooltip = TooltipRoot

export { ensureTooltipStyles } from './styles'
export type { TooltipProps } from './types'
