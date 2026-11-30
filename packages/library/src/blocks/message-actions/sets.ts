import type { ReactionOption, ReactionSetName } from './types'

/** The three built-in rows. "Work" is the default, and also the fallback
 *  for an unknown `set` name. */
export const REACTION_SETS: Record<ReactionSetName, ReactionOption[]> = {
  Work: [
    { emoji: '👍', label: 'Nice' },
    { emoji: '🎉', label: 'Celebrate' },
    { emoji: '👀', label: 'Looking' },
    { emoji: '✅', label: 'Done' },
    { emoji: '🚀', label: 'Ship it' },
    { emoji: '🔥', label: 'Fire' },
  ],
  Classic: [
    { emoji: '👍', label: 'Like' },
    { emoji: '❤️', label: 'Love' },
    { emoji: '😂', label: 'Haha' },
    { emoji: '😮', label: 'Wow' },
    { emoji: '😢', label: 'Sad' },
    { emoji: '🙏', label: 'Thanks' },
  ],
  Hearts: [
    { emoji: '❤️', label: 'Red' },
    { emoji: '🧡', label: 'Orange' },
    { emoji: '💛', label: 'Yellow' },
    { emoji: '💚', label: 'Green' },
    { emoji: '💙', label: 'Blue' },
    { emoji: '💜', label: 'Purple' },
  ],
}
