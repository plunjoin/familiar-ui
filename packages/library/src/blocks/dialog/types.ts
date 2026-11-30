/** Dialog — a modal surface on the native `<dialog>` element.
 *
 *  The page teleports it to the document body, opens it with `showModal`,
 *  locks scrolling behind it, and puts the focus back where it was when the
 *  dialog closes. A click on the backdrop closes it only when the pointer
 *  lands outside the dialog's own box, so a drag that starts inside and ends
 *  on the backdrop does not dismiss the dialog.
 */

export interface DialogProps {
  /** Id of the element that names the dialog. Required: a dialog with no
   *  accessible name is announced as an unnamed dialog. */
  labelledBy: string
  /** Id of the element that describes the dialog, when the title is not enough. */
  describedBy?: string
  /** Extra class names on the `<dialog>` element, for the caller's own sizing. */
  className?: string
  /** Skip the built-in surface. The caller then owns the width, the colour and
   *  the backdrop through `className` and its own stylesheet. */
  unstyled?: boolean
  /** Close when the backdrop is clicked. Default true. */
  closeOnBackdrop?: boolean
  /** Lock scrolling on the document while the dialog is open. Default true.
   *  The lock is reference counted, so two dialogs open at once do not fight
   *  over `document.body.style.overflow`. Turn it off where the host page
   *  already locks scrolling itself. */
  lockScroll?: boolean
}

/** Emitted when the dialog asks to close: Escape, the backdrop, or the
 *  browser's own cancel. The dialog stays mounted until the caller unmounts it. */
export type DialogClose = void
