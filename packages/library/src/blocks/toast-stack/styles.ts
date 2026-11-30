/** Singleton CSS injection for the toast-stack family. The package has no
 *  stylesheet subpath, so importing the component installs its sheet once. */
const STYLE_ID = 'familiar-vue-toast-stack-styles'

const CSS = /* css */ `
/* ══ Toast stack ════════════════════════════════════════════════════════
   Three toasts stacked, fanning into a list on hover. Tones are the source
   block's: the front one white, the tucked ones a barely-there 6% grey —
   both the same, so they read as paper behind paper rather than a
   darkening ramp. Where the source separates them with a soft shadow,
   this uses a faint hairline. Status icons are their own solid colours,
   never faded. */
.fv-tst {
  --tst-ink: #17181a;
  --tst-slab: #ffffff;
  --tst-accent: #2231dd;
  --tst-success: #1f9d55;
  --tst-error: #e5484d;
  --tst-warning: #e09a12;
  --tst-info: color-mix(in srgb, var(--tst-ink) 52%, var(--tst-slab));
  --tst-mute: color-mix(in srgb, var(--tst-ink) 52%, var(--tst-slab));
  --tst-wash: color-mix(in srgb, var(--tst-ink) 6%, var(--tst-slab));
  --tst-r: 20px;
  --tst-w: 300px;
  --tst-font: var(--font-ui, var(--font-sans, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif));
  position: relative;
  display: block;
  width: min(var(--tst-w), 100%);
  font-family: var(--tst-font);
  color: var(--tst-ink);
  -webkit-tap-highlight-color: transparent;
}

.fv-tst[data-theme="dark"] {
  --tst-ink: #f4f3f1;
  --tst-slab: #262626;
  --tst-accent: #8c9bff;
  --tst-success: #4cc38a;
  --tst-error: #ff6369;
  --tst-warning: #f5b944;
}

.fv-tst *, .fv-tst *::before, .fv-tst *::after { box-sizing: border-box; }
.fv-tst button { font: inherit; color: inherit; letter-spacing: inherit; }

/* ── the slot carries the spring; the toast carries the surface ───────── */
.fv-tst-slot {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 64px;
  transform-origin: 50% 0;
  will-change: transform;
}

.fv-tst-toast {
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
  height: 100%;
  gap: 12px;
  padding: 0 12px 0 16px;
  border-radius: var(--tst-r);
  background: var(--tst-slab);
  box-shadow:
    0 1px 2px rgba(0, 0, 0, 0.06),
    inset 0 0 0 1px color-mix(in srgb, var(--tst-ink) 7%, transparent);
  transition:
    background-color 220ms ease,
    box-shadow 220ms ease,
    opacity 200ms ease,
    transform 220ms cubic-bezier(0.4, 0, 1, 1);
}

/* A new toast fades in while its spring rises it from below the front. */
.fv-tst-toast[data-entering] { opacity: 0; }

/* Dismissed: it slides away to the right on the same short ease the source
   used, while the rest close the gap on the shared spring. */
.fv-tst-toast[data-leaving] {
  opacity: 0;
  transform: translateX(60px);
  pointer-events: none;
}

/* tucked: the same near-white for both, and a faint edge so each sliver
   has a line to read by */
.fv-tst:not([data-open]) .fv-tst-slot:not([data-front]) .fv-tst-toast {
  background: var(--tst-wash);
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--tst-ink) 6%, transparent);
}

.fv-tst[data-stroke="on"] .fv-tst-toast {
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--tst-ink) 13%, transparent);
}

/* Only the front one is read while stacked; the rest are slivers. */
.fv-tst-toast > * { transition: opacity 220ms ease; }

.fv-tst:not([data-open]) .fv-tst-slot:not([data-front]) .fv-tst-toast > * { opacity: 0; }

.fv-tst-icon { flex: none; display: grid; place-items: center; }

.fv-tst-toast[data-kind="success"] .fv-tst-icon { color: var(--tst-success); }
.fv-tst-toast[data-kind="error"] .fv-tst-icon { color: var(--tst-error); }
.fv-tst-toast[data-kind="warning"] .fv-tst-icon { color: var(--tst-warning); }
.fv-tst-toast[data-kind="info"] .fv-tst-icon { color: var(--tst-info); }

.fv-tst-text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.fv-tst-text b {
  font-size: 14px;
  font-weight: 500;
  line-height: 18px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  letter-spacing: -0.01em;
}

.fv-tst-body {
  font-size: 13px;
  line-height: 17px;
  color: var(--tst-mute);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.fv-tst-act {
  flex: none;
  height: 28px;
  padding: 0 12px;
  border: 0;
  border-radius: 999px;
  background: var(--tst-wash);
  color: inherit;
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: scale 160ms cubic-bezier(0.22, 1, 0.36, 1);
}

.fv-tst-act:active { scale: 0.96; }

.fv-tst-x {
  flex: none;
  width: 28px;
  height: 28px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 999px;
  background: none;
  color: var(--tst-mute);
  cursor: pointer;
  transition: background-color 160ms ease, color 160ms ease;
}

.fv-tst-x:hover { background: var(--tst-wash); color: var(--tst-ink); }

.fv-tst-act:focus-visible,
.fv-tst-x:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--tst-accent);
}

@media (prefers-reduced-motion: reduce) {
  .fv-tst-toast,
  .fv-tst-toast > * {
    transition-duration: 1ms !important;
    transition-delay: 0ms !important;
  }
}
`

let injected = false

export function ensureToastStackStyles(): void {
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
