/** Copy field — a snippet slab with a copy button.
 *
 *  Two views. The code view is a 296px-wide slab with a hairline header
 *  (file name left, copy glyph right) over an eleven-line, syntax-coloured
 *  snippet. The link view is the published pill field: one line of the
 *  snippet with the copy glyph at its right. Either way, pressing the
 *  glyph copies the text, merges the icon's two pages into a drawn check
 *  and passes a sheen through the characters.
 */

/** Which face the field shows. Default `code`. */
export type CopyFieldView = 'code' | 'link'

/** Appearance tokens. Any CSS color works; `var()` is welcome. */
export interface CopyFieldPalette {
  /** Text and glyph ink. Default `#17181a`, or `#f4f3f1` on a dark page. */
  ink?: string
  /** The slab surface behind the snippet. Default `#fff`, or `#262626` on a dark page. */
  slab?: string
}

export interface CopyFieldProps {
  /** Which face to show: the full `code` slab or the `link` pill. Default `code`. */
  view?: CopyFieldView
  /** The text to copy and to show in the link pill, as plain text. Omit for
   *  the built-in tokenized `Launch.tsx` snippet. In the code view a custom
   *  text renders without syntax colours. */
  text?: string
  /** Run the built-in mini-highlighter over a custom `text`, colouring
   *  keywords, calls, strings and numbers. Needs `text`. */
  highlight?: boolean
  /** Corner radius of the outer stage, in px. Default 20. */
  corner?: number
  /** Width of the component, in px. The inner field keeps a 40px inset. Default 336. */
  width?: number
  /** Height of the component, in px. Default 330. */
  height?: number
  /** Draw a hairline around the slab. Off by default, as in the source block. */
  stroke?: boolean
  /** Accessible name of the copy button. Defaults to `Copy link` in the
   *  link view and `Copy snippet` in the code view. */
  copyLabel?: string
  /** Name shown in the code view's header. Default `Launch.tsx`. */
  file?: string
  /** Shrink the stage to the slab itself so the field can sit inline in a
   *  flow — inside a chat answer, say. Off by default: the slab then floats
   *  centred in a fixed stage. */
  fit?: boolean
  /** Ink and slab colours. */
  palette?: CopyFieldPalette
}

/** Emitted after the copy button has written to the clipboard. */
export interface CopyFieldCopied {
  /** The text that was copied. */
  text: string
  /** The view the button lives in. */
  view: CopyFieldView
}
