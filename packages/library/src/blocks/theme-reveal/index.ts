import ThemeRevealRoot from './ThemeReveal.vue'

/** A themed surface that changes palette with a circle growing out of the
 *  click point (or the centre, or a corner). The reveal is clipped to the
 *  component's own snapshot, so the page around it is never repainted.
 *
 *  ```
 *  <ThemeReveal v-model:theme="theme" origin="pointer">
 *    <template #default="{ theme, toggle }">
 *      <section @click="toggle($event)">…</section>
 *    </template>
 *  </ThemeReveal>
 *  ```
 */
export const ThemeReveal = ThemeRevealRoot

export { revealCircle, revealTheme } from './engine'
export type { RevealGeometry, RevealHandle, RevealOptions } from './engine'
export type {
  ThemeRevealChange,
  ThemeRevealDirection,
  ThemeRevealOrigin,
  ThemeRevealProps,
  ThemeRevealSlotProps,
} from './types'
