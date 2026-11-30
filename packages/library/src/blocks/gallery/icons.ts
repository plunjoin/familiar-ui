import { h, type VNode } from 'vue'

/** Gallery glyphs, drawn in the same 24-unit outlined language as the rest
 *  of the library — no runtime icon dependency. */
function icon(paths: VNode[], opts: { size?: number; fill?: boolean } = {}): VNode {
  const size = opts.size ?? 18
  return h(
    'svg',
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: opts.fill ? 'currentColor' : 'none',
      stroke: opts.fill ? 'none' : 'currentColor',
      'stroke-width': 1.9,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true',
      focusable: 'false',
    },
    paths,
  )
}

const path = (d: string) => h('path', { d })

export function ImageGlyph(props: { size?: number }): VNode {
  return icon([
    h('rect', { x: 3, y: 4, width: 18, height: 16, rx: 3 }),
    h('circle', { cx: 9, cy: 9.5, r: 1.6 }),
    path('M3.5 17l5-4.5 4 3.5 3-3 5 4.5'),
  ], props)
}

export function VideoGlyph(props: { size?: number }): VNode {
  return icon([
    h('rect', { x: 2.5, y: 5, width: 13.5, height: 14, rx: 3 }),
    path('M16 10.5l4.2-2.4a1 1 0 0 1 1.5.87v6.06a1 1 0 0 1-1.5.87L16 13.5'),
  ], props)
}

export function MusicGlyph(props: { size?: number }): VNode {
  return icon([
    path('M9 18V6.2a1 1 0 0 1 .8-.98l8-1.6a1 1 0 0 1 1.2.98V15'),
    h('circle', { cx: 6.5, cy: 18, r: 2.5 }),
    h('circle', { cx: 16.5, cy: 15, r: 2.5 }),
  ], props)
}

export function PlayGlyph(props: { size?: number }): VNode {
  return icon([path('M8 5.4a1 1 0 0 1 1.53-.85l9.2 5.8a1 1 0 0 1 0 1.7l-9.2 5.8A1 1 0 0 1 8 16.6z')], { ...props, fill: true })
}

export function PauseGlyph(props: { size?: number }): VNode {
  return icon([
    h('rect', { x: 7, y: 5, width: 3.6, height: 14, rx: 1.2 }),
    h('rect', { x: 13.4, y: 5, width: 3.6, height: 14, rx: 1.2 }),
  ], { ...props, fill: true })
}

export function CloseGlyph(props: { size?: number }): VNode {
  return icon([path('M6 6l12 12M18 6L6 18')], props)
}

export function VolumeOnGlyph(props: { size?: number }): VNode {
  return icon([
    path('M4 9.5v5a1 1 0 0 0 1 1h2.4l4.2 3.4a1 1 0 0 0 1.6-.8V5.9a1 1 0 0 0-1.6-.8L7.4 8.5H5a1 1 0 0 0-1 1z'),
    path('M16.5 8.8a4.6 4.6 0 0 1 0 6.4'),
    path('M19 6.4a8.2 8.2 0 0 1 0 11.2'),
  ], props)
}

export function VolumeOffGlyph(props: { size?: number }): VNode {
  return icon([
    path('M4 9.5v5a1 1 0 0 0 1 1h2.4l4.2 3.4a1 1 0 0 0 1.6-.8V5.9a1 1 0 0 0-1.6-.8L7.4 8.5H5a1 1 0 0 0-1 1z'),
    path('M16.5 9.5l4.5 5M21 9.5l-4.5 5'),
  ], props)
}

export function MaximizeGlyph(props: { size?: number }): VNode {
  return icon([
    path('M9 4H4v5M15 4h5v5M15 20h5v-5M9 20H4v-5'),
  ], props)
}

export function MinimizeGlyph(props: { size?: number }): VNode {
  return icon([
    path('M4 9h5V4M20 9h-5V4M20 15h-5v5M4 15h5v5'),
  ], props)
}

export function PipGlyph(props: { size?: number }): VNode {
  return icon([
    h('rect', { x: 3, y: 5, width: 18, height: 14, rx: 3 }),
    h('rect', { x: 12, y: 11, width: 7, height: 6, rx: 1.6, fill: 'currentColor', stroke: 'none' }),
  ], props)
}

export function RewindGlyph(props: { size?: number }): VNode {
  return icon([
    path('M4 5v6h6'),
    path('M4.8 15a7.5 7.5 0 1 0 1.8-7.4'),
  ], props)
}

export function ForwardGlyph(props: { size?: number }): VNode {
  return icon([
    path('M20 5v6h-6'),
    path('M19.2 15a7.5 7.5 0 1 1-1.8-7.4'),
  ], props)
}

export function CopyGlyph(props: { size?: number }): VNode {
  return icon([
    h('rect', { x: 9, y: 9, width: 11, height: 11, rx: 2 }),
    path('M15 5.5A2.5 2.5 0 0 0 12.5 3h-7A2.5 2.5 0 0 0 3 5.5v7A2.5 2.5 0 0 0 5.5 15'),
  ], props)
}

export function CheckGlyph(props: { size?: number }): VNode {
  return icon([path('M4.5 12.5l5 5 10-11')], props)
}

export function ArrowUpRightGlyph(props: { size?: number }): VNode {
  return icon([path('M7 17L17 7M8 7h9v9')], props)
}
