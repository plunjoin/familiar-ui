/* Aspect-correct canvas textures for the jelly material.
 *
 * Both textures are drawn at the surface's true aspect ratio so capsule
 * ends stay circular and the rim stroke keeps a uniform width. Results are
 * cached by quantised aspect + radius + colour so a page of instances bakes
 * each look once.
 */

import * as THREE from 'three'
import { colorFromCss, linearToHex } from './color'

const textureCache = new Map<string, THREE.CanvasTexture>()

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  halfW: number,
  halfH: number,
  radiusRatio: number
): void {
  const r = THREE.MathUtils.clamp(radiusRatio, 0.04, 1.0) * Math.min(halfW, halfH)
  const x = cx - halfW
  const y = cy - halfH
  const w = halfW * 2
  const h = halfH * 2

  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.arcTo(x + w, y, x + w, y + r, r)
  ctx.lineTo(x + w, y + h - r)
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r)
  ctx.lineTo(x + r, y + h)
  ctx.arcTo(x, y + h, x, y + h - r, r)
  ctx.lineTo(x, y + r)
  ctx.arcTo(x, y, x + r, y, r)
  ctx.closePath()
}

function canvasSize(aspectW: number, aspectH: number): { cw: number; ch: number } {
  const baseRes = 384
  return {
    cw: Math.min(1024, Math.round(baseRes * aspectW)),
    ch: Math.min(1024, Math.round(baseRes * aspectH)),
  }
}

/** Radial, linear-gradient or crystal backing painted behind the shell. */
export function createParametricBackingTexture(
  aspectW: number,
  aspectH: number,
  radiusRatio: number,
  colorHex: string,
  gradientStr: string,
  isCrystal: boolean
): THREE.CanvasTexture {
  const qW = Math.round(aspectW * 20) / 20
  const qH = Math.round(aspectH * 20) / 20
  const qR = Math.round(radiusRatio * 25) / 25
  const key = `back_v4_${qW}_${qH}_${qR}_${colorHex}_${gradientStr || ''}_${isCrystal}`
  const cached = textureCache.get(key)
  if (cached) return cached

  const { cw, ch } = canvasSize(qW, qH)
  const cx = cw / 2
  const cy = ch / 2
  const minDim = Math.min(cw, ch)
  const pad = minDim * 0.045
  const halfW = cx - pad
  const halfH = cy - pad

  const canvas = document.createElement('canvas')
  canvas.width = cw
  canvas.height = ch
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Jelly backing texture: 2D context unavailable')

  ctx.save()
  roundedRectPath(ctx, cx, cy, halfW, halfH, qR)
  ctx.clip()

  if (isCrystal) {
    const grad = ctx.createLinearGradient(0, 0, 0, ch)
    grad.addColorStop(0.0, '#ffffff')
    grad.addColorStop(0.65, '#f1f5f9')
    grad.addColorStop(1.0, '#cbd5e1')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, cw, ch)
  } else if (gradientStr) {
    const stops = gradientStr.split(',').map((s) => s.trim())
    const grad = ctx.createLinearGradient(cw * 0.08, ch * 0.92, cw * 0.92, ch * 0.08)
    stops.forEach((col, idx) => {
      grad.addColorStop(idx / Math.max(1, stops.length - 1), col)
    })
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, cw, ch)
  } else {
    const baseCol = colorFromCss(colorHex)
    const centerGlow = baseCol.clone().offsetHSL(0, 0.04, 0.09)
    const edgeRich = baseCol.clone().offsetHSL(0, 0.06, -0.05)
    const grad = ctx.createRadialGradient(
      cx,
      cy * 0.88,
      minDim * 0.08,
      cx,
      cy,
      Math.max(cw, ch) * 0.56
    )
    grad.addColorStop(0.0, linearToHex(centerGlow))
    grad.addColorStop(0.75, linearToHex(baseCol))
    grad.addColorStop(1.0, linearToHex(edgeRich))
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, cw, ch)
  }
  ctx.restore()

  const tex = new THREE.CanvasTexture(canvas)
  tex.encoding = THREE.sRGBEncoding
  tex.needsUpdate = true
  textureCache.set(key, tex)
  return tex
}

/** Perimeter bevel highlight and inner studio-softbox specular contour. */
export function createParametricRimTexture(
  aspectW: number,
  aspectH: number,
  radiusRatio: number,
  rimColorRgba: string
): THREE.CanvasTexture {
  const qW = Math.round(aspectW * 20) / 20
  const qH = Math.round(aspectH * 20) / 20
  const qR = Math.round(radiusRatio * 25) / 25
  const key = `rim_v4_${qW}_${qH}_${qR}_${rimColorRgba}`
  const cached = textureCache.get(key)
  if (cached) return cached

  const { cw, ch } = canvasSize(qW, qH)
  const cx = cw / 2
  const cy = ch / 2
  const minDim = Math.min(cw, ch)
  const pad = minDim * 0.055
  const halfW = cx - pad
  const halfH = cy - pad

  const canvas = document.createElement('canvas')
  canvas.width = cw
  canvas.height = ch
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Jelly rim texture: 2D context unavailable')

  // 1. Soft glowing perimeter bevel rim
  ctx.save()
  roundedRectPath(ctx, cx, cy, halfW, halfH, qR)
  const rimGrad = ctx.createLinearGradient(0, 0, cw * 0.4, ch)
  rimGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0.94)')
  rimGrad.addColorStop(0.45, rimColorRgba)
  rimGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0.55)')
  ctx.strokeStyle = rimGrad
  ctx.lineWidth = Math.max(3, minDim * 0.032)
  ctx.shadowColor = 'rgba(255, 255, 255, 0.85)'
  ctx.shadowBlur = minDim * 0.035
  ctx.stroke()
  ctx.restore()

  // 2. Crisp inner studio softbox top specular contour
  ctx.save()
  const inset = minDim * 0.055
  const innerR = Math.max(0.04, qR - 0.04)
  roundedRectPath(ctx, cx, cy, halfW - inset, halfH - inset, innerR)
  const specGrad = ctx.createLinearGradient(0, 0, 0, ch)
  specGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0.82)')
  specGrad.addColorStop(0.32, 'rgba(255, 255, 255, 0.14)')
  specGrad.addColorStop(0.75, 'rgba(255, 255, 255, 0.0)')
  specGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0.36)')
  ctx.strokeStyle = specGrad
  ctx.lineWidth = Math.max(1.5, minDim * 0.016)
  ctx.stroke()
  ctx.restore()

  const tex = new THREE.CanvasTexture(canvas)
  tex.encoding = THREE.sRGBEncoding
  tex.needsUpdate = true
  textureCache.set(key, tex)
  return tex
}
