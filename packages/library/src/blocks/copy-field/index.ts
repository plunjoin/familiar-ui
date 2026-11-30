import CopyFieldRoot from './CopyField.vue'

/** A snippet slab with a copy button: the code view is a hairline header
 *  over a syntax-coloured snippet; the link view is the published pill
 *  field. Pressing the copy glyph merges the icon's two pages into a
 *  drawn check and passes a sheen through the characters.
 *
 *  ```
 *  <CopyField view="code" :corner="20" @copied="onCopied" />
 *  <CopyField view="link" />
 *  ```
 */
export const CopyField = CopyFieldRoot

export { SNIPPET_LINES, SNIPPET_TEXT } from './snippet'
export type { CopyFieldLine, CopyFieldToken } from './snippet'
export { highlightCode } from './highlight'
export { CopyGlyph } from './icons'
export type {
  CopyFieldCopied,
  CopyFieldPalette,
  CopyFieldProps,
  CopyFieldView,
} from './types'
