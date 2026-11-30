/** The spring the procheck card stack and carousel share.
 *
 *  `tune` is 0..100. It is read as a damping ratio and written back as
 *  stiffness `k` and per-frame decay `d`, because the ratio is the thing a
 *  person is setting:
 *
 *    0   → zeta ~0.85, heavy, arrives without a ring
 *    50  → zeta ~0.41
 *    100 → zeta ~0.20, lively, two visible rebounds
 *
 *  `dt` is in sixtieths of a second and the decay is raised to it, so a
 *  dropped frame loses the same energy as the frames it replaced. */
export function springOf(tune: number): { k: number; d: number } {
  const t = clamp(tune, 0, 100) / 100
  return { k: 0.08 + t * 0.16, d: 0.62 + t * 0.2 }
}

export interface Spring {
  value: number
  velocity: number
  target: number
  settled: boolean
}

export function springAt(value: number): Spring {
  return { value, velocity: 0, target: value, settled: true }
}

/** Advance one spring by `dtMs` milliseconds. Returns true once it has
 *  snapped to its target, so the caller can stop its frame loop. */
export function tickSpring(spring: Spring, tune: number, dtMs: number, instant = false): boolean {
  if (instant) {
    spring.value = spring.target
    spring.velocity = 0
    spring.settled = true
    return true
  }
  const { k, d } = springOf(tune)
  const dt = clamp(dtMs / 16.67, 0, 2.5)
  spring.velocity += (spring.target - spring.value) * k * dt
  spring.velocity *= Math.pow(d, dt)
  spring.value += spring.velocity * dt
  if (Math.abs(spring.target - spring.value) < 0.02 && Math.abs(spring.velocity) < 0.02) {
    spring.value = spring.target
    spring.velocity = 0
    spring.settled = true
    return true
  }
  spring.settled = false
  return false
}

/** Carousel settle easing: quart out. */
export const quartOut = (t: number) => 1 - (1 - t) ** 4

/** How long a carousel swipe takes, as a multiplier on its tuned duration.
 *  0 is a little over half again as slow, 100 is two and a half times as
 *  fast, 50 is exactly 1. */
export const settleRate = (speed: number) => 1.6 - (clamp(speed, 0, 100) / 100) * 1.2

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

export const mix = (a: number, b: number, t: number) => a + (b - a) * t

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined'
    && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}
