import MessageActionsRoot from './MessageActions.vue'

/** The component's generated declaration uses its runtime props, so every
 *  public type is already nameable from `./types`. */
export const MessageActions = MessageActionsRoot

export { REACTION_SETS } from './sets'
export type {
  MessageActionsPalette,
  MessageActionsProps,
  MessageMenuItem,
  MessageMenuSelect,
  MessageQuickAction,
  MessageQuickActionSelect,
  ReactionChange,
  ReactionChip,
  ReactionOption,
  ReactionSetName,
} from './types'
