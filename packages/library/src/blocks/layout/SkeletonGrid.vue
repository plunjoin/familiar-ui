<script setup lang="ts">
/* ══ Skeleton Grid ═════════════════════════════════════════════════════════
 * A stable loading placeholder that shares the MasonryGrid column strategy.
 * Ratios are distributed across columns so the loading state looks like the
 * finished waterfall and does not jump when real cards arrive.
 */
import { computed } from 'vue'
import { ensureLayoutStyles } from './styles'
import { useMasonryLayout } from './useMasonryLayout'
import type { SkeletonGridProps } from './types'

defineOptions({ name: 'SkeletonGrid' })
ensureLayoutStyles()

const props = withDefaults(defineProps<SkeletonGridProps>(), {
  columns: 3,
  gap: 16,
  ratio: '4 / 5',
  layout: 'balanced',
  breakpoints: () => [],
  count: 9,
  className: '',
  label: 'Loading content',
})

const { columnCount, rootStyle } = useMasonryLayout({
  columns: () => props.columns,
  gap: () => props.gap,
  breakpoints: () => props.breakpoints,
})

function parseRatio(value: unknown): number {
  if (typeof value !== 'string') return 1
  const [width, height] = value.split('/').map(part => Number.parseFloat(part.trim()))
  return width > 0 && height > 0 ? width / height : 1
}

const items = computed(() => {
  const list: { key: number; ratio: string }[] = []
  const ratios = ['4 / 5', '3 / 4', '1 / 1', '4 / 3']
  const fallbackRatio = parseRatio(props.ratio)
  for (let index = 0; index < props.count; index += 1) {
    const width = 4
    const height = Math.max(3, Math.round(width / (index % 4 === 2 ? Math.max(0.8, fallbackRatio) : parseRatio(ratios[index % ratios.length]))))
    list.push({ key: index, ratio: `${width} / ${height}` })
  }
  return list
})

const buckets = computed(() => {
  const count = columnCount.value
  const result: { key: number; ratio: string }[][] = Array.from({ length: count }, () => [])
  const heights = new Array<number>(count).fill(0)
  items.value.forEach((item, index) => {
    const target = props.layout === 'order'
      ? index % count
      : heights.indexOf(Math.min(...heights))
    result[target].push(item)
    heights[target] += 1 / parseRatio(item.ratio)
  })
  return result
})
</script>

<template>
  <div
    class="fv-masonry fv-skeleton-grid"
    :class="className"
    :style="rootStyle"
    :aria-label="label"
    role="status"
    aria-live="polite"
  >
    <div v-for="(column, index) in buckets" :key="index" class="fv-masonry-column" role="presentation">
      <div v-for="item in column" :key="item.key" class="fv-skeleton" :style="{ '--fv-skeleton-ratio': item.ratio }">
        <span class="fv-skeleton-media" />
        <span class="fv-skeleton-line" />
        <span class="fv-skeleton-line" />
      </div>
    </div>
  </div>
</template>
