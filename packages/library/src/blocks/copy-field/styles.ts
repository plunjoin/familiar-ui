/** Singleton CSS injection for the copy-field family. The package has no
 *  stylesheet subpath, so importing the component installs its sheet once. */
const STYLE_ID = 'familiar-vue-copy-field-styles'

const CSS = /* css */ `
/* ══ Copy field ═════════════════════════════════════════════════════════
   A slab with a hairline header over a syntax-coloured snippet, or a pill
   field showing one line of it. Pressing the copy glyph merges the icon's
   two pages into a drawn check and passes a sheen through the characters.
   Only the icon moves; the slab itself never does. */
.fv-cpy {
  --cpy-ink: #17181a;
  --cpy-slab: #ffffff;
  --cpy-r: 20px;
  --cpy-w: 336px;
  --cpy-h: 330px;
  --cpy-font: var(--font-ui, var(--font-sans, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif));
  position: relative;
  display: block;
  width: var(--cpy-w);
  height: var(--cpy-h);
  user-select: none;
  font-family: var(--cpy-font);
  color: var(--cpy-ink);
  -webkit-tap-highlight-color: transparent;
}

.fv-cpy[data-theme="dark"] {
  --cpy-ink: #f4f3f1;
  --cpy-slab: #262626;
}

.fv-cpy *, .fv-cpy *::before, .fv-cpy *::after { box-sizing: border-box; }
.fv-cpy button { font: inherit; color: inherit; letter-spacing: inherit; }

.fv-cpy[data-stroke="on"] :is(.fv-cpy-field, .fv-cpy-code) {
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--cpy-ink) 12%, transparent);
}

/* ── fit mode: the stage shrinks to the slab, so the field can sit inline
   in a flow — inside a chat answer, say. The slab never exceeds its
   container; code wider than it scrolls, the way code cards do. ────────── */
.fv-cpy[data-fit=""] {
  width: min(var(--cpy-w), 100%);
  height: auto;
}

.fv-cpy[data-fit=""] .fv-cpy-field,
.fv-cpy[data-fit=""] .fv-cpy-code {
  position: relative;
  left: auto;
  top: auto;
  translate: none;
  margin: 0 auto;
}

.fv-cpy[data-fit=""] .fv-cpy-field { max-width: 100%; }

.fv-cpy[data-fit=""] .fv-cpy-lines { overflow-x: auto; }

.fv-cpy[data-fit=""] .fv-cpy-ln { min-width: max-content; }

/* ── the link view: the published pill field ──────────────────────────── */
.fv-cpy-field {
  position: absolute;
  left: 50%;
  top: 50%;
  translate: -50% -50%;
  display: flex;
  align-items: center;
  gap: 12px;
  height: 52px;
  padding: 0 8px 0 20px;
  border-radius: var(--cpy-r);
  background: var(--cpy-slab);
  white-space: nowrap;
}

/* ── the code view: a box, the button in its corner, the snippet in the
   UI font and two inks ───────────────────────────────────────────────── */
.fv-cpy-code {
  position: absolute;
  left: 50%;
  top: 50%;
  translate: -50% -50%;
  width: calc(100% - 40px);
  padding: 8px 8px 16px;
  border-radius: max(10px, calc(var(--cpy-r) - 6px));
  background: var(--cpy-slab);
}

/* the divider runs edge to edge: the header reaches out over the box's
   own padding */
.fv-cpy-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 0 -8px 12px;
  padding: 0 8px 8px 20px;
  border-bottom: 1px solid color-mix(in srgb, var(--cpy-ink) 8%, transparent);
}

.fv-cpy-file {
  font-size: 13px;
  font-weight: 500;
  color: color-mix(in srgb, var(--cpy-ink) 52%, var(--cpy-slab));
  letter-spacing: 0em;
}

/* in a header the button is just the icon: grey, and full ink under the
   pointer — no ground at all */
.fv-cpy-code .fv-cpy-btn {
  margin: 0;
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: transparent;
  color: color-mix(in srgb, var(--cpy-ink) 50%, transparent);
  transition: background-color 160ms, color 160ms;
}

.fv-cpy-code .fv-cpy-btn:hover,
.fv-cpy[data-done] .fv-cpy-code .fv-cpy-btn {
  background: transparent;
  color: var(--cpy-ink);
}

.fv-cpy-code .fv-cpy-btn svg { width: 15px; height: 15px; }

.fv-cpy-code .fv-cpy-lines { padding: 0 12px; }

/* the one monospace on the bench: code set any other way does not read as
   code. The colours are the syntax, light and dark */
.fv-cpy-lines {
  font-family: ui-monospace, "SF Mono", "JetBrains Mono", Menlo, Consolas, monospace;
  font-size: 12px;
  font-weight: 400;
  line-height: 20px;
  white-space: pre;
  --cpy-k: #cf3a6b;
  --cpy-f: #7c4ddb;
  --cpy-t: #1d7f5c;
  --cpy-a: #2f6fd1;
  --cpy-s: #b4581b;
  --cpy-n: #2f6fd1;
  --cpy-p: color-mix(in srgb, var(--cpy-ink) 45%, transparent);
  letter-spacing: 0em;
}

.fv-cpy[data-theme="dark"] .fv-cpy-lines {
  --cpy-k: #ff7aa2;
  --cpy-f: #b79bff;
  --cpy-t: #1f9d55;
  --cpy-a: #7cb0ff;
  --cpy-s: #ffb07a;
  --cpy-n: #7cb0ff;
}

.fv-cpy-ln { display: flex; }

.fv-cpy-lines [data-tok="k"] { color: var(--cpy-k); }

.fv-cpy-lines [data-tok="f"] { color: var(--cpy-f); }

.fv-cpy-lines [data-tok="t"] { color: var(--cpy-t); }

.fv-cpy-lines [data-tok="a"] { color: var(--cpy-a); }

.fv-cpy-lines [data-tok="s"] { color: var(--cpy-s); }

.fv-cpy-lines [data-tok="n"] { color: var(--cpy-n); }

.fv-cpy-lines [data-tok="p"] { color: var(--cpy-p); }

.fv-cpy-lead { flex: none; color: color-mix(in srgb, var(--cpy-ink) 52%, var(--cpy-slab)); }

.fv-cpy-line { position: relative; display: flex; font-size: 12px; font-weight: 400; line-height: 20px; letter-spacing: -0.01em; }

/* the link pill sets its line at the reading size; the code slab keeps the
   12px of .fv-cpy-lines so the snippet never leaves the box */
.fv-cpy-field .fv-cpy-line { font-size: 16px; }

.fv-cpy-ch { white-space: pre; }

/* the text answers a copy with one sheen, left to right */
.fv-cpy[data-done] .fv-cpy-ch { animation: cpy-sheen 420ms ease calc(var(--i) * 16ms); }

.fv-cpy-btn {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  margin-left: 8px;
  border-radius: max(6px, calc(var(--cpy-r) - 6px));
  background: color-mix(in srgb, var(--cpy-ink) 6%, transparent);
  color: var(--cpy-ink);
  cursor: pointer;
  transition: background-color 160ms;
}

.fv-cpy-btn:hover { background: color-mix(in srgb, var(--cpy-ink) 12%, transparent); }

/* ══ the icon ═══════════════════════════════════════════════════════════
   Only the icon moves. In order: the back page slides onto the front, the
   pair fades, the check draws. Out runs it backwards, quicker. */
.fv-cpy-back { transition: translate 220ms cubic-bezier(0.22, 1, 0.36, 1) 160ms; }

.fv-cpy-pages { transition: opacity 160ms ease 160ms; }

.fv-cpy-tick { stroke-dasharray: 1; stroke-dashoffset: 1; transition: stroke-dashoffset 160ms ease; }

.fv-cpy[data-done] .fv-cpy-back { translate: 6px 6px; transition: translate 220ms cubic-bezier(0.22, 1, 0.36, 1); }

.fv-cpy[data-done] .fv-cpy-pages { opacity: 0; transition: opacity 160ms ease 220ms; }

.fv-cpy[data-done] .fv-cpy-tick { stroke-dashoffset: 0; transition: stroke-dashoffset 220ms cubic-bezier(0.22, 1, 0.36, 1) 220ms; }

@media (prefers-reduced-motion: reduce) {
  .fv-cpy-back, .fv-cpy-pages, .fv-cpy-tick {
    transition-duration: 160ms !important;
    transition-delay: 0s !important;
  }
}

@keyframes cpy-sheen { 0%, 100% { opacity: 1; } 45% { opacity: 0.35; } }
`

let injected = false

export function ensureCopyFieldStyles(): void {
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
