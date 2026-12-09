/** Singleton CSS injection for the message-actions family. The package has no
 *  stylesheet subpath, so importing the component installs its sheet once. */
const STYLE_ID = 'familiar-vue-message-actions-styles'

const CSS = /* css */ `
/* ══ Message actions ════════════════════════════════════════════════════ */
.fv-rxn {
  --rxn-ink: #17181a;
  --rxn-slab: #ffffff;
  --rxn-accent: #2231dd;
  --rxn-mute: color-mix(in srgb, var(--rxn-ink) 52%, var(--rxn-slab));
  --rxn-font: var(--font-ui, var(--font-sans, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif));
  --rxn-r: 20px;
  --rxn-spring: cubic-bezier(0.24, 1.25, 0.38, 1);
  --rxn-quick: cubic-bezier(0.24, 1.2, 0.38, 1);
  position: relative;
  display: inline-flex;
  flex-direction: column;
  align-items: flex-start;
  width: max-content;
  max-width: 100%;
  padding: 8px 0 0;
  color: var(--rxn-ink);
  font-family: var(--rxn-font);
  font-size: 14px;
  line-height: 1.4;
  letter-spacing: -0.01em;
  -webkit-tap-highlight-color: transparent;
}
/* A right-hand message mirrors the whole group: chips, the add button and the
   hover actions all sit on the inner side, the way the left ones sit outside. */
.fv-rxn[data-align="end"] { align-items: flex-end; }
.fv-rxn[data-align="end"] .fv-rxn-msg { align-items: flex-end; }
.fv-rxn[data-align="end"] .fv-rxn-row { flex-direction: row-reverse; }
.fv-rxn[data-theme="dark"] {
  --rxn-ink: #f4f3f1;
  --rxn-slab: #262626;
  --rxn-accent: #8c9bff;
}
.fv-rxn *, .fv-rxn *::before, .fv-rxn *::after { box-sizing: border-box; }
.fv-rxn button { font: inherit; color: inherit; letter-spacing: inherit; }
.fv-rxn :focus-visible { outline: 2px solid var(--rxn-accent); outline-offset: 2px; }

/* ── the message, and the picker it becomes ───────────────────────────── */
.fv-rxn-msg {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
}

.fv-rxn-msg-row {
  position: relative;
  display: flex;
  align-items: center;
  width: max-content;
  max-width: 100%;
  overflow: visible;
}

/* ── quick actions, revealed beside the message on hover ──────────────── */
.fv-rxn-actions {
  position: absolute;
  left: 100%;
  top: 50%;
  display: flex;
  align-items: center;
  gap: 4px;
  /* The padding is the bridge from the message to the buttons: without it
     the pointer crosses a dead gap and the buttons vanish before it lands. */
  padding: 10px 0 10px 8px;
  opacity: 0;
  pointer-events: none;
  transform: translateY(-50%) translateX(-4px);
  transition: opacity 160ms ease, transform 180ms var(--rxn-quick);
}
.fv-rxn-actions[data-side="left"] {
  left: auto;
  right: 100%;
  flex-direction: row-reverse;
  padding: 10px 8px 10px 0;
  transform: translateY(-50%) translateX(4px);
}
.fv-rxn-msg:hover .fv-rxn-actions,
.fv-rxn-msg:focus-within .fv-rxn-actions,
.fv-rxn-actions[data-open="true"],
.fv-rxn-actions[data-visible="true"] {
  opacity: 1;
  pointer-events: auto;
  transform: translateY(-50%) translateX(0);
}
.fv-rxn-actions[data-side="left"][data-visible="true"],
.fv-rxn-actions[data-side="left"][data-open="true"] {
  transform: translateY(-50%) translateX(0);
}
.fv-rxn[data-picker="true"] .fv-rxn-actions { opacity: 0; pointer-events: none; }

.fv-rxn-action {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: var(--rxn-slab);
  color: var(--rxn-mute);
  cursor: pointer;
  box-shadow:
    0 1px 3px rgba(0, 0, 0, 0.14),
    inset 0 0 0 1px color-mix(in srgb, var(--rxn-ink) 8%, transparent);
  transition: color 160ms ease, scale 160ms var(--rxn-quick);
}
.fv-rxn-action:hover { color: var(--rxn-ink); scale: 1.06; }
.fv-rxn-action-text { font-size: 14px; line-height: 1; }

/* ── the customizable right-click menu ────────────────────────────────── */
/* The menu is opaque the moment it mounts and only slides in. Vue's enter
   transition removes its classes on a later animation frame; when frames are
   throttled (a background tab, an embedded preview) that frame never comes
   and an opacity-0 enter class would leave the menu invisible. So: animate
   transform only, and keep opacity at 1 from the start. */
.fv-rxn-menu {
  --rxn-ink: #17181a;
  --rxn-slab: #ffffff;
  --rxn-accent: #2231dd;
  --rxn-mute: color-mix(in srgb, var(--rxn-ink) 52%, var(--rxn-slab));
  --rxn-font: var(--font-ui, var(--font-sans, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif));
  --rxn-quick: cubic-bezier(0.24, 1.2, 0.38, 1);
  position: fixed;
  z-index: 9999;
  min-width: 184px;
  padding: 4px;
  border-radius: 12px;
  background: var(--rxn-slab);
  color: var(--rxn-ink);
  font-family: var(--rxn-font);
  font-size: 13px;
  line-height: 1.35;
  letter-spacing: -0.01em;
  box-sizing: border-box;
  box-shadow:
    0 14px 38px rgba(0, 0, 0, 0.18),
    inset 0 0 0 1px color-mix(in srgb, var(--rxn-ink) 10%, transparent);
  animation: fv-rxn-menu-in 150ms var(--rxn-quick);
}
.fv-rxn-menu[data-theme="dark"] {
  --rxn-ink: #f4f3f1;
  --rxn-slab: #262626;
  --rxn-accent: #8c9bff;
}
.fv-rxn-menu *, .fv-rxn-menu *::before, .fv-rxn-menu *::after { box-sizing: border-box; }
@keyframes fv-rxn-menu-in {
  from { transform: translateY(-3px) scale(0.98); }
  to { transform: none; }
}
.fv-rxn-menu button {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 7px 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.fv-rxn-menu button:hover,
.fv-rxn-menu button:focus-visible {
  background: color-mix(in srgb, var(--rxn-ink) 7%, transparent);
  outline: none;
}
.fv-rxn-menu button[data-danger] { color: #e5484d; }
.fv-rxn-menu button:disabled { opacity: 0.4; cursor: default; }
.fv-rxn-menu-icon { display: inline-grid; place-items: center; width: 16px; font-size: 13px; }
.fv-rxn-menu-label { flex: 1; }
.fv-rxn-menu-key { color: var(--rxn-mute); font-size: 11px; }
.fv-rxn-morph {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: max-content;
  max-width: 100%;
  background: var(--rxn-slab);
  border-radius: var(--rxn-r);
  box-shadow:
    0 1px 2px rgba(0, 0, 0, 0.06),
    inset 0 0 0 1px color-mix(in srgb, var(--rxn-ink) 7%, transparent);
  transition-property: width, border-radius;
  transition-duration: 220ms;
  transition-timing-function: var(--rxn-quick);
}

.fv-rxn-text {
  display: block;
  width: max-content;
  max-width: 100%;
  padding: 0 20px;
  font-size: 16px;
  line-height: 22px;
  white-space: nowrap;
  overflow-wrap: anywhere;
  transform-origin: 50% 50%;
  transition:
    opacity 220ms ease 80ms,
    filter 220ms ease 80ms,
    transform 220ms ease 80ms;
}
.fv-rxn-text.is-hidden {
  opacity: 0;
  filter: blur(4px);
  transform: scale(0.96);
  pointer-events: none;
  transition-duration: 90ms;
  transition-delay: 0ms;
}
/* A picture is the message when there are no words, so it keeps the pill's
   hover actions and the reaction chips under it. */
.fv-rxn-text.is-pictures { padding: 8px; white-space: normal; }
.fv-rxn-text.is-deck { padding: 0; }
.fv-rxn-morph:has(.is-deck) { background: transparent; box-shadow: none; }
.fv-rxn-pictures { display: flex; flex-wrap: wrap; gap: 6px; }
.fv-rxn-pictures img {
  width: 148px;
  max-width: 100%;
  height: 148px;
  object-fit: cover;
  border-radius: 10px;
  background: color-mix(in srgb, var(--rxn-ink) 6%, var(--rxn-slab));
}

/* ── the emoji row, laid inside the message's pill ───────────────────── */
.fv-rxn-pill {
  position: absolute;
  z-index: 5;
  left: 0;
  top: 0;
  display: flex;
  align-items: center;
  width: 100%;
  padding: 8px;
}

.fv-rxn-emo {
  display: grid;
  place-items: center;
  width: 34px;
  height: 30px;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  animation: fv-rxn-rise 220ms var(--rxn-quick);
  animation-delay: calc(var(--i, 0) * 18ms);
}
.fv-rxn-emo span {
  display: block;
  font-size: 20px;
  line-height: 1;
  transform: scale(var(--s, 1));
  transform-origin: 50% 90%;
  letter-spacing: -0.02em;
  transition: transform 220ms var(--rxn-quick);
}
@keyframes fv-rxn-rise {
  from { transform: translateY(6px) scale(0.65); }
  to { transform: translateY(0) scale(1); }
}

.fv-rxn-tip {
  position: absolute;
  bottom: calc(100% + 10px);
  translate: -50% 0;
  padding: 4px 8px;
  border-radius: 6px;
  background: var(--rxn-ink);
  color: var(--rxn-slab);
  font-size: 11px;
  font-weight: 400;
  line-height: 1.4;
  letter-spacing: 0;
  white-space: nowrap;
  pointer-events: none;
}

/* ── chips and the add button ─────────────────────────────────────────── */
.fv-rxn-row {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  min-height: 36px;
  margin-top: 8px;
}

.fv-rxn-chip {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  padding: 0 16px 0 12px;
  border: 0;
  border-radius: 999px;
  background: var(--rxn-slab);
  color: inherit;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  letter-spacing: -0.01em;
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--rxn-ink) 7%, transparent);
  transition: background-color 160ms ease, box-shadow 160ms ease, scale 160ms var(--rxn-quick);
}
.fv-rxn-chip:active { scale: 0.92; }
.fv-rxn-chip[data-mine] {
  background: var(--rxn-slab);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--rxn-accent) 35%, transparent);
  color: var(--rxn-accent);
}

.fv-rxn-chip-move { transition: transform 420ms var(--rxn-spring); }
.fv-rxn-chip-enter-active { transition: opacity 160ms ease, transform 420ms var(--rxn-spring); }
.fv-rxn-chip-leave-active { transition: opacity 160ms ease, transform 160ms ease; }
.fv-rxn-chip-enter-from, .fv-rxn-chip-leave-to { opacity: 0; transform: scale(0.5); }

.fv-rxn-chip-e {
  font-size: 20px;
  line-height: 1;
  letter-spacing: -0.02em;
  transition: opacity 160ms ease;
}
.fv-rxn-chip-e[data-landing] { opacity: 0; }

.fv-rxn-count { display: inline-flex; font-variant-numeric: tabular-nums; }
.fv-rxn-col { display: inline-block; height: 1.4em; overflow: hidden; line-height: 1.4em; }
.fv-rxn-strip {
  display: flex;
  flex-direction: column;
  transition: transform 220ms cubic-bezier(0.24, 1.34, 0.38, 1);
}
.fv-rxn-strip > span { height: 1.4em; }

.fv-rxn-add-wrap { display: flex; }
.fv-rxn-add {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: var(--rxn-slab);
  color: var(--rxn-mute);
  cursor: pointer;
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--rxn-ink) 7%, transparent);
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  transition: color 160ms ease, scale 160ms var(--rxn-quick);
}
.fv-rxn-add:hover, .fv-rxn-add[aria-expanded="true"] { color: var(--rxn-ink); scale: 1.06; }

/* ── each emoji's own arrival ─────────────────────────────────────────── */
.fv-rxn-p {
  position: relative;
  display: inline-block;
  font-style: normal;
  line-height: 1;
}
.fv-rxn-p[data-play][data-k="launch"] { animation: fv-rxn-launch 640ms cubic-bezier(0.3, 1.2, 0.4, 1); }
.fv-rxn-p[data-play][data-k="launch"]::after {
  content: "";
  position: absolute;
  left: 20%;
  top: 70%;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--rxn-ink) 20%, transparent);
  animation: fv-rxn-puff 520ms ease-out forwards;
}
.fv-rxn-p[data-play][data-k="flicker"] { animation: fv-rxn-flicker 620ms ease-out; }
.fv-rxn-p[data-play][data-k="confetti"] { animation: fv-rxn-pop 420ms cubic-bezier(0.3, 1.6, 0.4, 1); }
.fv-rxn-bits { position: absolute; left: 50%; top: 50%; pointer-events: none; }
.fv-rxn-bits b {
  position: absolute;
  width: 3px;
  height: 3px;
  margin: -1.5px;
  border-radius: 1px;
  background: var(--c);
  animation: fv-rxn-bit 560ms cubic-bezier(0.2, 0.8, 0.3, 1) forwards;
}
.fv-rxn-p[data-play][data-k="glance"] { animation: fv-rxn-glance 700ms ease-in-out; }
.fv-rxn-p[data-play][data-k="tick"] { animation: fv-rxn-tick 460ms cubic-bezier(0.3, 1.6, 0.4, 1); }
.fv-rxn-p[data-play][data-k="beat"] { animation: fv-rxn-beat 620ms ease-in-out; }
.fv-rxn-p[data-play][data-k="nod"] { animation: fv-rxn-nod 520ms cubic-bezier(0.3, 1.4, 0.4, 1); transform-origin: 50% 90%; }
.fv-rxn-p[data-play][data-k="laugh"] { animation: fv-rxn-laugh 560ms ease-in-out; }
.fv-rxn-p[data-play][data-k="wow"] { animation: fv-rxn-wow 520ms cubic-bezier(0.3, 1.5, 0.4, 1); transform-origin: 50% 100%; }
.fv-rxn-p[data-play][data-k="droop"] { animation: fv-rxn-droop 700ms ease-in-out; transform-origin: 50% 100%; }
.fv-rxn-p[data-play][data-k="bow"] { animation: fv-rxn-bow 620ms ease-in-out; transform-origin: 50% 100%; }

/* ── the reaction on its way: an arc from the pill to its chip ────────── */
.fv-rxn-fly {
  position: absolute;
  z-index: 6;
  left: 0;
  top: 0;
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  margin: -12px 0 0 -12px;
  font-size: 16px;
  line-height: 1;
  letter-spacing: -0.01em;
  pointer-events: none;
}

@keyframes fv-rxn-launch {
  0% { transform: translate(0, 0) rotate(0); }
  30% { transform: translate(2px, -7px) rotate(-12deg); }
  60% { transform: translate(-1px, 1px) rotate(4deg); }
  100% { transform: translate(0, 0) rotate(0); }
}
@keyframes fv-rxn-puff {
  0% { opacity: 0; transform: scale(0.4); }
  25% { opacity: 1; }
  100% { opacity: 0; transform: translate(-5px, 6px) scale(1.6); }
}
@keyframes fv-rxn-flicker {
  0% { transform: scale(1); filter: brightness(1); }
  15% { transform: scale(1.18, 1.1); filter: brightness(1.35); }
  30% { transform: scale(0.94, 1.08); filter: brightness(1); }
  48% { transform: scale(1.1, 0.96); filter: brightness(1.25); }
  66% { transform: scale(0.98, 1.04); }
  100% { transform: scale(1); filter: brightness(1); }
}
@keyframes fv-rxn-pop {
  0% { transform: scale(0.7) rotate(-12deg); }
  50% { transform: scale(1.18) rotate(6deg); }
  100% { transform: none; }
}
@keyframes fv-rxn-bit {
  0% { transform: rotate(var(--a)) translateY(0) scale(1); opacity: 1; }
  100% { transform: rotate(var(--a)) translateY(-16px) scale(0.6); opacity: 0; }
}
@keyframes fv-rxn-glance {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-2.5px); }
  60% { transform: translateX(2.5px); }
}
@keyframes fv-rxn-tick {
  0% { transform: scale(0.6) rotate(-14deg); }
  55% { transform: scale(1.2) rotate(4deg); }
  100% { transform: none; }
}
@keyframes fv-rxn-beat {
  0%, 100% { transform: scale(1); }
  15% { transform: scale(1.26); }
  30% { transform: scale(1); }
  45% { transform: scale(1.18); }
  60% { transform: scale(1); }
}
@keyframes fv-rxn-nod {
  0% { transform: rotate(0); }
  35% { transform: rotate(-16deg) translateY(-2px); }
  100% { transform: rotate(0); }
}
@keyframes fv-rxn-laugh {
  0%, 100% { transform: rotate(0); }
  20% { transform: rotate(-10deg); }
  40% { transform: rotate(9deg); }
  60% { transform: rotate(-7deg); }
  80% { transform: rotate(4deg); }
}
@keyframes fv-rxn-wow {
  0% { transform: scale(1); }
  35% { transform: scale(0.92, 1.22); }
  100% { transform: scale(1); }
}
@keyframes fv-rxn-droop {
  0%, 100% { transform: none; }
  40% { transform: translateY(2px) rotate(-8deg) scale(0.96); }
}
@keyframes fv-rxn-bow {
  0%, 100% { transform: none; }
  40% { transform: translateY(2px) scale(1, 0.9); }
  60% { transform: translateY(1px) scale(1, 0.95); }
}

/* ══ stillness ══════════════════════════════════════════════════════════ */
.fv-rxn[data-still="true"] .fv-rxn-p[data-play],
.fv-rxn[data-still="true"] .fv-rxn-p[data-play]::after,
.fv-rxn[data-still="true"] .fv-rxn-bits b { animation: none; }

@media (max-width: 640px) {
  .fv-rxn-actions {
    left: auto;
    right: 0;
    top: auto;
    bottom: 100%;
    flex-direction: row;
    padding: 0 0 8px;
    transform: translateY(4px);
  }
  .fv-rxn-actions[data-side="left"] {
    left: 0;
    right: auto;
    flex-direction: row-reverse;
  }
  .fv-rxn-msg-row { padding-top: 36px; }
  .fv-rxn-msg:hover .fv-rxn-actions,
  .fv-rxn-msg:focus-within .fv-rxn-actions,
  .fv-rxn-actions[data-open="true"],
  .fv-rxn-actions[data-visible="true"],
  .fv-rxn-actions[data-side="left"][data-open="true"],
  .fv-rxn-actions[data-side="left"][data-visible="true"] {
    transform: translateY(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .fv-rxn *, .fv-rxn *::before, .fv-rxn *::after,
  .fv-rxn-menu, .fv-rxn-menu *, .fv-rxn-menu *::before, .fv-rxn-menu *::after {
    transition-duration: 1ms !important;
    animation-duration: 1ms !important;
    animation-delay: 0ms !important;
  }
}
`

let injected = false

export function ensureMessageActionsStyles(): void {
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

