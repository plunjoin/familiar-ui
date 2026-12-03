/** Singleton CSS injection for the progress ring. */
const STYLE_ID = 'familiar-vue-progress-ring-styles'

const CSS = /* css */ `
.fv-progress-ring {
  --ring-track: rgba(128, 128, 128, 0.24);
  --ring-value: currentColor;
  display: block;
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}
.fv-progress-ring-track,
.fv-progress-ring-value {
  fill: none;
  stroke-linecap: round;
}
.fv-progress-ring-track { stroke: var(--ring-track); }
.fv-progress-ring-value { stroke: var(--ring-value); transition: stroke-dashoffset 180ms linear; }
@media (prefers-reduced-motion: reduce) {
  .fv-progress-ring-value { transition: none; }
}
`

let injected = false

export function ensureProgressRingStyles(): void {
  if (typeof document === 'undefined' || injected) return
  let style = document.getElementById(STYLE_ID) as HTMLStyleElement | null
  if (!style) {
    style = document.createElement('style')
    style.id = STYLE_ID
    document.head.appendChild(style)
  }
  style.textContent = CSS
  injected = true
}
