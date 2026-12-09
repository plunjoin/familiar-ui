import type { ReactionOption } from '../message-actions/types'

/** The row the composer offers when the caller does not bring one. It is
 *  the same set the message-actions picker calls "Classic", kept here so the
 *  composer does not have to import that family's data. */
export const COMPOSER_EMOJI: ReactionOption[] = [
  { emoji: '\u{1F44D}', label: 'Like' },
  { emoji: '❤️', label: 'Love' },
  { emoji: '\u{1F602}', label: 'Haha' },
  { emoji: '\u{1F62E}', label: 'Wow' },
  { emoji: '\u{1F622}', label: 'Sad' },
  { emoji: '\u{1F64F}', label: 'Thanks' },
  { emoji: '\u{1F389}', label: 'Celebrate' },
  { emoji: '\u{1F525}', label: 'Fire' },
  { emoji: '\u{1F440}', label: 'Looking' },
  { emoji: '✅', label: 'Done' },
  { emoji: '\u{1F680}', label: 'Ship it' },
  { emoji: '\u{1F44F}', label: 'Clap' },
  { emoji: '\u{1F60A}', label: 'Smile' },
  { emoji: '\u{1F914}', label: 'Thinking' },
  { emoji: '\u{1F44C}', label: 'Ok' },
  { emoji: '✨', label: 'Sparkle' },
]
