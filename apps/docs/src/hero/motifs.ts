/**
 * Hero motifs — one painter per visual language the library ships.
 *
 * The docs hero is not a picture of the product; it *is* the product. Each
 * motif redraws the signature look of one component family with plain 2D
 * canvas calls, so the hero can cycle through the range of the library the
 * same way the catalog lists it.
 *
 * Every painter receives a `MotifContext` and draws only inside it. They
 * share the palette, the clock and the pointer, so a cross-fade between two
 * motifs reads as one continuous instrument rather than two slides.
 */

/** An RGB triple, 0-255 per channel. */
export type Rgb = [number, number, number]

export interface MotifPalette {
  /** Primary ink — the strongest foreground tone of the current theme. */
  ink: Rgb
  /** The library accent, one green in dark mode and one deeper green in light. */
  accent: Rgb
  /** Secondary ink for supporting detail. */
  muted: Rgb
  /** Hairlines and structural strokes. */
  line: Rgb
}

export interface MotifContext {
  ctx: CanvasRenderingContext2D
  /** Stage size in CSS pixels. */
  width: number
  height: number
  /** Seconds since this motif last became the active one. */
  time: number
  palette: MotifPalette
  /** Pointer position, normalised to -1..1 from the stage centre. */
  pointer: { x: number; y: number; active: boolean }
}

export interface Motif {
  /** The component slug this motif stands for. */
  slug: string
  /** Human name, shown as the hero caption. */
  label: string
  /** One phrase describing the technique, shown under the name. */
  detail: string
  draw(c: MotifContext): void
}

/* ── Shared helpers ─────────────────────────────────────────────────────── */

/** `rgb(...)` / `rgba(...)` string from a triple plus an alpha. */
function rgba(color: Rgb, alpha: number): string {
  return `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha})`
}

/** Linear blend between two triples. */
function mix(a: Rgb, b: Rgb, t: number): Rgb {
  const k = Math.min(1, Math.max(0, t))
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k),
  ]
}

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value
}

/** Deterministic hash in 0..1 — a stable "random" number for a given seed. */
function hash01(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

interface Scratch {
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
}

const scratches = new Map<string, Scratch>()

/**
 * A reusable offscreen canvas. Motifs that need an intermediate buffer
 * (the gooey merge) borrow one instead of allocating a canvas per frame.
 */
function scratch(key: string, width: number, height: number): Scratch {
  const existing = scratches.get(key)
  if (existing && existing.canvas.width === width && existing.canvas.height === height) return existing
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('hero motifs: 2d context unavailable')
  const next: Scratch = { canvas, ctx }
  scratches.set(key, next)
  return next
}

const glowSprites = new Map<string, HTMLCanvasElement>()

/**
 * A soft radial sprite used for cheap glows. Drawing a cached sprite is far
 * cheaper than `shadowBlur`, and the result is identical for a point light.
 */
function glowSprite(color: Rgb, size = 64): HTMLCanvasElement {
  const key = color.join(',')
  const existing = glowSprites.get(key)
  if (existing) return existing
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('hero motifs: 2d context unavailable')
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  gradient.addColorStop(0, rgba(color, 0.9))
  gradient.addColorStop(0.32, rgba(color, 0.3))
  gradient.addColorStop(1, rgba(color, 0))
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)
  glowSprites.set(key, canvas)
  return canvas
}

/** Draw a glow sprite centred on a point. */
function drawGlow(ctx: CanvasRenderingContext2D, color: Rgb, x: number, y: number, radius: number, alpha: number): void {
  const sprite = glowSprite(color)
  ctx.globalAlpha = alpha
  ctx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2)
  ctx.globalAlpha = 1
}

/* ── Thinking Orbs — a dotted sphere with a scanning meridian ──────────── */

const SPHERE_POINTS = 460

/** Points spread evenly over a unit sphere (the Fibonacci spiral). */
function fibonacciSphere(count: number): Array<[number, number, number]> {
  const points: Array<[number, number, number]> = []
  const golden = Math.PI * (3 - Math.sqrt(5))
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2
    const radius = Math.sqrt(Math.max(0, 1 - y * y))
    const theta = golden * i
    points.push([Math.cos(theta) * radius, y, Math.sin(theta) * radius])
  }
  return points
}

