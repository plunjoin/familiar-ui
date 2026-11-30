/** How many panes the slab splits into. */
export type PanelCount = '2' | '3'

/** Appearance tokens. Any CSS color works; `var()` is welcome. */
export interface ResizablePanelsPalette {
  /** Titles, grips and the active divider. Default `var(--cd-ink, #17181a)`. */
  ink?: string
  /** The slab the panes sit on. Default `var(--cd-slab, #ffffff)`. */
  slab?: string
  /** Keyboard focus ring and held grip. Default `var(--accent, #2231dd)`. */
  accent?: string
}

export interface ResizablePanelsProps {
  /** Two panes, or three with a Details pane. Default '2'. */
  panels?: PanelCount
  /** Slab corner radius in px. Default 20. */
  corner?: number
  /** Natural width in px. Default 300. Panes scale to whatever width fits. */
  width?: number
  /** Slab height in px. Default 180. */
  height?: number
  /** Hard floor for the Sidebar pane in px. When set, the divider stops
   *  exactly at this width instead of the default 72px resistance and
   *  fold-away. Omit (or leave undefined) to keep the existing behaviour. */
  minSidebarWidth?: number
  /** Colors. Defaults to the library's ink/slab CSS tokens. */
  palette?: ResizablePanelsPalette
}

/** Emitted once per committed drag or keyboard step, with pane widths in px. */
export interface ResizablePanelsChange {
  panels: PanelCount
  widths: number[]
}

/** Returned by `expose()` for consumers that drive the layout. */
export interface ResizablePanelsHandle {
  /** Restore the natural widths for the current pane count. */
  reset: () => void
  /** Current pane widths in rounded px, left to right. */
  getWidths: () => number[]
  /** Set one pane's width and take the difference from its neighbour:
   *  the next pane, or the previous one for the last pane. `0` folds a
   *  pane away; the change is committed and emits `change`. */
  setPaneWidth: (index: number, width: number) => void
}
