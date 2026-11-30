/** Tooltip — one host for every `[data-tip]` on the page.
 *
 *  Mount it once, near the root. Any element that carries a `data-tip`
 *  attribute then shows that text: after a short delay on hover, at once on
 *  keyboard focus. The host flips the bubble to the side of the target that
 *  has room, hides it when the target scrolls off screen, and hides it on
 *  Escape, on a click, and whenever `path` changes.
 *
 *  Touch never opens it. A target whose `aria-expanded` is `"true"` is skipped,
 *  so an open menu does not also show the tooltip of the button that opened it.
 */

export interface TooltipProps {
  /** A value that, when it changes, hides the tooltip. Pass the current route
   *  so a navigation never leaves the bubble pointing at a page that is gone. */
  path?: string
  /** Delay before a hover shows the bubble, in ms. Focus shows it at once.
   *  Default 80. */
  delay?: number
}