const spherePoints = fibonacciSphere(SPHERE_POINTS)

/** Rotate a point by yaw around Y, then by pitch around X. */
function rotate(point: [number, number, number], yaw: number, pitch: number): [number, number, number] {
  const [x, y, z] = point
  const cosYaw = Math.cos(yaw)
  const sinYaw = Math.sin(yaw)
  const x1 = x * cosYaw + z * sinYaw
  const z1 = -x * sinYaw + z * cosYaw
  const cosPitch = Math.cos(pitch)
  const sinPitch = Math.sin(pitch)
  const y2 = y * cosPitch - z1 * sinPitch
  const z2 = y * sinPitch + z1 * cosPitch
  return [x1, y2, z2]
}

const orbit: Motif = {
  slug: 'thinking-orbs',
  label: 'Thinking Orbs',
  detail: 'dotted state renderer',
  draw({ ctx, width, height, time, palette, pointer }) {
    const cx = width / 2
    const cy = height / 2
    const radius = Math.min(width, height) * 0.32
    const yaw = time * 0.24 + pointer.x * 0.26
    const pitch = Math.sin(time * 0.19) * 0.2 + pointer.y * 0.2

    // The scan meridian is a great circle in world space that turns around
    // the pole; points close to its plane light up as it sweeps past.
    const scanAngle = time * 0.5
    const scanNormal: [number, number, number] = [Math.sin(scanAngle), 0, Math.cos(scanAngle)]

    ctx.save()
    for (const point of spherePoints) {
      const [x, y, z] = rotate(point, yaw, pitch)
      const sx = cx + x * radius
      const sy = cy - y * radius
      const front = (z + 1) / 2
      const onScan = Math.abs(point[0] * scanNormal[0] + point[2] * scanNormal[2]) < 0.11

      if (onScan) {
        ctx.fillStyle = rgba(palette.accent, 0.85)
        ctx.beginPath()
        ctx.arc(sx, sy, 1.7 + front * 1.1, 0, Math.PI * 2)
        ctx.fill()
        continue
      }

      const dot = 0.55 + front * 1.35
      ctx.fillStyle = rgba(mix(palette.muted, palette.accent, Math.pow(front, 2.2)), 0.12 + front * 0.62)
      ctx.beginPath()
      ctx.arc(sx, sy, dot, 0, Math.PI * 2)
      ctx.fill()
    }

    // The scan circle itself, drawn as a faint ring around the sphere.
    const ringA: [number, number, number] = [Math.cos(scanAngle), 0, -Math.sin(scanAngle)]
    ctx.strokeStyle = rgba(palette.accent, 0.22)
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let i = 0; i <= 72; i++) {
      const theta = (i / 72) * Math.PI * 2
      const world: [number, number, number] = [
        ringA[0] * Math.cos(theta),
        Math.sin(theta),
        ringA[2] * Math.cos(theta),
      ]
      const [x, y] = rotate(world, yaw, pitch)
      const sx = cx + x * radius
      const sy = cy - y * radius
      if (i === 0) ctx.moveTo(sx, sy)
      else ctx.lineTo(sx, sy)
    }
    ctx.stroke()

    // A wide tilted orbit, sitting outside the sphere for depth.
    ctx.strokeStyle = rgba(palette.ink, 0.12)
    ctx.beginPath()
    ctx.ellipse(cx, cy, radius * 1.42, radius * 0.42, Math.sin(time * 0.12) * 0.4, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()

    drawGlow(ctx, palette.accent, cx, cy, radius * 1.5, 0.1)
  },
}

/* ── Liquid Gooey — metaballs that merge into one another ──────────────── */

const GOO_SIZE = 168

/**
 * Threshold the accumulated field into a solid metaball shape.
 *
 * The classic CSS trick is `blur()` followed by `contrast()`, but the
 * contrast step operates on premultiplied colour, which softens the edge
 * instead of hardening it — the result reads as a blur, not as liquid. So
 * the threshold is done here instead: the field's alpha channel is the
 * blurred coverage of the discs, and a smoothstep across a narrow band
 * turns it into a solid body with a smooth neck wherever two blobs meet.
 */
