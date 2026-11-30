import { h, type VNode } from 'vue'
import type { NavigationIcon } from './types'

type IconPaths = { body: string; circle?: { cx: number; cy: number; r: number } }

const ICONS: Record<NavigationIcon, IconPaths> = {
  home: {
    body: 'M3 10.5 12 3l9 7.5M5.5 9.5V20h13V9.5M9.5 20v-6h5v6',
  },
  search: {
    body: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM15.5 15.5 21 21',
  },
  folder: {
    body: 'M3 6.5h6l2 2.5h10v10.5H3V6.5Z',
  },
  bookmark: {
    body: 'M6 3.5h12V21l-6-4.5L6 21V3.5Z',
  },
  user: {
    body: 'M4.5 21c.5-4 3.3-6 7.5-6s7 2 7.5 6',
    circle: { cx: 12, cy: 7.75, r: 3.75 },
  },
  inbox: {
    body: 'M3.5 13.5 6 4.5h12l2.5 9v6h-17v-6ZM3.5 13.5h4l1.5 2.5h6l1.5-2.5h4',
  },
}

/** Render one built-in glyph in the same outlined language as the source bars. */
export function NavigationGlyph(props: { name?: NavigationIcon; size?: number }): VNode {
  const icon = ICONS[props.name ?? 'home']
  const size = props.size ?? 20
  return h(
    'svg',
    {
      class: 'nv-glyph',
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 1.85,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true',
      focusable: 'false',
    },
    [
      icon.circle
        ? h('circle', { cx: icon.circle.cx, cy: icon.circle.cy, r: icon.circle.r })
        : null,
      h('path', { d: icon.body }),
    ],
  )
}
