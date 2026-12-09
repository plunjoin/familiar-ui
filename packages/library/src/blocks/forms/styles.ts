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

/* ══ Action button ══════════════════════════════════════════════════════
   The icon and the label share one centre line. A host that draws its own
   icon beside its own label cannot promise this: without an explicit
   flex row the icon sits on the text baseline and drops below the words.
   The button owns the row so the two can never disagree. */
.fv-action {
  --fv-action-ink: var(--fv-button-ink, var(--ink, #1e1c19));
  --fv-action-muted: var(--fv-button-muted, var(--muted, #7f7a70));
  --fv-action-line: var(--fv-button-line, var(--line, #e4dfd6));
  --fv-action-surface: var(--fv-button-surface, var(--surface, #ffffff));
  --fv-action-soft: var(--fv-button-soft, var(--soft, #f2efe9));
  --fv-action-accent: var(--fv-button-accent, var(--accent, #1e1c19));
  --fv-action-on-accent: var(--fv-button-on-accent, var(--on-accent, #ffffff));
  --fv-action-radius: var(--fv-button-radius, var(--radius-sm, 12px));
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  box-sizing: border-box;
  margin: 0;
  min-height: 38px;
  padding: 0 16px;
  border: 1px solid transparent;
  border-radius: var(--fv-action-radius);
  background: transparent;
  color: var(--fv-action-ink);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.2;
  text-align: center;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease;
}
.fv-action-icon {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
}
.fv-action-icon > svg { width: 15px; height: 15px; }
.fv-action-label {
  display: inline-flex;
  align-items: center;
  min-width: 0;
}
.fv-action:focus-visible {
  outline: 2px solid var(--fv-action-ink);
  outline-offset: 2px;
}
.fv-action:disabled,
.fv-action[aria-disabled='true'] {
  opacity: 0.45;
  cursor: not-allowed;
}

.fv-action--primary {
  background: var(--fv-action-accent);
  color: var(--fv-action-on-accent);
}
.fv-action--primary:hover:not(:disabled):not([aria-disabled='true']) {
  filter: brightness(0.92);
}

.fv-action--outline {
  background: var(--fv-action-surface);
  color: var(--fv-action-ink);
  border-color: var(--fv-action-line);
}
.fv-action--outline:hover:not(:disabled):not([aria-disabled='true']) {
  border-color: var(--fv-action-ink);
}

.fv-action--ghost {
  background: transparent;
  color: var(--fv-action-ink);
  border-color: transparent;
}
.fv-action--ghost:hover:not(:disabled):not([aria-disabled='true']) {
  background: var(--fv-action-soft);
}

.fv-action--text {
  background: transparent;
  color: var(--fv-action-muted);
  border-color: transparent;
  padding: 0 10px;
}
.fv-action--text:hover:not(:disabled):not([aria-disabled='true']) {
  color: var(--fv-action-ink);
  background: var(--fv-action-soft);
}

.fv-action--danger {
  background: transparent;
  color: var(--color-danger, #d93657);
  border-color: transparent;
}
.fv-action--danger:hover:not(:disabled):not([aria-disabled='true']) {
  background: color-mix(in srgb, var(--color-danger, #d93657) 12%, transparent);
}

.fv-action--small {
  min-height: 32px;
  padding: 0 12px;
  font-size: 12.5px;
}
.fv-action--small .fv-action-icon > svg { width: 14px; height: 14px; }

.fv-action[data-active] {
  background: var(--fv-action-accent);
  color: var(--fv-action-on-accent);
  border-color: var(--fv-action-accent);
}

@media (prefers-reduced-motion: reduce) {
  .fv-action { transition: none; }
}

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
