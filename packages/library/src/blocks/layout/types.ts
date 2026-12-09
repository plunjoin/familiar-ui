export type LayoutAlign = 'start' | 'center' | 'end'

export interface MasonryBreakpoint {
  /** Upper bound of the viewport width, in pixels. The rule applies while the
   *  viewport is this wide or narrower. */
  max: number
  /** Column count at this width. */
  columns?: number
  /** Gap between columns and cards, in pixels. */
  gap?: number
}

/** One card in a masonry grid. The host renders it through the `card` slot;
 *  the grid only needs its identity and the box it reserves. */
export interface MasonryItem {
  id: string | number
  /** Aspect ratio the card reserves, e.g. `4 / 5`. */
  ratio?: string
  [key: string]: unknown
}

export interface MasonryGridProps {
  /** The cards to place. */
  items?: MasonryItem[]
  /** Number of columns at the widest breakpoint. */
  columns?: number
  /** Gap between columns and between cards. */
  gap?: number
  /** Card aspect ratio, e.g. `4 / 5`. Overridden by an item's `ratio`. */
  ratio?: string
  /** Cards are assigned to the shortest column by default, which keeps
   *  appended items from moving the cards already on screen. */
  layout?: 'balanced' | 'order'
  /** Responsive overrides, applied from the widest rule to the narrowest. */
  breakpoints?: MasonryBreakpoint[]
  className?: string | Record<string, boolean> | (string | Record<string, boolean>)[]
  label?: string
}

export interface SkeletonGridProps extends MasonryGridProps {
  count?: number
  label?: string
}

export interface PillGroupProps {
  align?: LayoutAlign
  className?: string | Record<string, boolean> | (string | Record<string, boolean>)[]
  label?: string
}

export type ChatRole = 'user' | 'assistant' | 'system'

export interface ChatMessageProps {
  role?: ChatRole
  name?: string
  detail?: string
  alignUserEnd?: boolean
  className?: string | Record<string, boolean> | (string | Record<string, boolean>)[]
}

export interface SafeImageProps {
  src?: string | null
  alt?: string
  fallback?: 'image' | 'video' | 'music' | 'none'
  fit?: 'cover' | 'contain'
  loading?: 'lazy' | 'eager'
  className?: string | Record<string, boolean> | (string | Record<string, boolean>)[]
  imageClassName?: string | Record<string, boolean> | (string | Record<string, boolean>)[]
}

export interface DialogFooterProps {
  align?: LayoutAlign
  className?: string | Record<string, boolean> | (string | Record<string, boolean>)[]
}
