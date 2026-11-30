/** Singleton CSS injection for the tooltip family. */
const STYLE_ID = 'familiar-vue-tooltip-styles'

const CSS = /* css */ `
/* ══ Tooltip ═════════════════════════════════════════════════════════════
   One bubble for the whole page. It is positioned against the viewport and
   never takes pointer events, so moving onto it cannot keep it open. */
.fv-tip {
  --tip-ink: #ffffff;
  --tip-slab: #1e1c19;
  --tip-font: var(--font-ui, var(--font-sans, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif));
  position: fixed;
  top: 0;
  left: 0;
  z-index: 2147483000;
  padding: 6px 9px;
  border-radius: 8px;
  background: var(--tip-slab);
  color: var(--tip-ink);
  font-family: var(--tip-font);
  font-size: 11px;
  font-weight: 500;
  line-height: 1.2;
  white-space: nowrap;
  pointer-events: none;
  opacity: 0;
  visibility: hidden;
  transform: translateY(-50%);
  transition: opacity 0.12s ease;
}
.fv-tip.is-visible { opacity: 1; visibility: visible; }
@media (hover: none) {
  .fv-tip { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .fv-tip { transition: none; }
}
`

let injected = false

export function ensureTooltipStyles(): void {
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
