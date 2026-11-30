import { h, type VNode } from 'vue'

/** The copy glyph, in the same outlined language as the rest of the
 *  library — no runtime icon dependency. The front page (here the back
 *  sheet's edge, `fv-cpy-back`) slides onto the front, the two pages
 *  (`fv-cpy-pages`) fade, and the check (`fv-cpy-tick`) draws. The
 *  transitions live in the family stylesheet. */
export function CopyGlyph(props: { size?: number } = {}): VNode {
  const size = props.size ?? 17
  return h(
    'svg',
    {
      width: size,
      height: size,
      viewBox: '0 0 18 18',
      fill: 'none',
      'aria-hidden': 'true',
      focusable: 'false',
    },
    [
      h('rect', {
        class: 'fv-cpy-back',
        x: 6,
        y: 6,
        width: 9,
        height: 9,
        rx: 2,
        stroke: 'currentColor',
        'stroke-width': 1.5,
      }),
      h('g', { class: 'fv-cpy-pages' }, [
        h('path', {
          d: 'M12.5 4.5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v6.5a2 2 0 0 0 2 2h.5',
          stroke: 'currentColor',
          'stroke-width': 1.5,
          'stroke-linecap': 'round',
        }),
      ]),
      h('path', {
        class: 'fv-cpy-tick',
        d: 'm3.5 9.5 3 3 6-7',
        stroke: 'currentColor',
        'stroke-width': 1.7,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        pathLength: 1,
      }),
    ],
  )
}
