/** Drawer — a side panel on the native `<dialog>` element.
 *
 *  The drawer mounts open, traps focus through `showModal`, keeps the page
 *  behind still, and asks the caller to close it by unmounting. Escape, the
 *  backdrop and the browser's cancel all emit `close` so a busy form can
 *  refuse to dismiss itself.
 */
export interface DrawerProps {
  /** Id of the element that names the drawer. */
  labelledBy: string
  /** Id of the element that describes the drawer, when the title is not enough. */
  describedBy?: string
  /** Which edge the panel enters from. Default `'right'`. */
  side?: 'left' | 'right' | 'top' | 'bottom'
  /** Extra class names on the `<dialog>` element. */
  className?: string
  /** Close when the backdrop is clicked. Default true. */
  closeOnBackdrop?: boolean
  /** Lock document scrolling while open. Default true. */
  lockScroll?: boolean
  /** Hold the drawer open while the caller saves. Default false. */
  busy?: boolean
}

/** Emitted when Escape, the backdrop or the browser asks the drawer to close. */
export type DrawerClose = void