function thresholdField(field: Scratch, out: Scratch, size: number, palette: MotifPalette): void {
  const source = field.ctx.getImageData(0, 0, size, size)
  const pixels = source.data
  const target = out.ctx.createImageData(size, size)
  const targetPixels = target.data

  const [r, g, b] = palette.accent
  // The band sits low enough to keep the whole interior solid, but it is
  // narrow enough that the blurred falloff hardens into an edge instead of
  // staying a halo.
  const low = 0.3
  const high = 0.62

  for (let i = 0; i < pixels.length; i += 4) {
    // Coverage, not colour: the field is white-on-transparent, so alpha is
    // the only channel that survives the blur as a usable scalar.
    const energy = pixels[i + 3] / 255
    let alpha = 0
    if (energy > low) {
      // The clamp matters: the interior saturates at 1, and without it the
      // smoothstep runs past its domain and returns a negative alpha, which
      // punches the body out and leaves only a hollow outline.
      const t = Math.min(1, (energy - low) / (high - low))
      alpha = t * t * (3 - 2 * t)
    }
    if (alpha <= 0) continue
    targetPixels[i] = r
    targetPixels[i + 1] = g
    targetPixels[i + 2] = b
    targetPixels[i + 3] = Math.round(alpha * 255)
  }

  out.ctx.putImageData(target, 0, 0)
}

const gooey: Motif = {
  slug: 'liquid-gooey',
  label: 'Liquid Gooey',
  detail: 'metaball merge',
  draw({ ctx, width, height, time, palette, pointer }) {
    const size = GOO_SIZE
    const field = scratch('goo-field', size, size)
    const shaped = scratch('goo-shaped', size, size)

    // Accumulate white discs additively. Each disc is hard-edged: the blur
    // that follows is what spreads it into a soft halo, and where two halos
    // overlap the coverage sums past the threshold — that is what the
    // threshold later turns into a solid neck of liquid.
    field.ctx.setTransform(1, 0, 0, 1, 0, 0)
    field.ctx.clearRect(0, 0, size, size)
    field.ctx.globalCompositeOperation = 'lighter'

    const blobs = 5
    for (let i = 0; i < blobs; i++) {
      const phase = i * 1.71
      // The blobs orbit a shared centre at a fixed radius, so they drift
      // past one another and the neck between them opens and closes.
      const orbit = size * 0.19
      const bx = size * 0.5 + Math.cos(time * 0.44 + phase) * orbit
      const by = size * 0.5 + Math.sin(time * 0.37 + phase) * orbit * 0.78
      const br = size * (0.1 + 0.014 * Math.sin(time * 0.83 + phase))
      field.ctx.fillStyle = 'rgba(255, 255, 255, 1)'
      field.ctx.beginPath()
      field.ctx.arc(bx, by, br, 0, Math.PI * 2)
      field.ctx.fill()
    }
    field.ctx.globalCompositeOperation = 'source-over'

    // Blur spreads the coverage so the threshold has a gradient to bite on,
    // then the alpha channel is thresholded into the liquid body.
    shaped.ctx.setTransform(1, 0, 0, 1, 0, 0)
    shaped.ctx.clearRect(0, 0, size, size)
    shaped.ctx.filter = `blur(${(size * 0.03).toFixed(2)}px)`
    shaped.ctx.drawImage(field.canvas, 0, 0)
    shaped.ctx.filter = 'none'

    const tinted = scratch('goo-tinted', size, size)
    tinted.ctx.setTransform(1, 0, 0, 1, 0, 0)
    tinted.ctx.clearRect(0, 0, size, size)
    thresholdField(shaped, tinted, size, palette)

    const side = Math.min(width, height) * 0.8
    const drawSize = side * (0.88 + 0.05 * Math.sin(time * 0.6))
    const x = (width - drawSize) / 2
    const y = (height - drawSize) / 2
    ctx.save()
    ctx.imageSmoothingEnabled = true
    ctx.drawImage(tinted.canvas, x, y, drawSize, drawSize)
    ctx.restore()

    drawGlow(ctx, palette.accent, width / 2, height / 2, side * 0.62, 0.14)
  },
}

