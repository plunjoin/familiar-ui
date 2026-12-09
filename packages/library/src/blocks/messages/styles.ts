/** Singleton CSS injection for the messages family. The package has no
 *  stylesheet subpath, so importing a component installs the sheet once. */
const STYLE_ID = 'familiar-vue-messages-styles'

const CSS = /* css */ `
/* ══ Messages ════════════════════════════════════════════════════════════
   A thread of bubbles, the composer under it, the inbox beside it and the
   settings that govern both. Every surface is only a shape; color comes
   from the palette tokens so a host can restyle without touching markup. */
.fv-msg {
  --msg-ink: #17181a;
  --msg-slab: #ffffff;
  --msg-accent: #17181a;
  --msg-accent-ink: #ffffff;
  --msg-line: color-mix(in srgb, var(--msg-ink) 12%, transparent);
  --msg-soft: color-mix(in srgb, var(--msg-ink) 5%, var(--msg-slab));
  --msg-mute: color-mix(in srgb, var(--msg-ink) 52%, var(--msg-slab));
  --msg-font: var(--font-ui, var(--font-sans, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif));
  color: var(--msg-ink);
  font-family: var(--msg-font);
  font-size: 14px;
  line-height: 1.5;
  letter-spacing: -0.01em;
  -webkit-tap-highlight-color: transparent;
}
.fv-msg[data-theme="dark"] {
  --msg-ink: #f4f3f1;
  --msg-slab: #262626;
  --msg-accent: #f4f3f1;
  --msg-accent-ink: #17181a;
}
.fv-msg *, .fv-msg *::before, .fv-msg *::after { box-sizing: border-box; }
.fv-msg button, .fv-msg textarea { font: inherit; color: inherit; letter-spacing: inherit; }
.fv-msg :focus-visible { outline: 2px solid var(--msg-accent); outline-offset: 2px; }

/* ── the thread ───────────────────────────────────────────────────── */
.fv-msg-thread { display: flex; flex-direction: column; min-width: 0; min-height: 0; flex: 1; }
.fv-msg-head { display: flex; align-items: center; gap: 10px; padding-bottom: 12px; border-bottom: 1px solid var(--msg-line); }
.fv-msg-head a { display: inline-flex; align-items: center; gap: 10px; color: inherit; text-decoration: none; }
.fv-msg-head a:hover .fv-msg-name { text-decoration: underline; text-underline-offset: 3px; }
.fv-msg-avatar {
  display: grid; place-items: center; flex-shrink: 0; overflow: hidden;
  border-radius: 50%; background: var(--msg-soft); color: var(--msg-ink);
  font-weight: 650;
}
.fv-msg-avatar img { width: 100%; height: 100%; object-fit: cover; }
.fv-msg-name { font-size: 14px; font-weight: 650; }
.fv-msg-log {
  display: flex; flex-direction: column; gap: 14px; flex: 1;
  margin: 0; padding: 16px 2px 4px; list-style: none; overflow-y: auto;
}
.fv-msg-row { display: flex; align-items: flex-end; gap: 8px; max-width: 100%; }
.fv-msg-row.is-mine { flex-direction: row-reverse; }
.fv-msg-bubble { display: flex; flex-direction: column; align-items: flex-start; max-width: min(78%, 460px); min-width: 0; }
.fv-msg-row.is-mine .fv-msg-bubble { align-items: flex-end; }
.fv-msg-pictures { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 6px; }
.fv-msg-row.is-mine .fv-msg-pictures { justify-content: flex-end; }
.fv-msg-pictures img { width: 148px; max-width: 100%; height: 148px; object-fit: cover; border-radius: 14px; background: var(--msg-soft); }
.fv-msg-time { margin-top: 3px; color: var(--msg-mute); font-size: 11px; }
.fv-msg-empty, .fv-msg-error { margin: 0; color: var(--msg-mute); font-size: 13px; }
.fv-msg-error { margin-bottom: 8px; color: #9a3412; }

/* The message-actions pill is the bubble. The reader's own bubble inverts. */
.fv-msg-row.is-mine .fv-rxn { --rxn-ink: var(--msg-accent-ink); --rxn-slab: var(--msg-accent); --rxn-accent: var(--msg-accent-ink); }
.fv-msg-row:not(.is-mine) .fv-rxn { --rxn-slab: var(--msg-soft); }

/* ── the composer ────────────────────────────────────────────────── */
.fv-msg-compose { position: relative; display: flex; flex-direction: column; gap: 8px; margin-top: 12px; flex-shrink: 0; }
.fv-msg-reply {
  display: flex; align-items: center; gap: 10px; padding: 7px 8px 7px 12px;
  border-left: 2px solid var(--msg-accent); border-radius: 8px; background: var(--msg-soft);
}
.fv-msg-reply span {
  flex: 1; min-width: 0; overflow: hidden; color: var(--msg-mute); font-size: 12.5px;
  text-overflow: ellipsis; white-space: nowrap;
}
.fv-msg-reply button {
  display: grid; place-items: center; flex-shrink: 0; width: 22px; height: 22px; padding: 0;
  border: 0; border-radius: 50%; background: transparent; color: var(--msg-mute); cursor: pointer; opacity: 1;
}
.fv-msg-reply button:hover { background: var(--msg-slab); color: var(--msg-ink); }
.fv-msg-quote {
  display: block; max-width: 100%; margin-bottom: 4px; padding: 4px 10px;
  border: 0; border-left: 2px solid var(--msg-line); border-radius: 0; background: transparent;
  color: var(--msg-mute); font-size: 12px; line-height: 1.45; text-align: left; opacity: 1;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
button.fv-msg-quote { cursor: pointer; }
button.fv-msg-quote:hover { color: var(--msg-ink); }
.fv-msg-row.is-mine .fv-msg-quote { align-self: flex-end; border-left: 0; border-right: 2px solid var(--msg-line); }
.fv-msg-row.is-located .fv-rxn { box-shadow: 0 0 0 2px var(--msg-accent); }
.fv-msg-reply.is-linked { cursor: pointer; }
.fv-msg-reply.is-linked:hover span { color: var(--msg-ink); }
/* The card deck's own sheet is not loaded by every host, so the swipe pile
   is restated here and scaled to fit a bubble. 400×350 at 0.525 is 210×184. */
.fv-msg-deck { position: relative; width: 210px; height: 184px; flex: none; }
.fv-msg-bubble > .fv-msg-deck { margin-bottom: 6px; }
.fv-msg-deck .cd { position: absolute; left: 0; top: 0; user-select: none; -webkit-user-select: none; }
.fv-msg-deck .cd-face {
  display: block; width: 100%; height: 100%; object-fit: cover; pointer-events: none; border-radius: inherit;
}
.fv-msg-deck .cd-swipe { width: 400px; height: 350px; transform: scale(0.525); transform-origin: top left; }
.fv-msg-deck .cd-swipe-deck { position: absolute; top: 24px; transition: left 420ms cubic-bezier(0.22, 1, 0.36, 1); }
.fv-msg-deck .cd-swipe-card {
  position: absolute; inset: 0; overflow: hidden; border-radius: var(--cd-r, 16px);
  background: #1b1b1d; box-shadow: 0 10px 22px -14px rgba(23, 24, 26, 0.7);
  transform-origin: 30% 100%; transition: transform 420ms cubic-bezier(0.22, 1, 0.36, 1);
}
.fv-msg-deck .cd-swipe-card[data-out] { transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1); }
.fv-msg-deck .cd-swipe-card[data-top] { cursor: grab; touch-action: none; }
.fv-msg-deck .cd-swipe-card[data-top]:active { cursor: grabbing; }
.fv-msg-deck .cd-swipe-card::after { content: none; }
.fv-msg-compose-box {
  display: flex; flex-direction: column; gap: 8px; padding: 8px;
  border: 1px solid var(--msg-line); border-radius: 16px; background: var(--msg-soft);
}
.fv-msg-compose-box:focus-within { background: var(--msg-slab); border-color: var(--msg-ink); }
.fv-msg-shots { display: flex; flex-wrap: wrap; gap: 8px; }
.fv-msg-shot { position: relative; width: 64px; height: 64px; }
.fv-msg-shot img { width: 100%; height: 100%; object-fit: cover; border-radius: 10px; }
.fv-msg-shot button {
  position: absolute; top: -6px; right: -6px; display: grid; place-items: center;
  width: 18px; height: 18px; padding: 0; border: 0; border-radius: 50%;
  background: var(--msg-ink); color: var(--msg-slab); cursor: pointer;
}
.fv-msg-compose textarea {
  width: 100%; min-height: 44px; max-height: 160px; padding: 6px 6px 0; border: 0;
  background: transparent; resize: none; line-height: 1.5;
}
.fv-msg-compose textarea:focus { outline: none; }
.fv-msg-tools { display: flex; align-items: center; gap: 4px; }
.fv-msg-tool {
  display: grid; place-items: center; width: 32px; height: 32px; padding: 0;
  border: 0; border-radius: 10px; background: transparent; color: var(--msg-mute); cursor: pointer;
}
.fv-msg-tool:hover, .fv-msg-tool[aria-expanded="true"] { background: var(--msg-slab); color: var(--msg-ink); }
.fv-msg-tool[disabled] { opacity: 0.4; cursor: default; }
.fv-msg-send {
  margin-left: auto; height: 32px; padding: 0 14px; border: 1px solid var(--msg-line); border-radius: 999px;
  background: var(--msg-slab); color: var(--msg-ink); font-size: 13px; font-weight: 600;
  line-height: 1; cursor: pointer; opacity: 1;
}
.fv-msg-send:not([disabled]) { border-color: var(--msg-accent); background: var(--msg-accent); color: var(--msg-accent-ink); }
.fv-msg-send[disabled] { background: var(--msg-slab); color: var(--msg-mute); opacity: 1; cursor: default; }
.fv-msg-count {
  margin-left: auto; color: var(--msg-mute); font-size: 12px; font-variant-numeric: tabular-nums;
}
.fv-msg-compose-box:has(.fv-msg-count) .fv-msg-send { margin-left: 8px; }
.fv-msg-emoji {
  position: absolute; left: 8px; bottom: calc(100% - 4px); z-index: 3;
  display: grid; grid-template-columns: repeat(8, 32px); gap: 2px; padding: 8px;
  border: 1px solid var(--msg-line); border-radius: 14px; background: var(--msg-slab);
  box-shadow: 0 16px 40px -24px rgba(23, 24, 26, 0.5);
}
.fv-msg-emoji button {
  display: grid; place-items: center; width: 32px; height: 32px; padding: 0;
  border: 0; border-radius: 8px; background: transparent; font-size: 18px; cursor: pointer;
}
.fv-msg-emoji button:hover { background: var(--msg-soft); }
.fv-msg-file { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }

/* ── the inbox ──────────────────────────────────────────────────── */
.fv-msg-inbox { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.fv-msg-conv {
  display: flex; align-items: center; gap: 10px; width: 100%; padding: 8px 10px;
  border: 0; border-radius: 12px; background: transparent; color: inherit;
  text-align: left; cursor: pointer;
}
.fv-msg-conv:hover, .fv-msg-conv.is-active { background: var(--msg-soft); }
.fv-msg-conv-text { display: flex; flex-direction: column; min-width: 0; flex: 1; }
.fv-msg-conv-text strong { overflow: hidden; font-size: 13px; font-weight: 650; text-overflow: ellipsis; white-space: nowrap; }
.fv-msg-conv-text small { overflow: hidden; color: var(--msg-mute); font-size: 12px; text-overflow: ellipsis; white-space: nowrap; }
.fv-msg-unread {
  min-width: 18px; height: 18px; padding: 0 6px; border-radius: 999px;
  background: var(--msg-accent); color: var(--msg-accent-ink);
  font-size: 11px; font-style: normal; line-height: 18px; text-align: center;
}

/* ── the settings ──────────────────────────────────────────────── */
.fv-msg-settings { display: flex; flex-direction: column; gap: 18px; }
.fv-msg-settings h3 { margin: 0 0 8px; font-size: 13px; font-weight: 650; }
.fv-msg-choice, .fv-msg-channel {
  display: flex; align-items: flex-start; gap: 10px; padding: 7px 2px; cursor: pointer;
}
.fv-msg-choice input, .fv-msg-channel input { margin-top: 3px; accent-color: var(--msg-accent); }
.fv-msg-choice span, .fv-msg-channel span { display: flex; flex-direction: column; }
.fv-msg-choice small, .fv-msg-channel small { color: var(--msg-mute); font-size: 12px; }
.fv-msg-settings fieldset { margin: 0; padding: 0; border: 0; }
.fv-msg-settings fieldset[disabled] { opacity: 0.6; }
@media (prefers-reduced-motion: reduce) {
  .fv-msg-deck .cd-swipe-card, .fv-msg-deck .cd-swipe-deck { transition-duration: 1ms; }
}
`

let injected = false

export function ensureMessagesStyles(): void {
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
