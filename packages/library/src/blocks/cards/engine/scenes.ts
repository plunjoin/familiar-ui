import type { CardItem } from '../types'

/** The five scenes the deck paints when no pictures are supplied.
 *  Ported from the procheck swipe deck, which drew everything on a canvas
 *  so the block needed no image files. */
export const DEFAULT_CARDS: CardItem[] = [
  { id: 'bird', title: 'The bird', palette: ['#123f66', '#6aa7b4', '#0d2b25', '#123a1e', '#f3f7e9'], snow: true },
  { id: 'meadow', title: 'The meadow', palette: ['#5b9bd5', '#cfe6d3', '#4a7d54', '#3f6b32', '#e6c86a'] },
  { id: 'pool', title: 'The pool', palette: ['#2a87b8', '#8ed6d2', '#1e6f9c', '#38b7bc', '#e9d9b4'] },
  { id: 'dune', title: 'The dune', palette: ['#6b8ed6', '#f3c7c4', '#df9a9e', '#c76f8e', '#f6ddc0'] },
  { id: 'ridge', title: 'The ridge', palette: ['#254b7a', '#91c4d6', '#355f6b', '#1c3d3f', '#d9e4c2'], snow: true },
]

export interface ResolvedCard {
  id: string
  title: string
  src?: string
  palette: [string, string, string, string, string]
  snow: boolean
  /** Which painted scene stands in when there is no picture. */
  scene: number
}

const FALLBACK = DEFAULT_CARDS[0].palette as [string, string, string, string, string]

export function resolveCards(cards: CardItem[] | undefined): ResolvedCard[] {
  const source = cards && cards.length ? cards : DEFAULT_CARDS
  return source.map((card, i) => ({
    id: card.id ?? `card-${i}`,
    title: card.title ?? '',
    src: card.src,
    palette: card.palette ?? (DEFAULT_CARDS[i % DEFAULT_CARDS.length].palette ?? FALLBACK),
    snow: card.snow ?? false,
    scene: i % DEFAULT_CARDS.length,
  }))
}

/** Paint one scene. `scene` 0 adds the bird; `scene` 2 adds the water lines.
 *  Everything else is the shared ridge-and-ground drawing. */
export function paintScene(
  ctx: CanvasRenderingContext2D,
  card: ResolvedCard,
  width: number,
  height: number,
) {
  const [sky0, sky1, far, near, accent] = card.palette
  const sky = ctx.createLinearGradient(0, 0, 0, height)
  sky.addColorStop(0, sky0)
  sky.addColorStop(1, sky1)
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, width, height)

  ctx.fillStyle = far
  ctx.beginPath()
  ctx.moveTo(-20, height * 0.52)
  ctx.lineTo(width * 0.32, height * 0.12)
  ctx.lineTo(width * 0.72, height * 0.56)
  ctx.closePath()
  ctx.fill()

  if (card.snow) {
    ctx.fillStyle = 'rgba(255,255,255,.85)'
    ctx.beginPath()
    ctx.moveTo(width * 0.32, height * 0.12)
    ctx.lineTo(width * 0.22, height * 0.26)
    ctx.lineTo(width * 0.29, height * 0.23)
    ctx.lineTo(width * 0.34, height * 0.31)
    ctx.lineTo(width * 0.41, height * 0.27)
    ctx.closePath()
    ctx.fill()
  }

  ctx.fillStyle = near
  ctx.beginPath()
  ctx.moveTo(0, height * 0.56)
  ctx.bezierCurveTo(width * 0.25, height * 0.44, width * 0.55, height * 0.78, width, height * 0.5)
  ctx.lineTo(width, height)
  ctx.lineTo(0, height)
  ctx.fill()

  ctx.fillStyle = accent
  ctx.beginPath()
  ctx.ellipse(width * 0.76, height * 0.82, width * 0.184, height * 0.207, -0.3, 0, Math.PI * 2)
  ctx.fill()

  if (card.scene === 0) {
    ctx.fillStyle = '#fbfaf2'
    ctx.beginPath()
    ctx.ellipse(width * 0.22, height * 0.717, width * 0.312, height * 0.113, -0.18, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(width * 0.472, height * 0.633, width * 0.16, height * 0.08, -0.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#e8633d'
    ctx.beginPath()
    ctx.moveTo(width * 0.056, height * 0.693)
    ctx.lineTo(-8, height * 0.733)
    ctx.lineTo(width * 0.064, height * 0.74)
    ctx.fill()
  }

  if (card.scene === 2) {
    ctx.strokeStyle = 'rgba(255,255,255,.6)'
    ctx.lineWidth = 2
    for (let i = 0; i < 7; i++) {
      ctx.beginPath()
      ctx.moveTo(0, height * 0.5 + i * 22)
      ctx.bezierCurveTo(width * 0.28, height * 0.467 + i * 22, width * 0.68, height * 0.54 + i * 22, width, height * 0.493 + i * 22)
      ctx.stroke()
    }
  }
}
