import type { InjectionKey, ShallowRef } from 'vue'
import type { ObserveEngine } from './engine/observer'
import type { ImageMeltRegistry } from '../../internal/melt/engine'

/** Per-group registry shared through `provide`/`inject`, replacing the React
 *  context. The two `<g>` refs are the plain-DOM portal targets: items append
 *  their silhouette blob (and optional melt host) to them directly. */
export interface GooeyContextValue {
  /** Silhouette layer target: one `SVGGElement` behind the content. */
  portal: ShallowRef<SVGGElement | null>
  /** Melt overlay target: an `SVGGElement` above the content layer. */
  meltPortal: ShallowRef<SVGGElement | null>
  /** The group's root `<div>`, used for coordinate measurement. */
  getGroup: () => HTMLDivElement | null
  /** Shared measurement loop for observed items. */
  engine: ObserveEngine
  /** Pairwise image-melt items (effect="melt") register here. */
  imageMelt: ImageMeltRegistry
}

export const gooeyKey: InjectionKey<GooeyContextValue> = Symbol('liquid-gooey')
