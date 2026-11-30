/** Singleton CSS injection: importing the navigation family installs its
 *  stylesheet once, including for the CJS and CDN-style bundles. */
const STYLE_ID = 'familiar-navigation-styles'

const CSS = /* css */ `
.fv-nav {
  --nv-ink: #17181a;
  --nv-slab: #fff;
  --nv-ground: #f1f1f0;
  --nv-thumb: rgba(23, 24, 26, 0.09);
  --nv-font: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  --nv-r: 20px;
  --nv-ease: cubic-bezier(0.22, 1, 0.36, 1);
  position: relative;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  box-sizing: border-box;
  color: var(--nv-ink);
  font-family: var(--nv-font);
  user-select: none;
  -webkit-user-select: none;
}

.fv-nav[data-surface="glass"] { --nv-ground: rgba(255, 255, 255, 0.58); }
.fv-nav[data-theme="dark"] {
  --nv-ink: #f4f3f1;
  --nv-slab: #262626;
  --nv-ground: rgba(255, 255, 255, 0.12);
  --nv-thumb: rgba(255, 255, 255, 0.14);
}
.fv-nav[data-theme="dark"][data-surface="flat"] { --nv-ground: #171717; }
.fv-nav * { box-sizing: border-box; }

.fv-nav-label {
  align-self: flex-start;
  margin: 0 0 0 2px;
  color: color-mix(in srgb, var(--nv-ink) 58%, var(--nv-slab));
  font-size: 13px;
  line-height: 1.3;
}

.fv-nav-bar {
  position: relative;
  display: inline-flex;
  align-items: center;
  isolation: isolate;
  background: var(--nv-ground);
  border-radius: var(--nv-r);
}
.fv-nav[data-surface="glass"] .fv-nav-bar {
  -webkit-backdrop-filter: blur(2px) saturate(150%);
  backdrop-filter: blur(2px) saturate(150%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35), 0 10px 40px rgba(0, 0, 0, 0.08);
}
.fv-nav[data-surface="glass"] .fv-nav-bar::before {
  content: "";
  position: absolute;
  z-index: 3;
  inset: 0;
  border: 1px solid rgba(255, 255, 255, 0.28);
  border-radius: inherit;
  pointer-events: none;
}

.fv-nav-item {
  position: relative;
  z-index: 1;
  display: inline-grid;
  place-items: center;
  flex: none;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-decoration: none;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.fv-nav-item:focus-visible {
  outline: 2px solid color-mix(in srgb, var(--nv-ink) 70%, var(--nv-slab));
  outline-offset: 2px;
}
.fv-nav-glyph { display: grid; place-items: center; }
.fv-nav-face-text {
  font-size: 13px;
  font-weight: 500;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* ── stretch: a two-phase pill that spans the old and new slots ──────── */
.fv-nav[data-mode="stretch"] .fv-nav-bar {
  gap: var(--nv-gap, 4px);
  padding: var(--nv-pad, 6px);
}
.fv-nav[data-mode="stretch"][data-axis="column"] .fv-nav-bar { flex-direction: column; }
.fv-nav-ind {
  position: absolute;
  top: var(--nv-pad, 6px);
  left: 0;
  border-radius: var(--nv-r);
  background: var(--nv-thumb);
  pointer-events: none;
  will-change: transform, width, height;
}
.fv-nav[data-axis="column"] .fv-nav-ind {
  top: 0;
  left: var(--nv-pad, 6px);
}
.fv-nav-ind[data-phase="stretch"] {
  transition:
    transform var(--nv-stretch, 190ms) var(--nv-ease),
    width var(--nv-stretch, 190ms) var(--nv-ease),
    height var(--nv-stretch, 190ms) var(--nv-ease);
}
.fv-nav-ind[data-phase="settle"] {
  transition:
    transform var(--nv-settle, 420ms) var(--nv-move, cubic-bezier(0.24, 1.34, 0.38, 1)),
    width var(--nv-settle, 420ms) var(--nv-size, cubic-bezier(0.24, 1.34, 0.38, 1)),
    height var(--nv-settle, 420ms) var(--nv-size, cubic-bezier(0.24, 1.34, 0.38, 1));
}
.fv-nav-ind[data-phase="idle"] { transition: none; }
.fv-nav[data-mode="stretch"] .fv-nav-item {
  width: var(--nv-slot, 38px);
  height: var(--nv-slot, 38px);
  border-radius: var(--nv-r);
  opacity: 0.42;
  transition: opacity 220ms var(--nv-ease);
}
.fv-nav[data-mode="stretch"] .fv-nav-item:hover { opacity: 0.72; }
.fv-nav[data-mode="stretch"] .fv-nav-item[data-active="true"] { opacity: 1; }

/* ── jelly: four disagreeing springs, written every frame ───────────── */
.fv-nav[data-mode="jelly"] .fv-nav-bar {
  gap: 4px;
  padding: 20px 14px;
  border-radius: 22px;
  background: var(--nv-slab);
}
.fv-nav[data-mode="jelly"] .fv-nav-item {
  border-radius: 18px;
  transform-origin: 50% 50%;
}
.fv-nav[data-mode="jelly"][data-surface="glass"] .fv-nav-bar { background: var(--nv-ground); }
.fv-nav[data-mode="jelly"] .fv-nav-glyph {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  height: 36px;
  padding: 0 16px;
  border-radius: 18px;
  background: color-mix(in srgb, var(--nv-ink) 7%, var(--nv-slab));
  color: color-mix(in srgb, var(--nv-ink) 72%, var(--nv-slab));
  transition: background-color 200ms ease, color 200ms ease;
}
.fv-nav[data-mode="jelly"] .fv-nav-item[data-active="true"] .fv-nav-glyph {
  background: var(--nv-ink);
  color: var(--nv-slab);
}
.fv-nav[data-mode="jelly"] .fv-nav-item:not([data-active="true"]):hover .fv-nav-glyph { color: var(--nv-ink); }
.fv-nav[data-mode="jelly"] .fv-nav-item:not([data-active="true"]):active .fv-nav-glyph { transform: scale(0.97); }
.fv-nav[data-mode="jelly"] .fv-nav-item:focus-visible { outline: none; }
.fv-nav[data-mode="jelly"] .fv-nav-item:focus-visible .fv-nav-glyph {
  outline: 2px solid var(--nv-focus, #2231dd);
  outline-offset: 2px;
}

/* ── expand: one measured tile behind a label that opens ─────────────── */
.fv-nav[data-mode="expand"] .fv-nav-bar {
  width: max-content;
  min-width: 227px;
  max-width: 100%;
  height: 50px;
  gap: 2px;
  padding: 5px;
  background: color-mix(in srgb, var(--nv-ink) 13%, var(--nv-slab));
}
.fv-nav[data-mode="expand"] .fv-nav-item { flex: 0 0 auto; }
.fv-nav-tile {
  position: absolute;
  top: 5px;
  bottom: 5px;
  left: 0;
  width: 0;
  border-radius: max(6px, calc(var(--nv-r) - 5px));
  background: var(--nv-slab);
  will-change: transform, width;
}
.fv-nav[data-mode="expand"] .fv-nav-item {
  display: inline-flex;
  height: 40px;
  padding: 0 12px;
  border-radius: max(6px, calc(var(--nv-r) - 5px));
  transition: padding 600ms var(--nv-ease);
}
.fv-nav[data-mode="expand"] .fv-nav-item[data-active="true"] { padding: 0 16px 0 12px; }
.fv-nav[data-mode="expand"] .fv-nav-glyph { flex: none; }
.fv-nav-name {
  display: grid;
  grid-template-columns: 0fr;
  transition: grid-template-columns 600ms var(--nv-ease);
}
.fv-nav-name > span {
  overflow: hidden;
  white-space: nowrap;
  padding-left: 0;
  font-size: 14px;
  font-weight: 500;
  letter-spacing: -0.01em;
  opacity: 0;
  translate: -8px 0;
  transition: opacity 160ms ease, translate 420ms var(--nv-ease), padding 600ms var(--nv-ease);
}
.fv-nav[data-mode="expand"] .fv-nav-item[data-active="true"] .fv-nav-name { grid-template-columns: 1fr; }
.fv-nav[data-mode="expand"] .fv-nav-item[data-active="true"] .fv-nav-name > span {
  padding-left: 8px;
  opacity: 1;
  translate: 0 0;
  transition: opacity 420ms ease 160ms, translate 600ms var(--nv-ease) 160ms, padding 600ms var(--nv-ease);
}

/* ── dock: distance-based magnification read from the pointer ────────── */
.fv-nav[data-mode="dock"] .fv-nav-bar {
  align-items: flex-end;
  gap: 12px;
  padding: 12px 16px;
  border-radius: 28px;
  touch-action: pan-y;
}
.fv-nav[data-mode="dock"] .fv-nav-item {
  width: 44px;
  height: 44px;
  opacity: 0.42;
  transition: opacity 220ms ease;
}
.fv-nav[data-mode="dock"] .fv-nav-item[data-near="1"] { opacity: 0.66; }
.fv-nav[data-mode="dock"] .fv-nav-item[data-near="0"],
.fv-nav[data-mode="dock"] .fv-nav-item[data-active="true"] { opacity: 1; }
.fv-nav[data-mode="dock"] .fv-nav-glyph {
  transform-origin: center bottom;
  transition: transform 420ms cubic-bezier(0.24, 1.34, 0.38, 1);
}
.fv-nav-dock-dot {
  position: absolute;
  left: 0;
  bottom: 3px;
  z-index: 2;
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: var(--nv-ink);
  opacity: 0;
  pointer-events: none;
  transition: opacity 220ms ease;
  will-change: transform;
}
.fv-nav-dock-dot[data-ready="true"] { opacity: 0.55; }
.fv-nav-tip {
  position: absolute;
  left: 0;
  bottom: calc(100% + 8px);
  z-index: 2;
  display: inline-flex;
  height: 32px;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-radius: 999px;
  background: var(--nv-ink);
  color: var(--nv-slab);
  font-size: 12px;
  font-weight: 400;
  line-height: 32px;
  white-space: nowrap;
  opacity: 0;
  pointer-events: none;
  transition:
    transform 160ms var(--nv-ease),
    width 160ms var(--nv-ease),
    opacity 160ms var(--nv-ease);
}
.fv-nav-tip[data-ready="false"] { transition: opacity 160ms var(--nv-ease); }
.fv-nav-tip[data-on="true"] { opacity: 1; }
.fv-nav-tip > span { flex: none; }

@media (prefers-reduced-motion: reduce) {
  .fv-nav *, .fv-nav *::before, .fv-nav *::after {
    transition-duration: 1ms !important;
    animation-duration: 1ms !important;
  }
}
`

let injected = false

export function ensureNavigationStyles(): void {
  if (typeof document === 'undefined' || injected) return
  if (document.getElementById(STYLE_ID)) {
    injected = true
    return
  }
  const style = document.createElement('style')
  style.id = STYLE_ID
  style.textContent = CSS
  document.head.appendChild(style)
  injected = true
}
