/** The reveal engine shared by the component and by app-level theme switches.
 *
 *  It owns everything that is easy to get subtly wrong:
 *
 *  ── THE SNAPSHOTS ─────────────────────────────────────────────────────
 *  `startViewTransition` freezes the old paint, runs our callback, then
 *  stacks the old and new snapshots in the view-transition pseudo tree. A
 *  named element gets its own old/new pair, so it can animate while the rest
 *  of the document stays still. The component gives its surface a unique
 *  `view-transition-name`; the docs site uses the document root instead.
 *
 *  ── NO DEFAULT CROSSFADE ──────────────────────────────────────────────
 *  Those snapshots carry the API's own fade unless told otherwise, and
 *  `plus-lighter` blending would wash out a clipped reveal. A style is
 *  injected for exactly this transition name — never globally — that turns
 *  both off, and seeds the animated snapshot with the 0px (or full) circle
 *  so nothing flashes between the capture and the first frame.
 *
 *  ── COLLAPSE NEEDS A Z-ORDER SWAP ─────────────────────────────────────
 *  The new snapshot paints above the old one. To pull the *outgoing* theme
 *  into the point instead, the old snapshot is lifted above the new one and
 *  its own circle is shrunk to nothing.
 */

import type { ThemeRevealDirection, ThemeRevealOrigin } from './types'

/** The box a reveal is measured against, in viewport coordinates. */
export interface RevealGeometry {
  left: number
  top: number
  width: number
  height: number
}

export interface RevealOptions {
  /** The surface being revealed, in viewport coordinates. */
  geometry: RevealGeometry
  origin: ThemeRevealOrigin
  /** Pointer position in viewport coordinates, used by `origin: 'pointer'`. */
  point?: { x: number; y: number }
  duration: number
  easing: string
  direction: ThemeRevealDirection
  /** `root` for the document, otherwise the element's `view-transition-name`. */
  name: string
  /** Apply the new theme. Runs after the old snapshot is taken. */
  apply: () => void | Promise<void>
}

export interface RevealHandle {
  /** Resolves once the pseudo tree is ready and the animation has started.
   *  Never rejects: a skipped transition still leaves the theme applied. */
  ready: Promise<void>
  /** Resolves after the transition ends and the injected style is removed.
   *  Never rejects. */
  finished: Promise<void>
  /** Skip the animation and settle on the new theme immediately. */
  skip: () => void
}

const NAME_PATTERN = /^[a-zA-Z_][a-zA-Z0-9_-]*$/

/** The circle's centre and the radius that reaches the farthest corner.
 *  The point is clamped to the surface so a click on a border or a stale
 *  measurement can never start the circle outside its own snapshot. */
export function revealCircle(
  geometry: RevealGeometry,
  origin: ThemeRevealOrigin,
  point?: { x: number; y: number },
): { x: number; y: number; radius: number } {
  const { left, top, width, height } = geometry
  let x = width / 2
  let y = height / 2

  if (origin === 'pointer' && point) {
    x = point.x - left
    y = point.y - top
  } else if (origin === 'top-left') {
    x = 0
    y = 0
  } else if (origin === 'top-right') {
    x = width
    y = 0
  } else if (origin === 'bottom-left') {
    x = 0
    y = height
  } else if (origin === 'bottom-right') {
    x = width
    y = height
  }

  x = Math.min(Math.max(x, 0), width)
  y = Math.min(Math.max(y, 0), height)

  const radius = Math.ceil(Math.hypot(Math.max(x, width - x), Math.max(y, height - y))) + 1
  return { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, radius }
}

function installTransitionStyle(
  name: string,
  direction: ThemeRevealDirection,
  circle: { x: number; y: number; radius: number },
): HTMLStyleElement {
  const style = document.createElement('style')
  style.setAttribute('data-fv-theme-reveal', '')
  const start = direction === 'collapse' ? circle.radius : 0
  style.textContent = [
    `::view-transition-group(${name}),`,
    `::view-transition-old(${name}),`,
    `::view-transition-new(${name}) { animation: none; mix-blend-mode: normal; }`,
    direction === 'collapse'
      ? `::view-transition-old(${name}) { z-index: 2; clip-path: circle(${start}px at ${circle.x}px ${circle.y}px); }`
      : `::view-transition-new(${name}) { z-index: 2; clip-path: circle(${start}px at ${circle.x}px ${circle.y}px); }`,
  ].join('\n')
  document.head.appendChild(style)
  return style
}

function circleClip(radius: number, circle: { x: number; y: number }): string {
  return `circle(${radius}px at ${circle.x}px ${circle.y}px)`
}

/** Run a circular theme reveal. Returns `null` when the browser has no View
 *  Transitions API; the new theme is still applied, just without animation. */
export function revealTheme(options: RevealOptions): RevealHandle | null {
  const name = NAME_PATTERN.test(options.name) ? options.name : 'root'
  const circle = revealCircle(options.geometry, options.origin, options.point)
  const apply = options.apply

  let applied = false
  const update = async (): Promise<void> => {
    if (applied) return
    applied = true
    await apply()
  }

  if (typeof document.startViewTransition !== 'function') {
    void update()
    return null
  }

  const style = installTransitionStyle(name, options.direction, circle)
  let transition: ViewTransition
  try {
    transition = document.startViewTransition(update)
  } catch {
    style.remove()
    void update()
    return null
  }

  const finished = transition.finished
    .catch(() => {})
    .finally(() => style.remove())

  const ready = transition.ready
    .then(() => {
      const pseudoElement = options.direction === 'collapse'
        ? `::view-transition-old(${name})`
        : `::view-transition-new(${name})`
      const keyframes = options.direction === 'collapse'
        ? [circleClip(circle.radius, circle), circleClip(0, circle)]
        : [circleClip(0, circle), circleClip(circle.radius, circle)]

      document.documentElement.animate(
        { clipPath: keyframes },
        {
          duration: Math.max(0, options.duration),
          easing: options.easing,
          fill: 'both',
          pseudoElement,
        },
      )
    })
    .catch(() => {
      // A newer transition won, or the document was hidden before the first
      // frame. The theme itself must still land.
      if (!applied) void update()
    })

  return {
    ready,
    finished,
    skip: () => transition.skipTransition(),
  }
}
