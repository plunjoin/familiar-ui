import { onBeforeUnmount, onMounted, ref, type CSSProperties, type Ref } from 'vue'
import type { GalleryPalette, GallerySize } from './types'

/** The three dialog width steps, in px. Every panel also shrinks to the
 *  viewport, so these are the widest each step will ever get. */
export const DIALOG_WIDTHS: Record<GallerySize, string> = {
  sm: '760px',
  md: '1020px',
  lg: '1280px',
}

/** Follow the host page's theme: an explicit `data-theme` wins, else the OS. */
export function useGalleryTheme(): Ref<'light' | 'dark'> {
  const theme = ref<'light' | 'dark'>('light')
  let query: MediaQueryList | null = null
  let observer: MutationObserver | null = null

  function read() {
    if (typeof document === 'undefined') return
    const root = document.documentElement
    const explicit = root.dataset.theme ?? (root.classList.contains('dark') ? 'dark' : root.classList.contains('light') ? 'light' : '')
    if (explicit === 'dark' || explicit === 'light') theme.value = explicit
    else theme.value = query?.matches ? 'dark' : 'light'
  }

  onMounted(() => {
    if (typeof window === 'undefined') return
    query = window.matchMedia?.('(prefers-color-scheme: dark)') ?? null
    query?.addEventListener?.('change', read)
    observer = new MutationObserver(read)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] })
    read()
  })
  onBeforeUnmount(() => {
    query?.removeEventListener?.('change', read)
    observer?.disconnect()
  })

  return theme
}

/** Turn a palette into the family's CSS custom properties. Only the keys the
 *  caller set are emitted, so the theme defaults keep the rest. */
export function paletteStyle(palette?: GalleryPalette): CSSProperties {
  if (!palette) return {}
  const style: Record<string, string> = {}
  if (palette.ink) style['--fv-gal-ink'] = palette.ink
  if (palette.muted) style['--fv-gal-muted'] = palette.muted
  if (palette.surface) style['--fv-gal-surface'] = palette.surface
  if (palette.sunken) style['--fv-gal-sunken'] = palette.sunken
  if (palette.accent) style['--fv-gal-accent'] = palette.accent
  if (palette.backdrop) style['--fv-gal-backdrop'] = palette.backdrop
  return style as CSSProperties
}

export function reducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00'
  const minutes = Math.floor(seconds / 60)
  const rest = Math.floor(seconds % 60)
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`
}

/** Lock the page behind a modal; returns the release. The scrollbar's width
 *  is paid back as padding so hiding it does not reflow the page at the same
 *  moment the panel starts travelling. */
export function lockScroll(): () => void {
  if (typeof document === 'undefined') return () => {}
  const body = document.body
  const previousOverflow = body.style.overflow
  const previousPadding = body.style.paddingRight
  const gap = window.innerWidth - document.documentElement.clientWidth
  if (gap > 0) body.style.paddingRight = `${gap}px`
  body.style.overflow = 'hidden'
  return () => {
    body.style.overflow = previousOverflow
    body.style.paddingRight = previousPadding
  }
}

/** Wait for one painted frame. Starting a layer animation only after the
 *  panel has painted keeps the first frame from stalling. */
export function nextFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()))
}

/** Read LRC lines — `[mm:ss.xx]text` — ignoring metadata tags. */
export function parseLrc(text: string | undefined): { time: number; text: string }[] {
  if (!text) return []
  const lines: { time: number; text: string }[] = []
  for (const raw of text.split('\n')) {
    const stamps = [...raw.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)]
    const content = raw.replace(/\[[^\]]+\]/g, '').trim()
    if (!content) continue
    for (const stamp of stamps) {
      lines.push({ time: Number(stamp[1]) * 60 + Number(stamp[2]), text: content })
    }
  }
  return lines.sort((a, b) => a.time - b.time)
}

/** The shared-element tween: start where the source rect sat, end where the
 *  panel now sits. Only transform and opacity are animated — border radius
 *  stays put, so the panel never repaints its contents mid-flight. */
export function animateFromRect(
  element: HTMLElement,
  source: DOMRect | null,
  options: { opacity: number; duration: number },
): Animation | null {
  if (!source || reducedMotion()) return null
  const target = element.getBoundingClientRect()
  if (!target.width || !target.height || !source.width || !source.height) return null
  return element.animate(
    [
      {
        transform: `translate(${source.left - target.left}px, ${source.top - target.top}px) scale(${source.width / target.width}, ${source.height / target.height})`,
        opacity: options.opacity,
      },
      { transform: 'translate(0, 0) scale(1, 1)', opacity: 1 },
    ],
    { duration: options.duration, easing: 'cubic-bezier(0.2, 0.9, 0.25, 1)' },
  )
}

/** The reverse tween, pinned on the final frame until the caller unmounts. */
export function animateToRect(
  element: HTMLElement,
  source: DOMRect | null,
  options: { opacity: number; duration: number },
): Animation | null {
  if (!source || reducedMotion()) return null
  const target = element.getBoundingClientRect()
  if (!target.width || !target.height || !source.width || !source.height) return null
  return element.animate(
    [
      { transform: 'translate(0, 0) scale(1, 1)', opacity: 1 },
      {
        transform: `translate(${source.left - target.left}px, ${source.top - target.top}px) scale(${source.width / target.width}, ${source.height / target.height})`,
        opacity: options.opacity,
      },
    ],
    { duration: options.duration, easing: 'cubic-bezier(0.2, 0.9, 0.25, 1)', fill: 'forwards' },
  )
}

/** Keep Tab inside a dialog. */
export function trapTab(event: KeyboardEvent, root: HTMLElement | null): void {
  if (event.key !== 'Tab' || !root) return
  const focusable = Array.from(
    root.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'),
  ).filter((element) => element.offsetParent !== null)
  if (!focusable.length) return
  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
}
