import { h, type VNode } from 'vue'

/** The three-dot "more" button shown beside a hovered message. */
export function MoreIcon(props: { size?: number }): VNode {
  const size = props.size ?? 16
  return h(
    'svg',
    {
      class: 'fv-rxn-action-icon',
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'currentColor',
      'aria-hidden': 'true',
      focusable: 'false',
    },
    [5, 12, 19].map((cx) => h('circle', { cx, cy: 12, r: 1.8 })),
  )
}

/** The reply arrow shown beside a hovered message. */
export function ReplyIcon(props: { size?: number }): VNode {
  const size = props.size ?? 16
  return h(
    'svg',
    {
      class: 'fv-rxn-action-icon',
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true',
      focusable: 'false',
    },
    [
      h('polyline', { points: '15 17 20 12 15 7' }),
      h('path', { d: 'M4 18v-2a4 4 0 0 1 4-4h12' }),
    ],
  )
}

/** The Lucide "smile-plus" glyph, drawn in the same outlined language as
 *  the rest of the library — no runtime icon dependency. */
export function SmilePlusIcon(props: { size?: number }): VNode {
  const size = props.size ?? 18
  return h(
    'svg',
    {
      class: 'fv-rxn-add-icon',
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true',
      focusable: 'false',
    },
    [
      h('path', { d: 'M22 11v1a10 10 0 1 1-9-10' }),
      h('path', { d: 'M8 14s1.5 2 4 2 4-2 4-2' }),
      h('line', { x1: 9, x2: 9.01, y1: 9, y2: 9 }),
      h('line', { x1: 15, x2: 15.01, y1: 9, y2: 9 }),
      h('path', { d: 'M16 5h6' }),
      h('path', { d: 'M19 2v6' }),
    ],
  )
}
