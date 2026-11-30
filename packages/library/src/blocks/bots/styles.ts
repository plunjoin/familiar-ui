/** Singleton CSS injection for BotList. The bots family has no stylesheet
 *  subpath, so importing the component installs its sheet once. */
const STYLE_ID = 'familiar-vue-bot-list-styles'

const CSS = /* css */ `
/* ══ root ═══════════════════════════════════════════════════════════════ */
.fv-botlist {
  --bl-ink: #1c1c1c;
  --bl-muted: #606060;
  --bl-panel: #f5f5f5;
  --bl-hover: rgba(28, 28, 28, 0.055);
  --bl-active: rgba(28, 28, 28, 0.09);
  --bl-line: rgba(28, 28, 28, 0.07);
  --bl-accent: var(--fv-botlist-accent, #e8b86d);
  --bl-accent-ink: var(--fv-botlist-accent-ink, #241a08);
  --bl-font: var(--font-sans, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif);
  --bl-ease: cubic-bezier(0.22, 1, 0.36, 1);
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  color: var(--bl-ink);
  font-family: var(--bl-font);
  font-size: 15px;
  line-height: 1.35;
  -webkit-tap-highlight-color: transparent;
}
.fv-botlist[data-theme="dark"] {
  --bl-ink: #f4f3f1;
  --bl-muted: #9b9b9f;
  --bl-panel: #1f1f21;
  --bl-hover: rgba(255, 255, 255, 0.055);
  --bl-active: rgba(255, 255, 255, 0.095);
  --bl-line: rgba(255, 255, 255, 0.08);
}
.fv-botlist *, .fv-botlist *::before, .fv-botlist *::after { box-sizing: border-box; }

.fv-botlist[data-surface="card"] {
  padding: 10px;
  border-radius: 18px;
  background: var(--bl-panel);
  box-shadow: inset 0 0 0 1px var(--bl-line);
}

/* ══ rows ═══════════════════════════════════════════════════════════════ */
.fv-botlist-items {
  display: flex;
  flex-direction: column;
  gap: var(--fv-botlist-gap, 6px);
  margin: 0;
  padding: 0;
  list-style: none;
}

.fv-botlist-row {
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
  min-width: 0;
  margin: 0;
  padding: 8px 10px;
  border: 0;
  border-radius: 13px;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  text-decoration: none;
  cursor: pointer;
  transition: background-color 150ms var(--bl-ease), box-shadow 150ms var(--bl-ease);
}
.fv-botlist-row:hover { background: var(--bl-hover); text-decoration: none; }
.fv-botlist-row:active { background: var(--bl-active); }
.fv-botlist-row:focus-visible {
  outline: 2px solid var(--bl-accent);
  outline-offset: 1px;
}
.fv-botlist-row[disabled],
.fv-botlist-row[aria-disabled="true"] {
  opacity: 0.45;
  cursor: default;
  pointer-events: none;
}

.fv-botlist-item.is-selected .fv-botlist-row {
  background: color-mix(in srgb, var(--bl-accent) 15%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--bl-accent) 45%, transparent);
}
.fv-botlist-item.is-selected .fv-botlist-row:hover {
  background: color-mix(in srgb, var(--bl-accent) 22%, transparent);
}

.fv-botlist[data-divided="true"] .fv-botlist-items { gap: 0; }
.fv-botlist[data-divided="true"] .fv-botlist-item + .fv-botlist-item {
  border-top: 1px solid var(--bl-line);
}
.fv-botlist[data-divided="true"] .fv-botlist-row { border-radius: 10px; }

/* ── narrow rail: avatars only ───────────────────────────────────────── */
.fv-botlist[data-compact="true"][data-surface="card"] {
  padding: 6px;
  border-radius: 16px;
}
.fv-botlist[data-compact="true"] .fv-botlist-copy,
.fv-botlist[data-compact="true"] .fv-botlist-side { display: none; }
.fv-botlist[data-compact="true"] .fv-botlist-row {
  width: fit-content;
  margin-inline: auto;
  gap: 0;
  padding: 6px;
}
.fv-botlist[data-compact="true"] .fv-botlist-item { display: flex; justify-content: center; }

/* ══ contents ═══════════════════════════════════════════════════════════ */
.fv-botlist-avatar {
  position: relative;
  display: grid;
  place-items: center;
  flex: none;
  width: var(--fv-botlist-avatar, 48px);
  height: var(--fv-botlist-avatar, 48px);
}
.fv-botlist-avatar > * { flex: none; }

.fv-botlist-dot {
  position: absolute;
  top: 1px;
  right: 1px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--bl-accent);
  box-shadow: 0 0 0 2px var(--fv-botlist-dot-ring, var(--bl-panel));
  pointer-events: none;
}

.fv-botlist-copy {
  display: flex;
  min-width: 0;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 2px;
}

.fv-botlist-title {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 8px;
}

.fv-botlist-name {
  overflow: hidden;
  color: var(--bl-ink);
  font-size: 18px;
  font-weight: 600;
  line-height: 1.25;
  letter-spacing: -0.01em;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.fv-botlist-preview {
  overflow: hidden;
  color: var(--bl-muted);
  font-size: 15px;
  font-weight: 400;
  line-height: 1.35;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.fv-botlist-badge {
  display: inline-grid;
  min-width: 18px;
  height: 18px;
  flex: none;
  place-items: center;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--bl-accent);
  color: var(--bl-accent-ink);
  font: 600 11px/1 var(--bl-font);
  font-variant-numeric: tabular-nums;
}

.fv-botlist-side {
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  align-self: flex-start;
  padding-top: 3px;
}

.fv-botlist-meta {
  color: var(--bl-muted);
  font-size: 12px;
  line-height: 1.3;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.fv-botlist-empty {
  padding: 18px 12px;
  color: var(--bl-muted);
  font-size: 14px;
  text-align: center;
}

@media (max-width: 480px) {
  .fv-botlist-name { font-size: 16px; }
  .fv-botlist-preview { font-size: 14px; }
  .fv-botlist-row { gap: 12px; }
}

@media (prefers-reduced-motion: reduce) {
  .fv-botlist *, .fv-botlist *::before, .fv-botlist *::after {
    transition-duration: 1ms !important;
    animation-duration: 1ms !important;
  }
}
`

let injected = false

export function ensureBotListStyles(): void {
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
