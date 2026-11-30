/** The handful of 24×24 line glyphs the inputs need, kept inline so the
 *  family has no icon dependency. Each is a tiny render-function component:
 *  `<IconEye :size="16" />`. */
import { h, type FunctionalComponent, type VNode } from 'vue'

export interface InputIconProps {
  size?: number | string
  stroke?: number | string
}

type Child = () => VNode[]

function icon(children: Child): FunctionalComponent<InputIconProps> {
  const component: FunctionalComponent<InputIconProps> = (props) =>
    h(
      'svg',
      {
        width: props.size ?? 16,
        height: props.size ?? 16,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': props.stroke ?? 2,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'aria-hidden': 'true',
        focusable: 'false',
      },
      children(),
    )
  return component
}

export const IconEye = icon(() => [
  h('path', {
    d: 'M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0',
  }),
  h('circle', { cx: 12, cy: 12, r: 3 }),
])

export const IconEyeOff = icon(() => [
  h('path', {
    d: 'M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.8 10.8 0 0 1-1.444 2.49',
  }),
  h('path', { d: 'M14.084 14.158a3 3 0 0 1-4.242-4.242' }),
  h('path', {
    d: 'M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143',
  }),
  h('path', { d: 'm2 2 20 20' }),
])

export const IconRotate = icon(() => [
  h('path', { d: 'M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8' }),
  h('path', { d: 'M3 3v5h5' }),
])

export const IconArrowUp = icon(() => [
  h('path', { d: 'm5 12 7-7 7 7' }),
  h('path', { d: 'M12 19V5' }),
])

export const IconArrowRight = icon(() => [
  h('path', { d: 'M5 12h14' }),
  h('path', { d: 'm12 5 7 7-7 7' }),
])

export const IconChevronDown = icon(() => [h('path', { d: 'm6 9 6 6 6-6' })])

export const IconCheck = icon(() => [h('path', { d: 'M20 6 9 17l-5-5' })])

export const IconPlus = icon(() => [
  h('path', { d: 'M5 12h14' }),
  h('path', { d: 'M12 5v14' }),
])

export const IconMinus = icon(() => [h('path', { d: 'M5 12h14' })])

export const IconMic = icon(() => [
  h('path', { d: 'M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z' }),
  h('path', { d: 'M19 10v2a7 7 0 0 1-14 0v-2' }),
  h('path', { d: 'M12 19v3' }),
])

export const IconAudioLines = icon(() => [
  h('path', { d: 'M2 10v3' }),
  h('path', { d: 'M6 6v11' }),
  h('path', { d: 'M10 3v18' }),
  h('path', { d: 'M14 8v7' }),
  h('path', { d: 'M18 5v13' }),
  h('path', { d: 'M22 10v3' }),
])

export const IconAlert = icon(() => [
  h('circle', { cx: 12, cy: 12, r: 10 }),
  h('path', { d: 'M12 8v4' }),
  h('path', { d: 'M12 16h.01' }),
])

export const IconX = icon(() => [
  h('path', { d: 'M18 6 6 18' }),
  h('path', { d: 'm6 6 12 12' }),
])