/* ── Liquid Metal — a chrome ribbon with a travelling highlight ─────────── */

const METAL: Motif = {
  slug: 'liquid-metal',
  label: 'Liquid Metal',
  detail: 'chrome ribbon',
  draw({ ctx, width, height, time, palette }) {
    const bands = 9
    const period = width * 0.42
    const shift = (time * 74) % period

    const ribbon = (centerY: number, thickness: number, amplitude: number, phase: number, alpha: number) => {
      const x0 = width * 0.1
      const x1 = width * 0.9
      const gradient = ctx.createLinearGradient(-period + shift, 0, width + period + shift, 0)
      const stops: Array<[number, string]> = [
        [0, rgba(palette.line, 1)],
        [0.08, rgba(mix(palette.ink, palette.line, 0.4), 1)],
        [0.16, rgba(palette.ink, 1)],
        [0.22, rgba(mix(palette.ink, palette.muted, 0.75), 1)],
        [0.3, rgba(palette.ink, 1)],
        [0.38, rgba(palette.muted, 1)],
        [0.5, rgba(palette.ink, 1)],
        [0.62, rgba(mix(palette.ink, palette.muted, 0.55), 1)],
        [0.72, rgba(palette.ink, 1)],
        [0.8, rgba(palette.muted, 1)],
        [0.9, rgba(palette.ink, 1)],
        [1, rgba(palette.line, 1)],
      ]
      for (const [offset, color] of stops) gradient.addColorStop(offset, color)

      ctx.save()
      ctx.globalAlpha = alpha
      ctx.beginPath()
      const step = 3
      for (let x = x0; x <= x1; x += step) {
        const wave = Math.sin(x * 0.018 + time * 1.1 + phase) * amplitude
        const y = centerY + wave - thickness / 2
        if (x === x0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      for (let x = x1; x >= x0; x -= step) {
        const wave = Math.sin(x * 0.018 + time * 1.1 + phase) * amplitude
        ctx.lineTo(x, centerY + wave + thickness / 2)
      }
      ctx.closePath()
      ctx.fillStyle = gradient
      ctx.fill()

      // Round the cut ends so the ribbon reads as liquid, not a swatch.
      for (const x of [x0, x1]) {
        const wave = Math.sin(x * 0.018 + time * 1.1 + phase) * amplitude
        ctx.beginPath()
        ctx.arc(x, centerY + wave, thickness / 2, 0, Math.PI * 2)
        ctx.fillStyle = gradient
        ctx.fill()
      }

      // A specular highlight travelling along the top edge.
      const hx = x0 + ((time * 130) % (x1 - x0 + 260)) - 130
      const highlight = ctx.createRadialGradient(hx, centerY - thickness / 2, 0, hx, centerY - thickness / 2, thickness * 1.5)
      highlight.addColorStop(0, 'rgba(255,255,255,0.5)')
      highlight.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = highlight
      ctx.fill()
      ctx.restore()
    }

    ribbon(height * 0.46, Math.min(height * 0.17, 62), height * 0.035, 0, 0.95)
    ribbon(height * 0.68, Math.min(height * 0.08, 30), height * 0.022, 2.1, 0.42)

    // Fine machined lines under the ribbon, catching the same light.
    ctx.save()
    ctx.globalAlpha = 0.16
    ctx.strokeStyle = rgba(palette.ink, 1)
    ctx.lineWidth = 1
    for (let i = 0; i < bands; i++) {
      const y = height * 0.78 + i * 5
      const drift = Math.sin(time * 0.6 + i * 0.4) * 12
      ctx.beginPath()
      ctx.moveTo(width * 0.14 + drift, y)
      ctx.lineTo(width * 0.86 + drift, y)
      ctx.stroke()
    }
    ctx.restore()
  },
}

/* ── Text Stream — glyphs churning behind a decode band ────────────────── */

const STREAM_GLYPHS = '01<>[]{}/*+-=≠∆λξω∞░▓█'

const stream: Motif = {
  slug: 'text-stream',
  label: 'Text Stream',
  detail: 'decode sweep',
  draw({ ctx, width, height, time, palette }) {
    const cellW = 13
    const cellH = 19
    const cols = Math.max(4, Math.floor(width / cellW))
    const rows = Math.max(4, Math.floor(height / cellH))
    const originX = (width - cols * cellW) / 2
    const originY = (height - rows * cellH) / 2

    // The band travels down the block: settled text above, live churn in
    // the band, empty space below.
    const travel = (time * 0.16) % 1.35
    const bandTop = Math.floor(travel * rows) - 2
    const bandRows = 4
    const tick = Math.floor(time * 9)

    ctx.save()
    ctx.font = `500 ${Math.round(cellH * 0.66)}px ui-monospace, "SFMono-Regular", Consolas, monospace`
    ctx.textBaseline = 'middle'

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const x = originX + col * cellW
        const y = originY + row * cellH + cellH / 2
        const seed = row * 31 + col * 7
        const inBand = row >= bandTop && row < bandTop + bandRows

        if (inBand) {
          // Churning glyphs, each on its own flicker phase.
          const glyph = STREAM_GLYPHS[Math.floor(hash01(seed + tick * 13) * STREAM_GLYPHS.length)]
          const bright = 0.35 + hash01(seed * 3 + tick) * 0.65
          ctx.fillStyle = rgba(palette.accent, bright)
          ctx.fillText(glyph, x, y)
          continue
        }

        if (row < bandTop) {
          // Settled history: dim, stable glyphs.
          const glyph = STREAM_GLYPHS[Math.floor(hash01(seed) * STREAM_GLYPHS.length)]
          ctx.fillStyle = rgba(palette.ink, 0.16 + hash01(seed * 5) * 0.12)
          ctx.fillText(glyph, x, y)
          continue
        }

        // Below the band the grid is still empty — a faint placeholders grid.
        ctx.fillStyle = rgba(palette.muted, 0.14)
        ctx.fillRect(x + cellW * 0.34, y - 1, 2, 2)
      }
    }

    // The block caret riding the head of the band.
    const caretRow = bandTop + bandRows
    const caretY = originY + caretRow * cellH
    if (caretY > -cellH && caretY < height + cellH) {
      const blink = 0.55 + 0.45 * Math.sin(time * 9)
      ctx.fillStyle = rgba(palette.accent, blink)
      ctx.fillRect(originX - 4, caretY + 1, 3, cellH - 2)
      drawGlow(ctx, palette.accent, originX - 2, caretY + cellH / 2, 26, 0.35 * blink)
    }
    ctx.restore()
  },
}

