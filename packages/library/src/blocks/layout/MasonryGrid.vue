<script setup lang="ts">
/* ══ Masonry Grid ═════════════════════════════════════════════════════════
 * A stable waterfall. Every card is assigned to a column once, by the
 * shortest estimated height, and keeps that column for as long as it stays
 * on screen. Loading more cards therefore never moves the cards above —
 * that is the one thing a masonry wall has to get right.
 *
 * The column count is shared by the JavaScript placement and the CSS grid,
 * so a card always lands in the column it was measured for. The viewport is
 * only read after mount, so the server render and the first client render
 * agree and hydration stays quiet.
 */
import { computed } from 'vue'
import { ensureLayoutStyles } from './styles'
import { useMasonryLayout } from './useMasonryLayout'
import type { MasonryGridProps, MasonryItem } from './types'

defineOptions({ name: 'MasonryGrid' })
ensureLayoutStyles()

const props = withDefaults(defineProps<MasonryGridProps>(), {
  items: () => [],
  columns: 3,
  gap: 16,
  ratio: '4 / 5',
  layout: 'balanced',
  breakpoints: () => [],
  className: '',
  label: 'Masonry grid',
})

defineSlots<{
  /** One card. Receives the card and its index in the list. */
  card(props: { item: MasonryItem; index: number }): unknown
}>()

const { columnCount, rootStyle } = useMasonryLayout({
  columns: () => props.columns,
  gap: () => props.gap,
  breakpoints: () => props.breakpoints,
})

/** Space a card takes below its media, in card widths. Keeps the estimate
 *  close to the real column height when cards carry a caption. */
const META_HEIGHT = 0.34

function parseRatio(value: unknown): number {
  if (typeof value !== 'string') return 1
  const [width, height] = value.split('/').map(part => Number.parseFloat(part.trim()))
  return width > 0 && height > 0 ? width / height : 1
}

function ratioOf(item: MasonryItem): string {
  return typeof item.ratio === 'string' && item.ratio.trim() ? item.ratio : props.ratio
}

/** Where each card sits, kept across renders so appended cards never move
 *  the cards already on screen. */
const placement = new Map<string, number>()
let placedColumnCount = 0

const columns = computed(() => {
  const count = columnCount.value
  if (placedColumnCount !== count) {
    // A different column count means a different layout: start over.
    placement.clear()
    placedColumnCount = count
  }

  const buckets: { item: MasonryItem; index: number }[][] = Array.from({ length: count }, () => [])
  const heights = new Array<number>(count).fill(0)
  const seen = new Set<string>()

  props.items.forEach((item, index) => {
    const key = String(item.id)
    seen.add(key)
    let column = placement.get(key)
    if (column === undefined || column < 0 || column >= count) {
      column = props.layout === 'order'
        ? index % count
        : heights.indexOf(Math.min(...heights))
      placement.set(key, column)
    }
    buckets[column].push({ item, index })
    heights[column] += 1 / parseRatio(ratioOf(item)) + META_HEIGHT
  })

  for (const key of placement.keys()) {
    if (!seen.has(key)) placement.delete(key)
  }
  return buckets
})
</script>

<template>
  <div class="fv-masonry" :class="className" :style="rootStyle" :aria-label="label" role="list">
    <div v-for="(column, columnIndex) in columns" :key="columnIndex" class="fv-masonry-column" role="presentation">
      <template v-for="entry in column" :key="String(entry.item.id)">
        <slot name="card" :item="entry.item" :index="entry.index" />
      </template>
    </div>
  </div>
</template>
