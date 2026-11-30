/** Singleton CSS injection for the select family. */
const STYLE_ID = 'familiar-vue-select-styles'

const CSS = /* css */ `
/* ══ Select ══════════════════════════════════════════════════════════════
   A combobox button and the listbox that floats from it. The list is
   portalled, so its position is fixed against the viewport. */
.fv-sel {
  --sel-ink: #17181a;
  --sel-muted: #6b6e76;
  --sel-slab: #ffffff;
  --sel-hover: #f3f3f1;
  --sel-line: rgba(23, 24, 26, 0.14);
  --sel-accent: #2231dd;
  --sel-font: var(--font-ui, var(--font-sans, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif));
  position: relative;
  display: inline-flex;
  min-width: 0;
  max-width: 100%;
  vertical-align: middle;
  font-family: var(--sel-font);
  color: var(--sel-ink);
}
.fv-sel[data-theme="dark"] {
  --sel-ink: #f4f3f1;
  --sel-muted: #b4b2ac;
  --sel-slab: #262626;
  --sel-hover: #333333;
  --sel-line: rgba(244, 243, 241, 0.16);
}
.fv-sel *, .fv-sel *::before, .fv-sel *::after { box-sizing: border-box; }

.fv-sel-trigger {
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: auto;
  max-width: 100%;
  min-height: 36px;
  padding: 0 12px;
  border: 1px solid var(--sel-line);
  border-radius: 12px;
  background: var(--sel-slab);
  color: inherit;
  font: inherit;
  font-size: 0.85rem;
  line-height: 1.3;
  cursor: pointer;
}
.fv-sel-trigger:hover { border-color: var(--sel-accent); }
.fv-sel-trigger[aria-expanded="true"] { border-color: var(--sel-accent); }
.fv-sel-trigger:focus-visible { outline: 2px solid var(--sel-accent); outline-offset: 2px; }
.fv-sel-trigger:disabled { opacity: 0.5; cursor: not-allowed; }

.fv-sel-value { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fv-sel-chevron {
  flex: none;
  width: 15px;
  height: 15px;
  color: var(--sel-muted);
  transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1);
}
.fv-sel-trigger[aria-expanded="true"] .fv-sel-chevron { transform: rotate(180deg); color: var(--sel-accent); }

.fv-sel-menu {
  --sel-ink: #17181a;
  --sel-muted: #6b6e76;
  --sel-slab: #ffffff;
  --sel-hover: #f3f3f1;
  --sel-accent: #2231dd;
  --sel-font: var(--font-ui, var(--font-sans, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif));
  position: fixed;
  z-index: 1200;
  padding: 6px;
  border: 1px solid rgba(23, 24, 26, 0.1);
  border-radius: 16px;
  background: var(--sel-slab);
  color: var(--sel-ink);
  font-family: var(--sel-font);
  box-shadow: 0 20px 55px -18px rgba(23, 24, 26, 0.32), 0 4px 14px rgba(23, 24, 26, 0.08);
  overflow-y: auto;
  overscroll-behavior: contain;
  transform-origin: top center;
  animation: fv-sel-in 0.18s cubic-bezier(0.16, 1, 0.3, 1);
}
.fv-sel-menu[data-theme="dark"] {
  --sel-ink: #f4f3f1;
  --sel-muted: #b4b2ac;
  --sel-slab: #262626;
  --sel-hover: #333333;
  border-color: rgba(244, 243, 241, 0.12);
}
.fv-sel-menu[data-placement="top"] { transform-origin: bottom center; animation-name: fv-sel-in-up; }
.fv-sel-menu *, .fv-sel-menu *::before, .fv-sel-menu *::after { box-sizing: border-box; }

.fv-sel-option {
  display: flex;
  align-items: center;
  gap: 9px;
  min-height: 36px;
  padding: 7px 10px;
  border-radius: 10px;
  color: var(--sel-muted);
  font-size: 0.85rem;
  line-height: 1.35;
  cursor: pointer;
  user-select: none;
}
.fv-sel-option[data-active] { background: var(--sel-hover); color: var(--sel-ink); }
.fv-sel-option[aria-selected="true"] { color: var(--sel-ink); font-weight: 600; }
.fv-sel-option[aria-disabled="true"] { opacity: 0.4; cursor: not-allowed; }
.fv-sel-option-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fv-sel-option-icon { display: flex; flex: none; }
.fv-sel-check { flex: none; margin-left: auto; width: 14px; height: 14px; }

@keyframes fv-sel-in { from { opacity: 0; transform: translateY(-6px) scale(0.985); } }
@keyframes fv-sel-in-up { from { opacity: 0; transform: translateY(6px) scale(0.985); } }
@media (prefers-reduced-motion: reduce) {
  .fv-sel-menu { animation: none; }
  .fv-sel-chevron { transition: none; }
}
`

let injected = false

export function ensureSelectStyles(): void {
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
