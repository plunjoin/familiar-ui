/** The four movement styles of the adaptive navigation bar. */
export type NavigationMode = 'stretch' | 'jelly' | 'expand' | 'dock'

/** Where a row-oriented bar is measured from. */
export type NavigationAxis = 'row' | 'column'

/** A built-in line-drawing glyph. */
export type NavigationIcon =
  | 'home'
  | 'search'
  | 'folder'
  | 'bookmark'
  | 'user'
  | 'inbox'

/** One item. `icon` is optional; otherwise `label` is used as the face text. */
export interface NavigationItem {
  /** Stable identity. Defaults to the index when omitted. */
  id?: string
  /** Accessible name and the text shown by `expand`, `jelly` and dock tips. */
  label: string
  /** Built-in SVG glyph name. Custom SVG can be supplied with the `icon` slot. */
  icon?: NavigationIcon
  /** Link target. Omit for an in-component tab/button. */
  href?: string
  /** Optional anchor target, used only when `href` is set. */
  target?: string
}

/** Reported when a gesture or click changes the selected item. */
export interface NavigationChange {
  mode: NavigationMode
  index: number
  item: NavigationItem
  id: string
}

export interface NavigationBarProps {
  /** Which of the four Pro behaviours to show. */
  mode?: NavigationMode
  /** Items to show. Defaults to a five-item navigation set. */
  items?: NavigationItem[]
  /** Selected item id. When set, the parent owns the selection. */
  modelValue?: string
  /** Zero-based item selected initially in uncontrolled use. */
  initial?: number
  /** Optional heading above the bar. Jelly defaults to `Playback speed`. */
  label?: string
  /** Accessible name for the navigation element. */
  ariaLabel?: string

  /** stretch: how far the pill dilates between the old and new slots, 0..100. */
  dilate?: number
  /** stretch / expand: spring overshoot, 0..100. */
  bounce?: number
  /** stretch: animation rate, 0..100; higher is faster. */
  speed?: number
  /** stretch / expand: corner radius in px. */
  corner?: number
  /** stretch: lay the bar out horizontally or vertically. */
  axis?: NavigationAxis

  /** jelly: how much the selected pill jiggles as it lands, 0..100. */
  wobble?: number

  /** dock: maximum glyph scale under the pointer. */
  magnify?: number
  /** dock: how many neighbours on each side feel the pointer. */
  spread?: number
  /** dock: how far the nearest glyph rises, in px. */
  lift?: number
  /** dock: show the travelling name pill above the hovered glyph. */
  tooltips?: boolean

  /** Visual material. `auto` uses glass for stretch/dock and flat for jelly/expand. */
  surface?: 'auto' | 'glass' | 'flat'
}
