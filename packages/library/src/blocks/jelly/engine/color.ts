/* Colour-space helpers.
 *
 * The reference workbench runs on three r160, where colour management is
 * on by default: hex/CSS colours are converted sRGB → linear when a
 * THREE.Color is created, and getHexString() converts back. The installed
 * three here is r149, whose ColorManagement.legacyMode defaults to true.
 *
 * Rather than flipping that global switch (the image family shares this
 * three copy and was tuned against legacy behaviour), convert locally so
 * the acrylic material gets the same linear values as the reference.
 */

import * as THREE from 'three'

export function srgbToLinear(c: number): number {
  return c < 0.04045 ? c * 0.0773993808 : Math.pow(c * 0.9478672986 + 0.0521327014, 2.4)
}

export function linearToSrgb(c: number): number {
  return c < 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 0.41666) - 0.055
}

/** Parses a CSS colour and returns it in the renderer's linear working space. */
export function colorFromCss(css: string): THREE.Color {
  const parsed = new THREE.Color(css)
  // If the host turned colour management on, THREE.Color already converted.
  if (THREE.ColorManagement.legacyMode === false) return parsed

  const out = new THREE.Color()
  out.r = srgbToLinear(parsed.r)
  out.g = srgbToLinear(parsed.g)
  out.b = srgbToLinear(parsed.b)
  return out
}

/**
 * Parses a CSS colour as plain sRGB components, for shaders that composite
 * outside three's colour pipeline (the analytic frosted material).
 */
export function cssToSrgbTuple(css: string): [number, number, number] {
  const parsed = new THREE.Color(css)
  if (THREE.ColorManagement.legacyMode === false) parsed.convertLinearToSRGB()
  return [parsed.r, parsed.g, parsed.b]
}

/** CSS hex for a linear working-space colour, as r160's getHexString() gives. */
export function linearToHex(color: THREE.Color): string {
  if (THREE.ColorManagement.legacyMode === false) return `#${color.getHexString()}`

  const channel = (value: number): string => {
    const srgb = linearToSrgb(Math.max(0, Math.min(1, value)))
    return Math.round(Math.max(0, Math.min(1, srgb)) * 255)
      .toString(16)
      .padStart(2, '0')
  }
  return `#${channel(color.r)}${channel(color.g)}${channel(color.b)}`
}
