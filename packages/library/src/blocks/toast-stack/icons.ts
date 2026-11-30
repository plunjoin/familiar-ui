import { h, type VNode } from 'vue'

/** The status and dismiss glyphs, drawn in the same outlined language as
 *  the rest of the library — no runtime icon dependency. They mirror the
 *  Lucide glyphs the source block used. */

interface GlyphProps {
  size?: number
}

function glyph(className: string, size: number, children: VNode[]): VNode {
  return h(
    'svg',
    {
      class: className,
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
    children,
  )
}

export function CircleCheckIcon(props: GlyphProps = {}): VNode {
  return glyph('fv-tst-icon-svg', props.size ?? 18, [
    h('circle', { cx: 12, cy: 12, r: 10 }),
    h('path', { d: 'm9 12 2 2 4-4' }),
  ])
}

export function InfoIcon(props: GlyphProps = {}): VNode {
  return glyph('fv-tst-icon-svg', props.size ?? 18, [
    h('circle', { cx: 12, cy: 12, r: 10 }),
    h('path', { d: 'M12 16v-4' }),
    h('path', { d: 'M12 8h.01' }),
  ])
}

export function CircleXIcon(props: GlyphProps = {}): VNode {
  return glyph('fv-tst-icon-svg', props.size ?? 18, [
    h('circle', { cx: 12, cy: 12, r: 10 }),
    h('path', { d: 'm15 9-6 6' }),
    h('path', { d: 'm9 9 6 6' }),
  ])
}

export function TriangleAlertIcon(props: GlyphProps = {}): VNode {
  return glyph('fv-tst-icon-svg', props.size ?? 18, [
    h('path', {
      d: 'm21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z',
    }),
    h('path', { d: 'M12 9v4' }),
    h('path', { d: 'M12 17h.01' }),
  ])
}

export function XIcon(props: GlyphProps = {}): VNode {
  return glyph('fv-tst-x-svg', props.size ?? 16, [
    h('path', { d: 'M18 6 6 18' }),
    h('path', { d: 'm6 6 12 12' }),
  ])
}
