/** Singleton CSS injection for the form-control family. */
const STYLE_ID = 'familiar-vue-forms-styles'

const CSS = /* css */ `
.fv-field-search {
  --fv-search-ink: var(--ink, #1e1c19);
  --fv-search-muted: var(--muted, #8c857a);
  --fv-search-line: var(--line, #e4dfd6);
  --fv-search-surface: var(--surface, #faf9f6);
  --fv-search-focus: var(--accent, #1e1c19);
  display: flex;
  align-items: center;
  gap: 10px;
  height: 46px;
  padding: 0 14px;
  border: 1px solid var(--fv-search-line);
  border-radius: 14px;
  background: var(--fv-search-surface);
  color: var(--fv-search-muted);
  transition: border-color 0.18s, background 0.18s, box-shadow 0.18s;
}
.fv-field-search[data-disabled] { opacity: 0.55; cursor: not-allowed; }
.fv-field-search-icon { flex: none; width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; }
.fv-field-search-input {
  flex: 1;
  min-width: 0;
  height: 100%;
  border: 0;
  background: transparent;
  color: var(--fv-search-ink);
  font: inherit;
  font-size: 13.5px;
  outline: none;
}
.fv-field-search-input::placeholder { color: var(--fv-search-muted); }
.fv-field-search-input::-webkit-search-cancel-button { display: none; }
.fv-field-search-loading { display: flex; flex: none; color: var(--fv-search-muted); }
.fv-field-search-loading svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 2; stroke-dasharray: 38 16; animation: fv-field-spin 0.9s linear infinite; }
@keyframes fv-field-spin { to { transform: rotate(360deg); } }

.fv-field-checks {
  display: grid;
  grid-template-columns: repeat(var(--fv-field-columns, 2), minmax(0, 1fr));
  gap: 8px 14px;
  font-size: 13px;
}
.fv-field-check { display: flex; align-items: center; gap: 8px; min-height: 32px; cursor: pointer; }
.fv-field-check[data-disabled] { opacity: 0.55; cursor: not-allowed; }
.fv-field-check input { flex: none; width: 15px; height: 15px; accent-color: var(--accent, #6379db); }

.fv-field-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.fv-field-actions[data-align='start'] { justify-content: flex-start; }
.fv-field-actions[data-align='center'] { justify-content: center; }
.fv-field-actions[data-align='end'] { justify-content: flex-end; }
.fv-field-actions[data-align='stretch'] > * { flex: 1 1 0; }

@media (prefers-reduced-motion: reduce) {
  .fv-field-search { transition: none; }
  .fv-field-search-loading svg { animation: none; }
}
`

let injected = false

/** Inject the form-control surface once. */
export function ensureFormControlsStyles(): void {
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
