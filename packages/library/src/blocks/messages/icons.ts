import { h, type VNode } from 'vue'

/** A small outlined glyph, drawn the same way as the message-actions icons:
 *  one svg, currentColor, no icon dependency. */
function icon(paths: Array<Record<string, string>>, size = 18): VNode {
  return h(
    'svg',
    {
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
    paths.map((attrs) => h('path', attrs)),
  )
}

/** A picture frame, for attaching an image. */
export function ImageIcon(): VNode {
  return icon([
    { d: 'M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z' },
    { d: 'm4 15 4-4 4 4 3-3 5 5' },
    { d: 'M9 9h.01' },
  ])
}

/** A face, for opening the emoji row. */
export function EmojiIcon(): VNode {
  return icon([
    { d: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z' },
    { d: 'M8 14s1.5 2 4 2 4-2 4-2' },
    { d: 'M9 9h.01' },
    { d: 'M15 9h.01' },
  ])
}

/** A cross, for removing an attached picture. */
export function CloseIcon(): VNode {
  return icon([{ d: 'M6 6 18 18' }, { d: 'M18 6 6 18' }], 12)
}
