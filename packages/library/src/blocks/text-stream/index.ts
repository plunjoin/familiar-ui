import TextStreamRoot from './TextStream.vue'

/** Streaming text output revealed by a band of glowing ascii characters.
 *
 *  Grow the `text` prop chunk by chunk, the way a real SSE response
 *  arrives, and a band of churning glyphs sweeps over each chunk, settling
 *  into real text behind it. Text present when the component mounts renders
 *  as already-decoded history; only growth animates.
 *
 *  ```
 *  <TextStream :text="answer" :speed="320" charset="matrix" />
 *  ```
 */
export const TextStream = TextStreamRoot

export { RAMPS, resolveRamp, hash01, edgeJitter, churnGlyph } from './engine'
export type { TextStreamCell, TextStreamCharset, TextStreamProps } from './types'
