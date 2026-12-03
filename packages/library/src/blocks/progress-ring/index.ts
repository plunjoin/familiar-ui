import ProgressRingRoot from './ProgressRing.vue'

/** A round progress meter. The caller owns its colour and size through CSS.
 *
 *  ```
 *  <ProgressRing :progress="62" />
 *  ```
 */
export const ProgressRing = ProgressRingRoot

export { ensureProgressRingStyles } from './styles'
export type { ProgressRingProps } from './types'
