/** Global, idempotent style injection for <ResizablePanels>.
 *  The published library must work without a separate CSS import (the
 *  package exports map has no stylesheet subpath), so the component
 *  installs its small stylesheet once per document. */
const STYLE_ID = 'familiar-vue-panels-styles'

const CSS = /* css */ `
.fvr {
  --fvr-ink: var(--cd-ink, #17181a);
  --fvr-slab: var(--cd-slab, #ffffff);
  --fvr-accent: var(--accent, #2231dd);
  --fvr-r: 20px;
  --fvr-mute: color-mix(in srgb, var(--fvr-ink) 52%, var(--fvr-slab));
  --fvr-faint: color-mix(in srgb, var(--fvr-ink) 32%, var(--fvr-slab));
  --fvr-line: color-mix(in srgb, var(--fvr-ink) 12%, transparent);
  --fvr-bar: color-mix(in srgb, var(--fvr-ink) 6%, transparent);
  position: relative;
  display: flex;
  box-sizing: border-box;
  overflow: hidden;
  border-radius: var(--fvr-r);
  background: var(--fvr-slab);
  color: var(--fvr-ink);
  font-family: var(--font-ui, var(--font-sans, system-ui, sans-serif));
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
}

.fvr[data-drag] { cursor: col-resize; }

/* Panes clip rather than reflow: a squeezed pane loses its edge, not
   its layout. */
.fvr-pane { position: relative; overflow: hidden; height: 100%; }

/* A pane's named slot fills the pane; the consumer owns its inner scroll. */
.fvr-slot {
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  min-width: 0;
  overflow: hidden;
}

.fvr-in {
  box-sizing: border-box;
  min-width: 72px;
  height: 100%;
  padding: 16px 12px;
  display: flex;
  flex-direction: column;
}

.fvr-title {
  font-size: 14px;
  font-weight: 500;
  line-height: 18px;
  letter-spacing: -0.01em;
  white-space: nowrap;
}

.fvr-px {
  margin-top: 2px;
  font-size: 12px;
  line-height: 16px;
  color: var(--fvr-mute);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.fvr-lines { display: flex; flex-direction: column; gap: 8px; margin-top: 16px; }

.fvr-lines i { display: block; height: 6px; border-radius: 999px; background: var(--fvr-bar); }

/* The visible line is 1px; the strip you take hold of is 16px. */
.fvr-div {
  position: relative;
  flex: none;
  width: 1px;
  background: var(--fvr-line);
  cursor: col-resize;
  touch-action: none;
  outline: none;
  z-index: 1;
  transition: background-color 160ms ease;
}

.fvr-div::before { content: ""; position: absolute; inset: 0 -8px; }

.fvr-grip {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 4px;
  height: 20px;
  border-radius: 999px;
  background: var(--fvr-faint);
  translate: -50% -50%;
  opacity: 0;
  pointer-events: none;
  transition:
    opacity 160ms ease,
    height 220ms cubic-bezier(0.22, 1, 0.36, 1),
    background-color 160ms ease;
}

.fvr-div:hover,
.fvr-div[data-live] { background: var(--fvr-faint); }

.fvr-div:hover .fvr-grip,
.fvr-div[data-live] .fvr-grip,
.fvr-div:focus-visible .fvr-grip { opacity: 1; }

.fvr-div[data-live] .fvr-grip { height: 28px; background: var(--fvr-ink); }

.fvr-div:focus-visible { background: var(--fvr-accent); }
.fvr-div:focus-visible .fvr-grip { background: var(--fvr-accent); }

@media (prefers-reduced-motion: reduce) {
  .fvr-div, .fvr-grip { transition: none; }
}
`

export function ensureStylesInjected(): void {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return
  const style = document.createElement('style')
  style.id = STYLE_ID
  style.textContent = CSS
  document.head.appendChild(style)
}
