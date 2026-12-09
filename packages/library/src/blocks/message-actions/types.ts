/** Message actions — a message with hover quick actions, a customizable
 *  right-click menu, and an optional inline emoji reaction picker.
 *
 *  With the picker enabled, the message pill is the picker: pressing the
 *  smile button eases the message to the width of the emoji row, picks a
 *  reaction, and flies it down to the chip it belongs to. Chips you are in
 *  are tinted; pressing one joins or leaves it.
 */

export type ReactionSetName = 'Work' | 'Classic' | 'Hearts'

/** One emoji offered by the picker. */
export interface ReactionOption {
  /** The glyph, e.g. "👍". */
  emoji: string
  /** The label named by the tooltip and the emoji's accessible name. */
  label: string
}

/** A reaction already on the message. */
export interface ReactionChip {
  emoji: string
  count: number
  /** Whether the current reader is one of the reactions. */
  mine?: boolean
}

/** Appearance tokens. Any CSS color works; `var()` is welcome. */
export interface MessageActionsPalette {
  /** Text of the message and the count. Default `#17181a`. */
  ink?: string
  /** Raised surfaces: the message pill, the chips and the add button. Default `#fff`. */
  slab?: string
  /** Tint of a chip you are in. Default `#2231dd`. */
  accent?: string
}

export interface MessageActionsProps {
  /** How much the emoji under the pointer swells, 0..100. Default 50. */
  magnify?: number
  /** How springy the pill and the chip landings are, 0..100. Default 45. */
  bounce?: number
  /** Which built-in emoji set to offer: Work, Classic or Hearts. Default Work. */
  set?: ReactionSetName | (string & {})
  /** Corner radius of the closed message pill, in px. Default 20. */
  corner?: number
  /** The message people are reacting to. */
  message?: string
  /** A custom emoji row; overrides `set`. Only used when `picker` is on. */
  emoji?: ReactionOption[]
  /** Show the emoji picker. Off by default: emoji are optional, and the
   *  message can live with only its quick actions and menu. */
  picker?: boolean
  /** Reactions present on first mount. Empty by default; supply chips to
   *  show existing reactions. */
  initial?: ReactionChip[]
  /** Items of the right-click menu. Omit for no custom menu (the browser's
   *  own menu stays). Options are fully yours; selecting one emits
   *  `menu-select` and closes the menu. */
  menu?: MessageMenuItem[]
  /** Icons that appear beside the message on hover. Defaults to a "more"
   *  button (opens `menu`) and a reply arrow. Pass an empty array to keep
   *  the message bare. */
  quickActions?: MessageQuickAction[]
  /** Colors. Defaults to the library's ink/slab/accent tokens. */
  palette?: MessageActionsPalette
  /** Accessible name of the message actions group. Default "Message actions". */
  ariaLabel?: string
  /** Which edge the message sits on. `end` mirrors the hover actions and the
   *  reaction chips onto the inner side. Default `start`. */
  align?: 'start' | 'end'
  /** Pictures shown as the message when `message` is empty, so a picture-only
   *  message still carries the hover actions, menu and reaction picker. */
  images?: { url: string; alt?: string }[]
}

/** One entry of the customizable right-click menu. */
export interface MessageMenuItem {
  /** Returned in `menu-select`; make it unique within the menu. */
  id: string
  /** The visible label. */
  label: string
  /** Optional leading glyph, emoji or short text. */
  icon?: string
  /** Optional trailing key hint, e.g. "⌘C". */
  shortcut?: string
  /** Render in the destructive color. */
  danger?: boolean
  /** Show the item but do not let it be chosen. */
  disabled?: boolean
}

export interface ReactionChange {
  /** The reactions after the change, in chip order. */
  reactions: Array<{ emoji: string; count: number; mine: boolean }>
}

export interface MessageMenuSelect {
  id: string
  item: MessageMenuItem
}

/** One icon shown beside the message while it is hovered or focused. */
export interface MessageQuickAction {
  /** Returned in `quick-action`; make it unique. */
  id: string
  /** Accessible name, and the tooltip. */
  label: string
  /** `more` and `reply` draw built-in glyphs; any other string is shown
   *  as a short glyph or emoji. */
  icon?: 'more' | 'reply' | (string & {})
  /** Open the `menu` under this button instead of emitting `quick-action`. */
  opensMenu?: boolean
}

export interface MessageQuickActionSelect {
  id: string
  action: MessageQuickAction
}

