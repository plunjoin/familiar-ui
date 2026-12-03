/** One component, eleven ways to type.
 *
 *  The eleven variants are the "Type" family of the Bencho block wall:
 *  a floating label, a password field with its strength rules, a
 *  one-time code, a tag field, an AI autocomplete, a prompt bar, a
 *  command bar, an email field that unfolds its error, an invite
 *  field whose chips fly up into the member faces, a rolling counter
 *  whose digits carry like an odometer, and a search lens that opens
 *  into its own field.
 *
 *  Every variant shares v-model, an optional palette and the same
 *  root element; only the geometry and the gesture differ.
 */
export type InputVariant =
  | 'label'
  | 'password'
  | 'code'
  | 'tags'
  | 'autocomplete'
  | 'chat'
  | 'command'
  | 'error'
  | 'invite'
  | 'counter'
  | 'search'

/** Appearance tokens. Any CSS color works; `var()` is welcome. */
export interface InputPalette {
  /** Text, active marks and the filled action. Default `#17181a`. */
  ink?: string
  /** Raised surfaces: the field, the card, the capsule. Default `#fff`. */
  slab?: string
  /** Recessed ground behind a variant that has no card. Default `#f1f1f0`. */
  ground?: string
  /** Signed-in accent. Default `#2231dd`. Focus rings are not drawn. */
  accent?: string
}

export interface InputFieldProps {
  /** Which input to show. Default 'label'. */
  variant?: InputVariant
  /** Controlled value. Use a string, or an array for `tags` and `invite`. */
  modelValue?: string | string[]
  /** Placeholder; each variant has its own when omitted. */
  placeholder?: string
  /** Disable the field. */
  disabled?: boolean
  /** Field corner radius in px. Each variant clamps it to its own shape. */
  corner?: number
  /** Colors. Defaults to the library's ink/slab tokens. */
  palette?: InputPalette

  /** label: the floating label's text. */
  labelText?: string
  /** label: draw the field as a password with an eye toggle. */
  secret?: boolean
  /** label: keep autofill and password managers away — for a showcase,
   *  not a real form. Default false. */
  showcase?: boolean

  /** password: shortest password the length rule accepts. Default 8. */
  minLength?: number
  /** password: show the strength meter and the four rule checks.
   *  Default false. */
  showRules?: boolean

  /** code: how many digits, 4 or 6. Default 6. */
  length?: 4 | 6
  /** code: what a full row gets back. Default 'Accept'. */
  answer?: 'Accept' | 'Reject'

  /** tags: how many tags the field holds, 3..10. Default 6. */
  maxTags?: number
  /** tags: show the suggestion menu. Default true. */
  suggest?: boolean
  /** tags: the suggestion vocabulary. */
  suggestions?: string[]
  /** tags: tags present on first mount. */
  defaultTags?: string[]
  /** tags / invite / counter / search: how lively the spring is, 0..100.
   *  Default 40. */
  bounce?: number

  /** autocomplete: the text already in the field. */
  draft?: string
  /** autocomplete: the ending offered first, as words. */
  firstWords?: string[]
  /** autocomplete: the ending offered after the draft changes, as words. */
  nextWords?: string[]
  /** autocomplete: pause before a fresh ending arrives, ms. Default 500. */
  delay?: number
  /** autocomplete: gap between one suggested word and the next, ms. */
  stream?: number

  /** chat: show the + attach button. Default true. */
  attach?: boolean
  /** chat: show the model menu. Default true. */
  modelMenu?: boolean
  /** chat: show the Low / Medium / High effort step. Default true. */
  effort?: boolean
  /** chat: the model names in the menu. */
  models?: string[]
  /** chat: the effort names. */
  efforts?: string[]
  /** chat: overshoot of the open curve, 0..100. Default 40. */
  chatBounce?: number

  /** command: how far the button stretches before it breaks free, px. Default 3. */
  bridge?: number
  /** command: the goo's edge contrast. Default 22. */
  edge?: number
  /** command: ms before an open bar closes itself. Default 3800. */
  autoClose?: number

  /** error: the message a bad submit unfolds. */
  errorMessage?: string

  /** invite: the share card's title. */
  title?: string
  /** invite: the member initials already on the card. */
  members?: string[]
  /** invite: the chips present on first mount. */
  initialInvites?: string[]
  /** invite / counter: ms between one chip or digit column and the next.
   *  Default 70. */
  stagger?: number

  /** counter: the count on first mount. Default 95. */
  start?: number

  /** search: let the shut lens lean toward the cursor. Ignored while
   *  `ball` is on — the ball owns the pointer. Default true. */
  follow?: boolean
  /** search: how far the shut lens leans toward the cursor, 0..100.
   *  Default 50. */
  give?: number
  /** search: the resting width of the open field, px. Defaults to 270, and
   *  to 240 on a narrow screen. */
  searchWidth?: number
  /** search: make the shut lens a drag ball — grab it, drag it around the
   *  frame and a gooey tail trails behind; it springs home on release and a
   *  plain click still opens the field. Disabled under reduced motion.
   *  Default false. */
  ball?: boolean
}

export interface InputChange {
  variant: InputVariant
  value: string | string[]
}

export interface InputSubmit {
  variant: InputVariant
  value: string
}

export interface InputInvite {
  emails: string[]
}

export interface InputVerify {
  code: string
  ok: boolean
}
