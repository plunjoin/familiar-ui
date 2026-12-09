/** Messages — a conversation thread, the composer that writes into it, the
 *  inbox that lists conversations, and the settings that decide who may
 *  write and which reminders arrive.
 *
 *  The thread renders one bubble per message and hands each one to
 *  MessageActions, so hover actions, the right-click menu and the emoji
 *  reaction picker come from that component unchanged. The composer adds
 *  what a plain text box cannot: pictures and a row of emoji.
 */

import type { MessageMenuItem, MessageQuickAction, ReactionChip, ReactionOption } from '../message-actions/types'

/** One person in a conversation. */
export interface MessagePerson {
  /** Stable id; also what a profile link is built from. */
  id: string
  /** The name shown beside the avatar. */
  name: string
  /** Avatar image URL. Omit for a letter avatar. */
  avatar?: string
}

/** One picture attached to a message. */
export interface MessageImage {
  /** Address of the picture. */
  url: string
  /** Text shown when the picture cannot load, and its accessible name. */
  alt?: string
}

/** One message in a thread. */
export interface ThreadMessage {
  /** Stable id. */
  id: string
  /** Plain text. May be empty when the message is only pictures. */
  body?: string
  /** Pictures sent with the message. */
  images?: MessageImage[]
  /** A short quote of the message this one answers. Shown above the bubble. */
  replyTo?: string
  /** Id of the message that quote was taken from, so it can be jumped to. */
  replyToId?: string
  /** Written by the reader, so the bubble sits on their side. */
  mine?: boolean
  /** Unix milliseconds, shown under the bubble. */
  createdAt?: number
  /** Reactions already on the message. */
  reactions?: ReactionChip[]
}

/** What the composer hands back when its send button is pressed. */
export interface MessageDraft {
  /** Trimmed text. Empty when the message is only pictures or emoji. */
  body: string
  /** Pictures chosen before sending. */
  images: MessageImage[]
  /** The quote the reader is answering, when they picked Reply. */
  replyTo?: string
}

/** Appearance tokens. Any CSS color works; `var()` is welcome. */
export interface MessagesPalette {
  /** Text. Default `#17181a`. */
  ink?: string
  /** Raised surfaces: bubbles, the composer, the inbox rows. Default `#fff`. */
  slab?: string
  /** The reader's own bubble. Default `#17181a`. */
  accent?: string
  /** Text on the reader's own bubble. Default `#fff`. */
  accentInk?: string
}

export interface MessageComposerProps {
  /** The text being written. Use with `v-model`. */
  modelValue?: string
  /** Placeholder of the text box. */
  placeholder?: string
  /** Disable the whole composer. */
  disabled?: boolean
  /** The send action is in flight; the button shows `sendingLabel`. */
  sending?: boolean
  /** Longest text the box accepts, in characters. Default 2000. */
  maxlength?: number
  /** Most pictures one message may carry. Default 4. */
  maxImages?: number
  /** Emoji offered by the picker. Defaults to a small built-in row. */
  emoji?: ReactionOption[]
  /** Allow attaching pictures. Default true. */
  allowImages?: boolean
  /** Allow inserting emoji. Default true. */
  allowEmoji?: boolean
  /** Label of the send button. Default "Send". */
  sendLabel?: string
  /** Label of the send button while `sending`. Default "Sending…". */
  sendingLabel?: string
  /** Show how much of `maxlength` has been used, beside the send button. */
  counter?: boolean
  /** Accessible name of the text box. Default "Message". */
  ariaLabel?: string
  /** The message being answered, shown as a quote above the box. */
  replyTo?: string
  /** Accessible name of the button that drops the quote. */
  replyClearLabel?: string
  /** Accessible name of the quote, when clicking it jumps back to the message. */
  replyLocateLabel?: string
  /** Colors. */
  palette?: MessagesPalette
}

export interface MessageThreadProps {
  /** The messages, oldest first. */
  messages?: ThreadMessage[]
  /** The other person, named in the thread header. */
  person?: MessagePerson | null
  /** Address of the other person's profile. Renders the header as a link. */
  personHref?: string
  /** Shown when `messages` is empty. */
  emptyLabel?: string
  /** Shown above the thread, for a failed load. */
  error?: string
  /** Offer the emoji reaction picker on each bubble. Default false. */
  picker?: boolean
  /** Emoji row of the reaction picker. */
  emoji?: ReactionOption[]
  /** Right-click menu of each bubble. */
  menu?: MessageMenuItem[]
  /** Hover actions of each bubble. Defaults to MessageActions' own. */
  quickActions?: MessageQuickAction[]
  /** How a timestamp is written. Defaults to a short locale time. */
  formatTime?: (createdAt: number) => string
  /** Colors. */
  palette?: MessagesPalette
  /** Accessible name of the thread. Default "Conversation". */
  ariaLabel?: string
  /** Accessible name of a quote that points back at its message. */
  replyLocateLabel?: string
}

/** One conversation as it appears in an inbox. */
export interface InboxConversation {
  /** Stable id of the conversation. */
  id: string
  /** The other person. */
  with: MessagePerson
  /** Preview of the latest message. */
  last?: string
  /** The latest message was written by the reader. */
  mine?: boolean
  /** Unix milliseconds of the latest message. */
  updatedAt?: number
  /** Messages the reader has not opened. */
  unread?: number
}

export interface MessageInboxProps {
  /** Conversations, newest first. */
  conversations?: InboxConversation[]
  /** Id of the open conversation. */
  active?: string
  /** Shown when `conversations` is empty. */
  emptyLabel?: string
  /** Prefix of the other person's name when the latest message is theirs. */
  minePrefix?: string
  /** How a timestamp is written. */
  formatTime?: (updatedAt: number) => string
  /** Colors. */
  palette?: MessagesPalette
  /** Accessible name of the list. Default "Conversations". */
  ariaLabel?: string
}

/** Who may start a private conversation. */
export type MessagePermission = 'everyone' | 'followers' | 'following' | 'mutual' | 'none'

/** One choice in the private-message permission. */
export interface MessagePermissionOption {
  /** Stored value. */
  value: MessagePermission | (string & {})
  /** Visible label. */
  label: string
  /** One line under the label. */
  hint?: string
}

/** One reminder the reader can turn down. */
export interface NotificationChannel {
  /** Stable id, returned with the saved settings. */
  id: string
  /** Visible name. */
  label: string
  /** One line under the name. */
  hint?: string
  /** Whether it arrives. */
  enabled: boolean
}

export interface MessageSettingsValue {
  /** Who may send a private message. */
  permission: MessagePermission | (string & {})
  /** Which reminders arrive. */
  channels: NotificationChannel[]
}

export interface MessageSettingsProps {
  /** The current settings. */
  modelValue?: MessageSettingsValue
  /** Choices for who may send a private message. */
  permissions?: MessagePermissionOption[]
  /** Heading above the permission choices. */
  permissionLabel?: string
  /** Heading above the reminder switches. */
  channelsLabel?: string
  /** Disable every control. */
  disabled?: boolean
  /** Colors. */
  palette?: MessagesPalette
}
