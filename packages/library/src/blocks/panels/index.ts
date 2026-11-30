import ResizablePanelsRoot from './ResizablePanels.vue'

/** Two or three panes on one slab. Drag a divider and the pair trades
 *  width, resists at its minimum, and folds away past it. */
export const ResizablePanels = ResizablePanelsRoot

export type {
  PanelCount,
  ResizablePanelsChange,
  ResizablePanelsHandle,
  ResizablePanelsPalette,
  ResizablePanelsProps,
} from './types'

export { ensureStylesInjected as ensurePanelsStylesInjected } from './styles'
