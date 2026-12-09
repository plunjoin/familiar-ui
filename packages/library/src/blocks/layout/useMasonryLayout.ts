/* ══ Masonry layout helpers ═══════════════════════════════════════════════
 * The column count is a single source of truth for both the JavaScript
 * bucketing and the CSS grid, so a card always lands in the column it was
 * measured for. Breakpoints are applied after mount: the server render and
 * the first client render share the same base column count, which keeps
 * hydration free of mismatches.
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { ComputedRef, Ref } from 'vue'
import type { MasonryBreakpoint } from './types'

export interface MasonryLayoutOptions {
  /** Base column count, used on the server and as the ceiling. */
  columns: () => number
  /** Base gap between columns and cards. */
  gap: () => number
  /** Responsive overrides, matched against the viewport width. */
  breakpoints: () => readonly MasonryBreakpoint[]
}

export interface MasonryLayout {
  /** Effective column count. */
  columnCount: Ref<number>
  /** Effective gap in pixels. */
  columnGap: Ref<number>
  /** Inline custom properties for the grid root. */
  rootStyle: ComputedRef<Record<string, string>>
}

/** Narrowest match wins, so the list is sorted by descending `max`. */
function matchBreakpoint(width: number, breakpoints: readonly MasonryBreakpoint[]): MasonryBreakpoint | undefined {
  let matched: MasonryBreakpoint | undefined
  for (const breakpoint of breakpoints) {
    if (width > breakpoint.max) continue
    if (!matched || breakpoint.max < matched.max) matched = breakpoint
  }
  return matched
}

export function useMasonryLayout(options: MasonryLayoutOptions): MasonryLayout {
  const baseColumns = () => Math.max(1, Math.floor(options.columns()) || 1)
  const baseGap = () => Math.max(0, options.gap())

  const columnCount = ref(baseColumns())
  const columnGap = ref(baseGap())
  let mounted = false

  /** Re-read the base values. Breakpoints only apply once the client knows
   *  the viewport, so the server render and the first client render agree. */
  function apply(width?: number): void {
    columnCount.value = baseColumns()
    columnGap.value = baseGap()
    if (!mounted || !width) return
    const matched = matchBreakpoint(width, options.breakpoints())
    if (!matched) return
    // A breakpoint may only narrow the layout: an explicit column count in the
    // app (a detail pane that shrinks the feed) stays the ceiling.
    if (typeof matched.columns === 'number') {
      columnCount.value = Math.min(baseColumns(), Math.max(1, Math.floor(matched.columns) || 1))
    }
    if (typeof matched.gap === 'number') columnGap.value = Math.min(baseGap(), Math.max(0, matched.gap))
  }

  let frame = 0
  function schedule(): void {
    if (frame) return
    frame = window.requestAnimationFrame(() => {
      frame = 0
      apply(window.innerWidth)
    })
  }

  onMounted(() => {
    mounted = true
    apply(window.innerWidth)
    window.addEventListener('resize', schedule)
  })
  onBeforeUnmount(() => {
    mounted = false
    if (frame) window.cancelAnimationFrame(frame)
    frame = 0
    window.removeEventListener('resize', schedule)
  })

  const signature = () => options.breakpoints()
    .map(breakpoint => `${breakpoint.max}:${breakpoint.columns}:${breakpoint.gap ?? ''}`)
    .join('|')
  watch(
    [() => options.columns(), () => options.gap(), signature],
    () => apply(mounted ? window.innerWidth : undefined),
  )

  return {
    columnCount,
    columnGap,
    rootStyle: computed(() => ({
      '--fv-layout-cols': String(columnCount.value),
      '--fv-layout-gap': `${columnGap.value}px`,
    })),
  }
}
