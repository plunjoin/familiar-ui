/* Constant-width normal-offset + medial-axis-spine jelly geometry.
 *
 * Ported from the reference `jelly-button` workbench. The perimeter is
 * sampled through eight topological segments (four straight edges and four
 * corner arcs) so an inset rounded box evaluated at the same sample index
 * is a mathematically parallel offset ring — the bevel keeps the same
 * physical width on the top and bottom edges and around capsule ends.
 *
 * The flat face does not fan out from one centre point: its rings collapse
 * onto the 1D medial-axis spine, so a wide pill has no diagonal star-burst
 * triangles.
 */

import * as THREE from 'three'

const geometryCache = new Map<string, THREE.BufferGeometry>()

/**
 * Evaluates a rounded rectangle / capsule / circle perimeter of half
 * dimensions (hx, hy) and corner radius R through a structured eight-segment
 * parameter.
 */
export function buildStructuredPerimeterSamples(
  hx: number,
  hy: number,
  R: number,
  cornerSegs: number,
  edgeSegsX: number,
  edgeSegsY: number
): Array<[number, number]> {
  const r = Math.min(R, hx, hy)
  const sx = Math.max(0, hx - r)
  const sy = Math.max(0, hy - r)
  const pts: Array<[number, number]> = []

  // Segment 0: right straight edge (x = +hx, y from -sy to +sy)
  for (let i = 0; i < edgeSegsY; i++) {
    const t = i / edgeSegsY
    pts.push([hx, -sy + 2 * sy * t])
  }
  // Segment 1: top-right corner arc (0 → PI/2)
  for (let i = 0; i < cornerSegs; i++) {
    const a = (i / cornerSegs) * (Math.PI * 0.5)
    pts.push([sx + r * Math.cos(a), sy + r * Math.sin(a)])
  }
  // Segment 2: top straight edge (y = +hy, x from +sx to -sx)
  for (let i = 0; i < edgeSegsX; i++) {
    const t = i / edgeSegsX
    pts.push([sx - 2 * sx * t, hy])
  }
  // Segment 3: top-left corner arc (PI/2 → PI)
  for (let i = 0; i < cornerSegs; i++) {
    const a = Math.PI * 0.5 + (i / cornerSegs) * (Math.PI * 0.5)
    pts.push([-sx + r * Math.cos(a), sy + r * Math.sin(a)])
  }
  // Segment 4: left straight edge (x = -hx, y from +sy to -sy)
  for (let i = 0; i < edgeSegsY; i++) {
    const t = i / edgeSegsY
    pts.push([-hx, sy - 2 * sy * t])
  }
  // Segment 5: bottom-left corner arc (PI → 3PI/2)
  for (let i = 0; i < cornerSegs; i++) {
    const a = Math.PI + (i / cornerSegs) * (Math.PI * 0.5)
    pts.push([-sx + r * Math.cos(a), -sy + r * Math.sin(a)])
  }
  // Segment 6: bottom straight edge (y = -hy, x from -sx to +sx)
  for (let i = 0; i < edgeSegsX; i++) {
    const t = i / edgeSegsX
    pts.push([-sx + 2 * sx * t, -hy])
  }
  // Segment 7: bottom-right corner arc (3PI/2 → 2PI)
  for (let i = 0; i < cornerSegs; i++) {
    const a = Math.PI * 1.5 + (i / cornerSegs) * (Math.PI * 0.5)
    pts.push([sx + r * Math.cos(a), -sy + r * Math.sin(a)])
  }

  pts.push([pts[0][0], pts[0][1]])
  return pts
}

/**
 * Builds (and caches) the bevelled acrylic block for an aspect ratio and
 * corner radius. `aspectW` and `aspectH` are normalised so the shorter side
 * is 1.
 */