/* ── Expressive Slider — the wake of bars behind a springy thumb ────────── */

const wave: Motif = {
  slug: 'expressive-slider',
  label: 'Expressive Slider',
  detail: 'elastic wake',
  draw({ ctx, width, height, time, palette }) {
    const x0 = width * 0.13
    const x1 = width * 0.87
    const trackY = height * 0.56
    const trackH = Math.max(22, Math.min(height * 0.09, 40))
    const span = x1 - x0

    // The thumb overshoots and settles, so the fill edge breathes.
    const settle = Math.exp(-((time % 3) * 1.6)) * Math.sin((time % 3) * 7)
    const head = 0.54 + settle * 0.045
    const fillX = x0 + span * head

    ctx.save()
    // Track well.
    ctx.fillStyle = rgba(palette.line, 0.55)
    roundRect(ctx, x0, trackY - trackH / 2, span, trackH, trackH / 2)
    ctx.fill()

    // Fill.
    const fillGradient = ctx.createLinearGradient(x0, 0, fillX, 0)
    fillGradient.addColorStop(0, rgba(mix(palette.accent, palette.muted, 0.45), 0.9))
    fillGradient.addColorStop(1, rgba(palette.accent, 0.95))
    ctx.fillStyle = fillGradient
    roundRect(ctx, x0, trackY - trackH / 2, fillX - x0, trackH, trackH / 2)
    ctx.fill()

    // Wake: bars rise behind the fill edge and trail away from it.
    const bars = 46
    const barW = Math.max(2, span / bars - 3)
    for (let i = 0; i < bars; i++) {
      const p = i / (bars - 1)
      const distance = (p - head) * span
      const envelope = Math.exp(-Math.pow(distance / (span * 0.3), 2))
      const ripple = 0.5 + 0.5 * Math.sin(p * 26 - time * 5)
      const barH = envelope * (0.28 + ripple * 0.62) * trackH * 1.75
      if (barH < 1) continue
      const x = x0 + p * span
      ctx.fillStyle = rgba(palette.accent, 0.18 + envelope * 0.5)
      roundRect(ctx, x, trackY - trackH / 2 - barH * 0.5, barW, barH, barW / 2)
      ctx.fill()
    }

    // Thumb, with a squash that follows the head's velocity.
    const squash = 1 + Math.min(0.22, Math.abs(settle) * 0.5)
    const thumbR = trackH * 0.62
    ctx.save()
    ctx.translate(fillX, trackY)
    ctx.scale(1 / squash, squash)
    const thumb = ctx.createRadialGradient(-thumbR * 0.3, -thumbR * 0.35, thumbR * 0.1, 0, 0, thumbR)
    thumb.addColorStop(0, rgba(palette.ink, 0.98))
    thumb.addColorStop(0.5, rgba(mix(palette.accent, palette.ink, 0.45), 0.96))
    thumb.addColorStop(1, rgba(palette.accent, 0.9))
    ctx.fillStyle = thumb
    ctx.beginPath()
    ctx.arc(0, 0, thumbR, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()

    drawGlow(ctx, palette.accent, fillX, trackY, thumbR * 3.4, 0.28)

    // Baseline ticks, so the control sits on a ruled surface.
    ctx.globalAlpha = 0.16
    ctx.strokeStyle = rgba(palette.ink, 1)
    ctx.lineWidth = 1
    for (let i = 0; i <= 12; i++) {
      const x = x0 + (i / 12) * span
      ctx.beginPath()
      ctx.moveTo(x, trackY + trackH * 0.9)
      ctx.lineTo(x, trackY + trackH * 0.9 + (i % 3 === 0 ? 9 : 5))
      ctx.stroke()
    }
    ctx.globalAlpha = 1
    ctx.restore()
  },
}

/** Rounded rectangle path. */
function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.arcTo(x + w, y, x + w, y + radius, radius)
  ctx.lineTo(x + w, y + h - radius)
  ctx.arcTo(x + w, y + h, x + w - radius, y + h, radius)
  ctx.lineTo(x + radius, y + h)
  ctx.arcTo(x, y + h, x, y + h - radius, radius)
  ctx.lineTo(x, y + radius)
  ctx.arcTo(x, y, x + radius, y, radius)
  ctx.closePath()
}

