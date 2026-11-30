/* The public prop surface of BotList.vue — a roster built around BotAvatar.
   The avatar half is `BotAvatarProps`, minus the two fields the list owns:
   `size` (from `avatarSize`) and `theme` (from the list's own surface). */

import type { BotAvatarProps } from './types'

/** One row in a BotList. */
export interface BotListItem {
  /** Stable identity. Defaults to the row index. */
  id?: string
  /** Primary line: the bot's name. */
  name: string
  /** Secondary line: the last message, a description, a status. Truncated to one line. */
  preview?: string
  /** How the row's avatar looks. Omitted fields fall back to BotAvatar's defaults. */
  avatar?: Omit<BotAvatarProps, 'size' | 'theme'>
  /** Link target. Omit for an in-component button row. */
  href?: string
  /** Small trailing label, e.g. a timestamp. */
  meta?: string
  /** Unread count shown as a badge beside the name. `0` and below show nothing. */
  unread?: number
  /** Dim the row and block selection. */
  disabled?: boolean
}

/** Payload of the `select` event. */
export interface BotListSelect {
  id: string
  index: number
  item: BotListItem
}

export interface BotListProps {
  /** Rows to show. */
  items: BotListItem[]
  /** Selected row id. When set, the parent owns the selection. */
  modelValue?: string
  /** Row selected initially in uncontrolled use: an id, or an index. */
  initial?: string | number
  /** Accessible name for the list. Default `Bots`. */
  ariaLabel?: string
  /** Layout size of each avatar. Default `48`. */
  avatarSize?: number | string
  /** The surface the list sits on. `auto` reads an ancestor `data-theme`
   * attribute or `dark` / `light` class, then `prefers-color-scheme`. */
  theme?: 'auto' | 'dark' | 'light'
  /** `card` is a rounded panel (default); `plain` is transparent for embedding. */
  surface?: 'card' | 'plain'
  /** Space between rows, in px. Default `6`. */
  gap?: number
  /** Rule between rows. Default `false`. */
  divided?: boolean
  /** Width at or below which rows fold to their avatar alone, for a narrow
   *  rail. Default `190`. Set `0` to keep the rows expanded at any width. */
  compactAt?: number
}