export function getParametricJellyGeometry(
  aspectW: number,
  aspectH: number,
  radiusRatio: number
): THREE.BufferGeometry {
  const qW = Math.round(aspectW * 20) / 20
  const qH = Math.round(aspectH * 20) / 20
  const qR = Math.round(THREE.MathUtils.clamp(radiusRatio, 0.06, 1.0) * 50) / 50
  const key = `geo_v4_${qW}_${qH}_${qR}`
  const cached = geometryCache.get(key)
  if (cached) return cached

  const hx = qW * 1.06
  const hy = qH * 1.06
  const minHalf = Math.min(hx, hy)
  const halfDepth = 0.34

  const R = THREE.MathUtils.clamp(qR, 0.06, 1.0) * minHalf
  const bevelW = minHalf * 0.34

  const spineX = Math.max(0, hx - minHalf)
  const spineY = Math.max(0, hy - minHalf)

  const cornerSegs = 24
  const edgeSegsX = Math.max(12, Math.round(20 * (hx / minHalf)))
  const edgeSegsY = Math.max(12, Math.round(20 * (hy / minHalf)))
  const angularSegs = 4 * cornerSegs + 2 * edgeSegsX + 2 * edgeSegsY

  const coreRings = 5
  const bevelRings = 16
  const halfRings = coreRings + bevelRings
  const totalRings = halfRings * 2

  const hxFlat = Math.max(0.02, hx - bevelW)
  const hyFlat = Math.max(0.02, hy - bevelW)
  const rFlat = Math.max(0.015, R - bevelW)
  const flatContour = buildStructuredPerimeterSamples(
    hxFlat,
    hyFlat,
    rFlat,
    cornerSegs,
    edgeSegsX,
    edgeSegsY
  )

  const ringContours2D: Array<Array<[number, number]>> = []
  const ringZAbs: number[] = []

  for (let localRing = 0; localRing <= halfRings; localRing++) {
    if (localRing <= coreRings) {
      // Flat plateau: interpolate from the medial-axis spine to the flat contour.
      const t = localRing / coreRings
      const pts: Array<[number, number]> = []
      for (let a = 0; a <= angularSegs; a++) {
        const [fx, fy] = flatContour[a]
        const mx = THREE.MathUtils.clamp(fx, -spineX, spineX)
        const my = THREE.MathUtils.clamp(fy, -spineY, spineY)
        pts.push([mx + (fx - mx) * t, my + (fy - my) * t])
      }
      ringContours2D.push(pts)
      ringZAbs.push(halfDepth)
    } else {
      // Constant-width parallel-offset bevel.
      const bevelStep = (localRing - coreRings) / bevelRings
      const angle = bevelStep * (Math.PI * 0.5)
      const insetFromFlat = Math.sin(angle)
      const d = bevelW * (1.0 - insetFromFlat)

      const hxOffset = Math.max(0.02, hx - d)
      const hyOffset = Math.max(0.02, hy - d)
      const rOffset = Math.max(0.012, R - d)

      ringContours2D.push(
        buildStructuredPerimeterSamples(
          hxOffset,
          hyOffset,
          rOffset,
          cornerSegs,
          edgeSegsX,
          edgeSegsY
        )
      )

      // Super-elliptical profile: zero slope at the flat face, vertical at the equator.
      ringZAbs.push(halfDepth * Math.pow(Math.max(0, Math.cos(angle)), 0.88))
    }
  }

  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  for (let ringIdx = 0; ringIdx <= totalRings; ringIdx++) {
    const isFront = ringIdx <= halfRings
    const localRing = isFront ? ringIdx : totalRings - ringIdx
    const pts2D = ringContours2D[localRing]
    const vz = (isFront ? 1 : -1) * ringZAbs[localRing]

    for (let a = 0; a <= angularSegs; a++) {
      const [vx, vy] = pts2D[a]
      positions.push(vx, vy, vz)
      uvs.push(vx / (2 * hx) + 0.5, vy / (2 * hy) + 0.5)
    }
  }

  const stride = angularSegs + 1
  for (let rIdx = 0; rIdx < totalRings; rIdx++) {
    for (let a = 0; a < angularSegs; a++) {
      const r0 = rIdx * stride + a
      const r1 = r0 + 1
      const r2 = (rIdx + 1) * stride + a
      const r3 = r2 + 1

      indices.push(r0, r2, r1)
      indices.push(r1, r2, r3)
    }
  }

  const geo = new THREE.BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.computeVertexNormals()

  geometryCache.set(key, geo)
  return geo
}
