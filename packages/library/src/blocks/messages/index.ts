import MessageComposerRoot from './MessageComposer.vue'
import MessageThreadRoot from './MessageThread.vue'
import MessageInboxRoot from './MessageInbox.vue'
import MessageSettingsRoot from './MessageSettings.vue'

/** A box for writing one message: text, pictures and an emoji row. */
export const MessageComposer = MessageComposerRoot

/** A conversation rendered as message-actions bubbles. */
export const MessageThread = MessageThreadRoot

/** A list of conversations with unread counts. */
export const MessageInbox = MessageInboxRoot

/** Who may send a private message, and which reminders arrive. */
export const MessageSettings = MessageSettingsRoot

export { COMPOSER_EMOJI } from './emoji'
export { ensureMessagesStyles } from './styles'
export type {
  InboxConversation,
  MessageComposerProps,
  MessageDraft,
  MessageImage,
  MessageInboxProps,
  MessagePermission,
  MessagePermissionOption,
  MessagePerson,
  MessageSettingsProps,
  MessageSettingsValue,
  MessageThreadProps,
  MessagesPalette,
  NotificationChannel,
  ThreadMessage,
} from './types'
