import LoadingRoot from './Loading.vue'
import CloudLoadingRoot from './CloudLoading.vue'
import BreathingRingRoot from './BreathingRing.vue'

/** The plain spinner: an SVG ring, indeterminate or driven by `progress`,
 *  with a label and `sm`/`md`/`lg` sizes.
 *
 *  ```
 *  <Loading size="lg" :progress="62" label="Uploading" />
 *  ```
 */
export const Loading = LoadingRoot

/** A light band that laps the border of the button or input it wraps, with
 *  a bright arc and long tail circling on a regular, breathing rhythm.
 *
 *  ```
 *  <BreathingRing :active="busy" color="#8ab4ff" radius="999px">
 *    <button type="button">Save changes</button>
 *  </BreathingRing>
 *  ```
 */
export const BreathingRing = BreathingRingRoot

/** A full-screen loading overlay of procedural clouds. The clouds gather
 *  from every edge until the screen is completely fogged while `v-model`
 *  is true, hold while the work runs, and evaporate off the page when it
 *  ends — the overlay only leaves the DOM after the last cloud is gone.
 *
 *  ```
 *  <CloudLoading v-model="busy" label="Loading workspace" />
 *  ```
 */
export const CloudLoading = CloudLoadingRoot

export type {
  BreathingRingProps,
  CloudLoadingPhase,
  CloudLoadingProps,
  CloudLoadingSlotProps,
  LoadingProps,
  LoadingSize,
} from './types'
export type { CloudEngine, CloudEngineOptions } from './engine'
