/** Toast stack — notifications stacked at an edge.
 *
 *  Three toasts, always: the newest in front, the two before it tucked
 *  behind with a sliver of each showing above it. Point at the stack and it
 *  fans out into a list; move away and it gathers back up. Dismiss one and
 *  it slides away while a fresh one rises in at the front, so the stack
 *  never runs out.
 */

/** The status a toast carries. It picks the icon and that icon's colour. */
export type ToastKind = 'success' | 'info' | 'error' | 'warning'

/** One toast in the stack or the replacement pool. */
export interface ToastStackItem {
  /** Stable identity. Omit to let the stack generate one. */
  id?: string | number
  /** Status kind; default `info`. */
  kind?: ToastKind
  /** The toast's headline, kept to one line. */
  title: string
  /** The supporting line under the title, kept to one line. */
  body: string
  /** Label of an inline action button, e.g. `Retry`. Omit for no button. */
  action?: string
  /** What this toast becomes when its action is pressed. Pressing `Retry`
   *  on the default declined payment, for instance, turns that same toast
   *  into `Payment complete` in place. Omit to leave the toast unchanged. */
  resolve?: Partial<Omit<ToastStackItem, 'id' | 'resolve'>>
}

/** Appearance tokens. Any CSS color works; `var()` is welcome. */
export interface ToastStackPalette {
  /** Text of the toasts. Default `#17181a`, or `#f4f3f1` on a dark page. */
  ink?: string
  /** The raised toast surface. Default `#fff`, or `#262626` on a dark page. */
  slab?: string
  /** Keyboard focus ring. Default `#2231dd`, or `#8c9bff` on a dark page. */
  accent?: string
  /** Success icon. Default `#1f9d55`. */
  success?: string
  /** Error icon. Default `#e5484d`. */
  error?: string
  /** Warning icon. Default `#e09a12`. */
  warning?: string
  /** Info icon. Defaults to the body's muted ink. */
  info?: string
}

export interface ToastStackProps {
  /** How much of each tucked toast shows above the one in front, in px. Default 14. */
  peek?: number
  /** Gap between toasts when the stack is open, in px. Default 10. */
  gap?: number
  /** Corner radius of a toast, in px. Default 20. */
  corner?: number
  /** Natural width of the stack in px; it never exceeds its container. Default 300. */
  width?: number
  /** Toasts present on first mount, front first. Defaults to the three-toast demo set. */
  toasts?: ToastStackItem[]
  /** Toasts that rise in at the front as others are dismissed. Defaults to
   *  `toasts` when supplied, otherwise the built-in pool. */
  pool?: ToastStackItem[]
  /** Ink, slab, accent and status colours. */
  palette?: ToastStackPalette
  /** Draw a hairline around every toast. Off by default, as in the source block. */
  stroke?: boolean
  /** Accessible name of the notifications region. Default "Notifications". */
  ariaLabel?: string
}

/** Emitted after a toast has been dismissed. */
export interface ToastStackDismiss {
  /** The toast that was dismissed, at the moment it was dismissed. */
  toast: ToastStackItem
  /** Its index at the moment it was dismissed; 0 is the front. */
  index: number
}

/** Emitted when a toast's inline action is pressed. */
export interface ToastStackAction {
  /** The toast carrying the action. */
  toast: ToastStackItem
  /** Its index at the moment the action was pressed. */
  index: number
}
