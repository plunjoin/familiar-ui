/** Which of the four card behaviours the deck is showing. */
export type CardMode = 'swap' | 'stack' | 'carousel' | 'swipe'

/** One picture in the deck. `src` is optional: without it the deck paints
 *  its own picture for that slot, so the component needs no assets. */
export interface CardItem {
  id?: string
  title?: string
  src?: string
  /** Two sky colours, then the far ridge, the near ground and an accent blob. */
  palette?: [string, string, string, string, string]
  snow?: boolean
}

export interface CardDeckProps {
  /** Which behaviour to show. */
  mode?: CardMode
  /** Pictures to show. Defaults to five painted scenes. */
  cards?: CardItem[]

  /** swap: cycle the front card to the back on its own. */
  auto?: boolean
  /** swap: seconds between automatic cycles. */
  every?: number

  /** stack: how wide the fan opens, 0..100. */
  spread?: number
  /** stack: how springy the fan is, 0..100. */
  bounce?: number
  /** stack: how much the pile disagrees with itself, 0..100. */
  scatter?: number
  /** stack: cards in the pile, 3..6. */
  count?: number

  /** carousel: how far the ring reaches sideways, in px. */
  orbit?: number
  /** carousel: how much smaller the back of the ring is, 0..150. */
  depth?: number
  /** carousel: idle drift, 0..100. 0 holds the ring still. */
  float?: number
  /** carousel: how deep a pointer press sinks a card, 0..100. */
  sink?: number
  /** carousel: how quickly a swipe settles, 0..100. */
  settle?: number
  /** carousel: seconds for one full turn. 0 is off. */
  spin?: number

  /** swipe: how far the deck fans behind the top card, 0..100. */
  fan?: number

  /** Corner radius in px. Each mode clamps it to what its card can hold. */
  corner?: number
}

/** What the deck reports after a gesture changes which card is in front. */
export interface CardDeckChange {
  mode: CardMode
  /** Index of the card now in front, into the `cards` list. */
  index: number
}