/**
 * The motifs in the order the hero cycles them. The order also matches the
 * order of the featured rail, so the rail reads as a table of contents for
 * the showreel.
 */
export const MOTIFS: Motif[] = [orbit, gooey, METAL, stream, wave]

/**
 * The backdrop every motif sits on: a faint grid, two slow accent washes,
 * and a soft vignette. It is deliberately faint — it gives the canvas depth
 * without competing with the motif on top of it.
 */
export function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  palette: MotifPalette,
): void {
  ctx.save()
  const step = 28
  ctx.fillStyle = rgba(palette.ink, 0.05)
  for (let y = step; y < height; y += step) {
    for (let x = step; x < width; x += step) {
      ctx.fillRect(x, y, 1, 1)
    }
  }

  const washA = ctx.createRadialGradient(
    width * (0.5 + 0.22 * Math.sin(time * 0.12)),
    height * (0.36 + 0.14 * Math.cos(time * 0.09)),
    0,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.6,
  )
  washA.addColorStop(0, rgba(palette.accent, 0.09))
  washA.addColorStop(1, rgba(palette.accent, 0))
  ctx.fillStyle = washA
  ctx.fillRect(0, 0, width, height)

  const washB = ctx.createRadialGradient(
    width * (0.5 - 0.26 * Math.cos(time * 0.1)),
    height * (0.72 + 0.1 * Math.sin(time * 0.14)),
    0,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.5,
  )
  washB.addColorStop(0, rgba(palette.muted, 0.1))
  washB.addColorStop(1, rgba(palette.muted, 0))
  ctx.fillStyle = washB
  ctx.fillRect(0, 0, width, height)
  ctx.restore()
}
