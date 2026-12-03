/** ProgressRing — a round meter drawn as two SVG circles. */
export interface ProgressRingProps {
  /** Completion from 0 to 100. Values outside the range are clamped. */
  progress: number
  /** Extra class names on the `<svg>` element. */
  className?: string
  /** Radius in the 100×100 viewBox. Default 46. */
  radius?: number
  /** Stroke width in the 100×100 viewBox. Default 4. */
  thickness?: number
  /** Accessible label. Omit for a decorative meter. */
  label?: string
}
