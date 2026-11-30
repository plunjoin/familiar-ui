/** Singleton CSS injection for the inputs family. The package has no
 *  stylesheet subpath, so importing the component installs its sheet once. */
const STYLE_ID = 'familiar-vue-inputs-styles'

const CSS = /* css */ `
/* ══ root ═══════════════════════════════════════════════════════════════ */
.fv-inp {
  --fi-ink: #17181a;
  --fi-slab: #ffffff;
  --fi-ground: #f1f1f0;
  --fi-accent: #2231dd;
  --fi-mute: color-mix(in srgb, var(--fi-ink) 52%, var(--fi-slab));
  --fi-faint: color-mix(in srgb, var(--fi-ink) 32%, var(--fi-slab));
  --fi-wash: color-mix(in srgb, var(--fi-ink) 6%, transparent);
  --fi-line: color-mix(in srgb, var(--fi-ink) 12%, var(--fi-slab));
  --fi-soft: color-mix(in srgb, var(--fi-ink) 32%, var(--fi-slab));
  --fi-red: #e5484d;
  --fi-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --fi-pop: cubic-bezier(0.24, 1.34, 0.38, 1);
  --fi-font: var(--font-ui, var(--font-sans, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif));
  position: relative;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: var(--fi-ink);
  font-family: var(--fi-font);
  font-size: 14px;
  line-height: 1.4;
  letter-spacing: -0.01em;
  -webkit-tap-highlight-color: transparent;
}
.fv-inp[data-theme="dark"] {
  --fi-ink: #f4f3f1;
  --fi-slab: #262626;
  --fi-ground: #171717;
  --fi-accent: #b8e986;
}
.fv-inp *, .fv-inp *::before, .fv-inp *::after { box-sizing: border-box; }
.fv-inp input, .fv-inp textarea, .fv-inp button { font: inherit; letter-spacing: inherit; }
.fv-inp input, .fv-inp textarea { color: inherit; }
.fv-inp button { color: inherit; }
.fv-inp :focus-visible { outline: 2px solid var(--fi-accent); outline-offset: 2px; }

/* ══ label — the floating label ═════════════════════════════════════════ */
.fv-inp-lbi { position: relative; display: grid; place-items: center; padding-top: 12px; }
.fv-inp-lbi-box { position: relative; background: transparent; cursor: text; }
.fv-inp-lbi-ring { position: absolute; inset: 0; overflow: visible; pointer-events: none; }
.fv-inp-lbi-ring path {
  fill: none;
  stroke: var(--fi-soft);
  stroke-width: 1;
  stroke-linecap: butt;
  transition: stroke 220ms ease, stroke-width 220ms ease;
}
.fv-inp-lbi[data-focus="true"] .fv-inp-lbi-ring path { stroke: var(--fi-ink); stroke-width: 1.5; }
.fv-inp-lbi-gap {
  stroke-dasharray: 1 2;
  stroke-dashoffset: 0;
  transition: stroke 220ms ease, stroke-width 220ms ease, stroke-dashoffset 420ms var(--fi-ease);
}
.fv-inp-lbi[data-up="true"] .fv-inp-lbi-gap { stroke-dashoffset: -1; }
.fv-inp-lbi-label {
  position: absolute;
  left: var(--fi-lbi-x, 24px);
  top: 50%;
  font-size: 16px;
  line-height: 1;
  letter-spacing: -0.01em;
  white-space: pre;
  color: var(--fi-faint);
  transform-origin: left center;
  transform: translateY(-50%);
  transition: transform 420ms var(--fi-ease), color 220ms ease;
  cursor: text;
  -webkit-user-select: none;
  user-select: none;
}
.fv-inp-lbi[data-up="true"] .fv-inp-lbi-label {
  transform: translateY(-50%) translateY(-26px) scale(0.78);
  color: var(--fi-faint);
}
.fv-inp-lbi[data-focus="true"] .fv-inp-lbi-label { color: var(--fi-ink); }
.fv-inp-lbi-label span { display: inline-block; }
.fv-inp-lbi[data-focus="true"] .fv-inp-lbi-label span {
  animation: fv-inp-hop 460ms cubic-bezier(0.3, 0.7, 0.3, 1) both;
  animation-delay: calc(var(--i) * 24ms);
}
.fv-inp-lbi-field {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  padding: 0 0 0 var(--fi-lbi-x, 24px);
  border: 0;
  border-radius: inherit;
  background: transparent;
  font-size: 16px;
  letter-spacing: -0.01em;
  color: var(--fi-ink);
  outline: none;
}
.fv-inp-lbi-field[data-flip="1"] { animation: fv-inp-flip-a 260ms ease-out; }
.fv-inp-lbi-field[data-flip="0"] { animation: fv-inp-flip-b 260ms ease-out; }
.fv-inp-lbi-eye {
  position: absolute;
  right: 10px;
  top: 50%;
  width: 30px;
  height: 30px;
  margin-top: -15px;
  display: grid;
  place-items: center;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--fi-faint);
  cursor: pointer;
  transition: color 160ms ease, scale 160ms var(--fi-ease);
}
.fv-inp-lbi-eye:hover { color: var(--fi-ink); }
.fv-inp-lbi-eye:active { scale: 0.96; }
.fv-inp-lbi-eye svg {
  grid-area: 1 / 1;
  transition: opacity 220ms ease, scale 220ms var(--fi-ease), filter 220ms ease;
}
.fv-inp-lbi-eye svg:last-child { opacity: 0; scale: 0.7; filter: blur(2px); }
.fv-inp-lbi-eye[data-show="true"] svg:first-child { opacity: 0; scale: 0.7; filter: blur(2px); }
.fv-inp-lbi-eye[data-show="true"] svg:last-child { opacity: 1; scale: 1; filter: none; }
@keyframes fv-inp-hop {
  0% { transform: translateY(0); }
  38% { transform: translateY(-3px); }
  100% { transform: translateY(0); }
}
@keyframes fv-inp-flip-a { from { filter: blur(3px); opacity: 0.5; } }
@keyframes fv-inp-flip-b { from { filter: blur(3px); opacity: 0.5; } }

/* ══ password — field, meter and rules ══════════════════════════════════ */
.fv-inp-pws { display: grid; gap: 8px; width: 300px; }
.fv-inp-pws-field {
  position: relative;
  display: flex;
  align-items: center;
  height: 48px;
  border: 1px solid transparent;
  border-radius: var(--fi-pws-r, 20px);
  background: var(--fi-slab);
  transition: border-color 160ms ease, background-color 160ms ease;
}
.fv-inp-pws-field:focus-within {
  border-color: color-mix(in srgb, var(--fi-ink) 20%, var(--fi-slab));
}
.fv-inp-pws-input {
  flex: 1;
  min-width: 0;
  height: 100%;
  padding: 0 0 0 16px;
  border: 0;
  outline: none;
  background: none;
  font-size: 16px;
}
.fv-inp-pws-input::placeholder { color: var(--fi-faint); }
.fv-inp-pws-eye {
  display: grid;
  place-items: center;
  width: 40px;
  height: 100%;
  border: 0;
  background: none;
  color: var(--fi-faint);
  cursor: pointer;
  transition: color 160ms ease, scale 160ms ease;
}
.fv-inp-pws-eye:hover { color: var(--fi-ink); }
.fv-inp-pws-eye:active { scale: 0.96; }
.fv-inp-pws-panel {
  padding: 16px;
  border-radius: var(--fi-pws-out, 20px);
  background: var(--fi-slab);
}
.fv-inp-pws-meter { display: flex; align-items: center; gap: 12px; }
.fv-inp-pws-bar { flex: 1; display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; }
.fv-inp-pws-seg { height: 4px; border-radius: 2px; background: var(--fi-line); overflow: hidden; }
.fv-inp-pws-seg i {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--fi-ink);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 420ms var(--fi-ease);
  transition-delay: calc((3 - var(--i)) * 45ms);
}
.fv-inp-pws-seg i[data-on] { transform: scaleX(1); transition-delay: calc(var(--i) * 45ms); }
.fv-inp-pws-word {
  display: grid;
  width: 48px;
  height: 18px;
  overflow: hidden;
  font-size: 13px;
  font-weight: 500;
  line-height: 18px;
  text-align: right;
  letter-spacing: 0;
}
.fv-inp-pws-word > span {
  grid-area: 1 / 1;
  opacity: 0;
  translate: 0 8px;
  transition: opacity 220ms ease, translate 420ms var(--fi-ease);
}
.fv-inp-pws-word > span[data-on] { opacity: 1; translate: 0 0; }
.fv-inp-pws-word > span:not([data-on]) { translate: 0 -8px; }
.fv-inp-pws-rules {
  list-style: none;
  margin: 0;
  padding: 16px 0 0;
  display: grid;
  gap: 8px;
}
.fv-inp-pws-rules li {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  line-height: 18px;
  color: var(--fi-faint);
  transition: color 220ms ease;
  letter-spacing: 0;
}
.fv-inp-pws-rules li[data-met] { color: var(--fi-ink); }
.fv-inp-pws-tick { flex: none; overflow: visible; }
.fv-inp-pws-tick circle {
  fill: transparent;
  stroke: var(--fi-soft);
  stroke-width: 1.5;
  transition: fill 220ms ease, stroke 220ms ease;
}
.fv-inp-pws-tick path {
  fill: none;
  stroke: var(--fi-slab);
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  transition: stroke-dashoffset 220ms var(--fi-ease);
}
.fv-inp-pws-rules li[data-met] .fv-inp-pws-tick circle { fill: var(--fi-ink); stroke: var(--fi-ink); }
.fv-inp-pws-rules li[data-met] .fv-inp-pws-tick path { stroke-dashoffset: 0; transition-delay: 90ms; }

/* ══ code — six cells that are one field ════════════════════════════════ */
.fv-inp-otp { position: relative; display: grid; place-items: center; }
.fv-inp-otp-row { position: relative; }
.fv-inp-otp-goo { position: absolute; inset: 0; }
.fv-inp-defs { position: absolute; width: 0; height: 0; overflow: hidden; }
.fv-inp-otp-cell {
  position: absolute;
  left: 0;
  top: 0;
  height: 100%;
  background: var(--fi-slab);
}
.fv-inp-otp-slot {
  position: absolute;
  left: 0;
  top: 0;
  height: 100%;
  display: grid;
  place-items: center;
  pointer-events: none;
}
.fv-inp-otp-digit {
  font-size: 20px;
  font-weight: 500;
  line-height: 1;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  color: var(--fi-ink);
  animation: fv-inp-otp-in 300ms var(--fi-ease) both;
  transition: color 160ms ease;
}
.fv-inp-otp[data-phase="no"] .fv-inp-otp-digit { color: var(--fi-red); }
.fv-inp-otp-caret {
  position: absolute;
  left: 0;
  top: 50%;
  width: 2px;
  height: 18px;
  margin-top: -9px;
  border-radius: 2px;
  background: var(--fi-ink);
  opacity: 0;
  pointer-events: none;
  transition: opacity 160ms ease;
}
.fv-inp-otp-caret[data-on="true"] {
  opacity: 1;
  animation: fv-inp-otp-breathe 1.1s ease-in-out infinite alternate;
}
.fv-inp-otp-ok {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 400;
  color: var(--fi-ink);
  pointer-events: none;
  letter-spacing: -0.01em;
}
.fv-inp-otp-field {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  border: 0;
  padding: 0;
  font-size: 16px;
  caret-color: transparent;
  cursor: text;
  letter-spacing: -0.01em;
}
.fv-inp-otp[data-phase="ok"] .fv-inp-otp-field { cursor: pointer; }
@keyframes fv-inp-otp-in {
  from { transform: translateY(45%) scale(0.86); opacity: 0; filter: blur(3px); }
  to { transform: none; opacity: 1; filter: none; }
}
@keyframes fv-inp-otp-breathe { from { opacity: 1; } to { opacity: 0.25; } }

/* ══ tags ═══════════════════════════════════════════════════════════════ */
.fv-inp-tgi {
  position: relative;
  width: 300px;
  height: 188px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.fv-inp-tgi-field {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  min-height: 84px;
  padding: 8px;
  background: var(--fi-slab);
  box-shadow: 0 0 0 1px transparent;
  cursor: text;
  transition: box-shadow 160ms ease;
}
.fv-inp-tgi-field:focus-within { box-shadow: 0 0 0 1px var(--fi-line); }
.fv-inp-tgi-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 30px;
  padding: 0 4px 0 12px;
  border-radius: var(--fi-tgi-in, 15px);
  background: var(--fi-wash);
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
  letter-spacing: 0;
  animation: fv-inp-chip-in 320ms cubic-bezier(0.24, var(--fi-over, 1.4), 0.38, 1) both;
  transition: background-color 160ms ease, color 160ms ease;
}
.fv-inp-tgi-chip[data-armed] {
  background: color-mix(in srgb, var(--fi-red) 14%, var(--fi-slab));
  color: var(--fi-red);
}
.fv-inp-tgi-x {
  display: grid;
  place-items: center;
  width: 18px;
  height: 18px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: color-mix(in srgb, currentColor 55%, transparent);
  cursor: pointer;
  transition: background-color 160ms ease, color 160ms ease;
}
.fv-inp-tgi-x:hover { background: var(--fi-wash); color: currentColor; }
.fv-inp-tgi-input {
  flex: 1;
  min-width: 72px;
  flex-basis: 100%;
  height: 30px;
  padding: 0 4px;
  border: 0;
  outline: none;
  background: transparent;
  font-size: 13px;
  letter-spacing: 0;
}
.fv-inp-tgi-input::placeholder { color: var(--fi-faint); }
.fv-inp-tgi-menu {
  position: absolute;
  z-index: 3;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  margin: 0;
  padding: 4px;
  list-style: none;
  border-radius: var(--fi-tgi-r, 20px);
  background: var(--fi-slab);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.18);
  transform-origin: top center;
  animation: fv-inp-menu-in 160ms var(--fi-ease) both;
}
.fv-inp-tgi-menu li {
  display: flex;
  align-items: center;
  height: 30px;
  padding: 0 12px;
  border-radius: var(--fi-tgi-in, 15px);
  font-size: 13px;
  cursor: pointer;
  letter-spacing: 0;
}
.fv-inp-tgi-menu li[data-on] { background: var(--fi-wash); }
@keyframes fv-inp-chip-in {
  from { transform: scale(0.7) translateY(-8px); opacity: 0; }
  to { transform: scale(1) translateY(0); opacity: 1; }
}
@keyframes fv-inp-menu-in {
  from { opacity: 0; transform: translateY(-4px) scale(0.98); }
  to { opacity: 1; transform: none; }
}

/* ══ autocomplete ═══════════════════════════════════════════════════════ */
.fv-inp[data-variant="autocomplete"] { align-items: stretch; }
.fv-inp-aac {
  --fi-aac-ink: var(--fi-ink);
  --fi-aac-ground: var(--fi-slab);
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 300px;
  padding: 16px;
}
.fv-inp-aac-body { position: relative; height: 120px; overflow: hidden; cursor: text; }
.fv-inp-aac-field {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  resize: none;
  opacity: 0;
  pointer-events: none;
  font-size: 16px;
  letter-spacing: -0.01em;
}
.fv-inp-aac-text {
  margin: 0;
  font-size: 16px;
  line-height: 24px;
  letter-spacing: -0.01em;
  white-space: pre-wrap;
  overflow-wrap: break-word;
  -webkit-user-select: none;
  user-select: none;
}
.fv-inp-aac-caret {
  display: inline-block;
  width: 2px;
  height: 20px;
  margin: 0 -1px;
  border-radius: 1px;
  vertical-align: -4px;
  background: var(--fi-aac-ink);
  transition: transform 220ms var(--fi-ease);
}
.fv-inp-aac[data-focus] .fv-inp-aac-caret { animation: fv-inp-blink 1s steps(1) infinite; }
.fv-inp-aac-ghost {
  color: var(--fi-mute);
  cursor: pointer;
  transition: color 160ms ease;
  animation: fv-inp-arrive 220ms var(--fi-ease) both;
}
.fv-inp-aac-ghost[data-pick] { color: color-mix(in srgb, var(--fi-ink) 72%, var(--fi-slab)); }
.fv-inp-aac-in { animation: fv-inp-ink 220ms ease both; }
.fv-inp-aac-leave { display: inline; color: var(--fi-mute); animation: fv-inp-go 160ms ease both; }
.fv-inp-aac-hint kbd {
  display: inline-flex;
  align-items: center;
  height: 20px;
  padding: 0 8px;
  border-radius: 6px;
  background: var(--fi-wash);
  color: var(--fi-mute);
  font-family: inherit;
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  letter-spacing: 0;
}
.fv-inp-aac-ghost[data-last]::after {
  content: "Tab";
  margin-left: 8px;
  padding: 4px 8px;
  border-radius: 6px;
  background: var(--fi-wash);
  color: var(--fi-mute);
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0;
  vertical-align: 1px;
  transition: background-color 160ms ease;
}
.fv-inp-aac-ghost[data-last]:hover::after { background: color-mix(in srgb, var(--fi-ink) 12%, transparent); }
.fv-inp-aac-foot {
  display: flex;
  align-items: center;
  gap: 12px;
  height: 28px;
  font-size: 12px;
  letter-spacing: 0;
  color: var(--fi-mute);
}
.fv-inp-aac-hint { display: inline-flex; align-items: center; gap: 8px; }
.fv-inp-aac-again {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  margin-left: auto;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--fi-mute);
  cursor: pointer;
  transition: color 160ms ease, scale 160ms var(--fi-ease);
}
.fv-inp-aac-again:hover { color: var(--fi-ink); }
.fv-inp-aac-again:active { scale: 0.96; }
.fv-inp-aac-again:disabled { visibility: hidden; }
@keyframes fv-inp-blink { 50% { background: transparent; } }
@keyframes fv-inp-arrive { from { opacity: 0; filter: blur(4px); } to { opacity: 1; filter: blur(0); } }
@keyframes fv-inp-ink { from { color: var(--fi-mute); } }
@keyframes fv-inp-go { to { opacity: 0; filter: blur(4px); } }

/* ══ chat — the prompt bar that stretches ═══════════════════════════════ */
.fv-inp[data-variant="chat"] { justify-content: center; }
.fv-inp-aci { display: grid; place-items: center; width: 340px; height: 200px; }
.fv-inp-aci-box {
  position: relative;
  width: 240px;
  height: 48px;
  border-radius: var(--fi-aci-r, 24px);
  background: var(--fi-slab);
  overflow: hidden;
  cursor: text;
  transition: width 420ms var(--fi-aci-pop, var(--fi-pop)), height 420ms var(--fi-aci-pop, var(--fi-pop));
}
.fv-inp-aci-box[data-open] {
  width: 340px;
  height: 116px;
  overflow: visible;
  cursor: default;
}
.fv-inp-aci-field {
  position: absolute;
  left: 20px;
  right: 52px;
  top: 0;
  height: 48px;
  padding: 0;
  border: 0;
  background: none;
  outline: none;
  font-size: 14px;
  transition: top 420ms var(--fi-aci-pop, var(--fi-pop));
}
.fv-inp-aci-field::placeholder { color: var(--fi-mute); }
.fv-inp-aci-box[data-open] .fv-inp-aci-field { top: 4px; right: 16px; }
.fv-inp-aci-tools {
  position: absolute;
  left: 8px;
  bottom: 8px;
  display: flex;
  align-items: center;
  gap: 4px;
  pointer-events: none;
}
.fv-inp-aci-box[data-open] .fv-inp-aci-tools { pointer-events: auto; }
.fv-inp-aci-tools > * {
  opacity: 0;
  translate: 0 6px;
  transition: opacity 160ms ease, translate 160ms ease;
}
.fv-inp-aci-box[data-open] .fv-inp-aci-tools > * {
  opacity: 1;
  translate: 0 0;
  transition: opacity 220ms var(--fi-ease), translate 220ms var(--fi-ease);
  transition-delay: calc(var(--n, 0) * 40ms);
}
.fv-inp-aci-tool {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 32px;
  padding: 0 12px;
  border: 0;
  border-radius: 999px;
  background: none;
  color: var(--fi-mute);
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 160ms ease, color 160ms ease, scale 160ms var(--fi-ease);
}
.fv-inp-aci-tool:hover, .fv-inp-aci-tool[aria-expanded="true"] { background: var(--fi-wash); color: var(--fi-ink); }
.fv-inp-aci-tool:active { scale: 0.96; }
.fv-inp-aci-icon { width: 32px; padding: 0; justify-content: center; }
.fv-inp-aci-pick { position: relative; display: inline-flex; }
.fv-inp-aci-menu {
  position: absolute;
  left: 0;
  bottom: calc(100% + 8px);
  z-index: 3;
  display: flex;
  flex-direction: column;
  width: 160px;
  padding: 4px;
  border-radius: 14px;
  background: var(--fi-slab);
  box-shadow: 0 0 0 1px var(--fi-line), 0 12px 32px rgba(0, 0, 0, 0.18);
  transform-origin: 0 100%;
  opacity: 0;
  scale: 0.96;
  pointer-events: none;
  transition: opacity 160ms ease, scale 160ms var(--fi-ease);
}
.fv-inp-aci-menu[data-on] { opacity: 1; scale: 1; pointer-events: auto; }
.fv-inp-aci-opt {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 32px;
  padding: 0 8px;
  border: 0;
  border-radius: 10px;
  background: none;
  color: var(--fi-mute);
  font-size: 13px;
  font-weight: 400;
  letter-spacing: 0;
  text-align: left;
  cursor: pointer;
  transition: background-color 160ms ease, color 160ms ease;
}
.fv-inp-aci-opt:hover { background: var(--fi-wash); color: var(--fi-ink); }
.fv-inp-aci-opt[data-on] { color: var(--fi-ink); font-weight: 500; }
.fv-inp-aci-bars { display: inline-flex; align-items: flex-end; gap: 2px; height: 12px; }
.fv-inp-aci-bars i { width: 3px; border-radius: 1px; background: var(--fi-soft); transition: background-color 160ms ease; }
.fv-inp-aci-bars i:nth-child(1) { height: 5px; }
.fv-inp-aci-bars i:nth-child(2) { height: 8px; }
.fv-inp-aci-bars i:nth-child(3) { height: 12px; }
.fv-inp-aci-bars i[data-on] { background: currentColor; }
.fv-inp-aci-go {
  position: absolute;
  right: 8px;
  bottom: 8px;
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: var(--fi-wash);
  color: var(--fi-ink);
  cursor: pointer;
  transition: background-color 160ms ease, color 160ms ease, scale 160ms var(--fi-ease);
}
.fv-inp-aci-go:active { scale: 0.96; }
.fv-inp-aci-go > svg { grid-area: 1 / 1; transition: opacity 160ms ease, scale 220ms var(--fi-ease); }
.fv-inp-aci-up { opacity: 0; scale: 0.6; }
.fv-inp-aci-go[data-full] { background: var(--fi-ink); color: var(--fi-slab); }
.fv-inp-aci-go[data-full] .fv-inp-aci-mic { opacity: 0; scale: 0.6; }
.fv-inp-aci-go[data-full] .fv-inp-aci-up { opacity: 1; scale: 1; }

/* ══ command — bar and button, one liquid body ══════════════════════════ */
.fv-inp-cmd-goo { display: flex; align-items: center; gap: 8px; }
.fv-inp-cmd {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  width: 274px;
  height: 56px;
  padding: 0 8px 0 20px;
  border-radius: var(--fi-cmd-r, 28px);
  background: none;
  isolation: isolate;
  transition: width 420ms var(--fi-pop);
}
.fv-inp-cmd[data-has="true"] { width: 266px; }
.fv-inp-cmd input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: none;
  background: none;
  font-size: 16px;
  letter-spacing: -0.01em;
  color: var(--fi-ink);
}
.fv-inp-cmd input::placeholder { color: var(--fi-faint); }
.fv-inp-cmd-mic {
  flex: none;
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 999px;
  background: none;
  color: var(--fi-faint);
  cursor: pointer;
  opacity: 0;
  transition: opacity 160ms ease;
}
.fv-inp-cmd-mic[data-show="true"] { opacity: 1; }
.fv-inp-cmd-mic:hover { color: var(--fi-ink); }
.fv-inp-cmd-go {
  position: relative;
  flex: none;
  width: 38px;
  height: 38px;
  border: 0;
  border-radius: 999px;
  background: none;
  color: var(--fi-slab);
  cursor: pointer;
  display: grid;
  place-items: center;
  opacity: 0;
  transition: background 220ms ease, color 220ms ease, opacity 160ms ease,
    width 420ms var(--fi-pop), height 420ms var(--fi-pop), transform 420ms var(--fi-pop);
}
.fv-inp-cmd-go[data-on="true"] {
  opacity: 1;
  width: 46px;
  height: 46px;
  background: var(--fi-slab);
  color: var(--fi-ink);
}
.fv-inp-cmd-go[data-armed="true"] { background: var(--fi-ink); color: var(--fi-slab); }
.fv-inp-cmd-go:active { transform: scale(0.96); }

/* ══ error — the field that unfolds its reason ══════════════════════════ */
.fv-inp-fer-frame { display: flex; justify-content: center; align-items: center; width: 300px; min-height: 140px; }
.fv-inp-fer { width: 100%; }
.fv-inp-fer-stack { position: relative; }
.fv-inp-fer-field {
  position: relative;
  height: 52px;
  border-radius: var(--fi-fer-r, 20px);
  background: var(--fi-slab);
  box-shadow: inset 0 0 0 1px transparent;
  transition: box-shadow 220ms ease;
}
.fv-inp-fer-field:focus-within {
  box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--fi-ink) 30%, transparent);
}
.fv-inp-fer[data-error] .fv-inp-fer-field { box-shadow: inset 0 0 0 1.5px var(--fi-red); }
.fv-inp-fer-field[data-shake] { animation: fv-inp-fer-shake 380ms cubic-bezier(0.36, 0.07, 0.19, 0.97); }
.fv-inp-fer-input {
  width: 100%;
  height: 100%;
  padding: 0 56px 0 16px;
  border: 0;
  outline: none;
  background: none;
  font-size: 16px;
  letter-spacing: -0.01em;
}
.fv-inp-fer-input::placeholder { color: var(--fi-faint); }
.fv-inp-fer-drop {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 420ms var(--fi-ease);
}
.fv-inp-fer[data-error] .fv-inp-fer-drop { grid-template-rows: 1fr; }
.fv-inp-fer-clip { min-height: 0; overflow: hidden; }
.fv-inp-fer-msg {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px 0;
  color: var(--fi-red);
  font-size: 13px;
  font-weight: 400;
  line-height: 18px;
  opacity: 0;
  translate: 0 -4px;
  transition: opacity 220ms ease, translate 420ms var(--fi-ease);
  letter-spacing: 0;
}
.fv-inp-fer-msg svg { flex: none; }
.fv-inp-fer[data-error] .fv-inp-fer-msg { opacity: 1; translate: 0 0; transition-delay: 60ms; }
.fv-inp-fer-go {
  position: absolute;
  top: 6px;
  right: 6px;
  bottom: 6px;
  display: grid;
  aspect-ratio: 1;
  padding: 0;
  border: 0;
  border-radius: max(0px, calc(var(--fi-fer-r, 20px) - 6px));
  background: var(--fi-ink);
  color: var(--fi-slab);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  overflow: hidden;
  transition: scale 160ms ease;
  letter-spacing: -0.01em;
}
.fv-inp-fer-go:active { scale: 0.96; }
.fv-inp-fer-word {
  grid-area: 1 / 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  opacity: 0;
  translate: 0 10px;
  transition: opacity 220ms ease, translate 420ms var(--fi-ease);
}
.fv-inp-fer-word[data-on] { opacity: 1; translate: 0 0; }
.fv-inp-fer-word:not([data-on]) { translate: 0 -10px; }
@keyframes fv-inp-fer-shake {
  20% { translate: -6px 0; }
  40% { translate: 5px 0; }
  60% { translate: -3px 0; }
  80% { translate: 1.5px 0; }
}

/* ══ invite — the share card ════════════════════════════════════════════ */
.fv-inp-inv {
  width: 440px;
  padding: 24px 20px;
  border-radius: 20px;
  background: var(--fi-slab);
  color: var(--fi-ink);
}
.fv-inp-inv-title { margin: 0; font-size: 16px; line-height: 22px; font-weight: 500; letter-spacing: -0.01em; }
.fv-inp-inv-row { display: flex; align-items: center; gap: 12px; margin-top: 20px; min-height: 28px; }
.fv-inp-inv-faces { display: flex; align-items: center; }
.fv-inp-inv-face {
  position: relative;
  display: grid;
  place-items: center;
  flex: none;
  width: 28px;
  height: 28px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--fi-ink) 8%, var(--fi-slab));
  box-shadow: 0 0 0 2px var(--fi-slab);
  color: var(--fi-mute);
}
.fv-inp-inv-faces > .fv-inp-inv-face + .fv-inp-inv-face { margin-left: -6px; }
.fv-inp-inv-orb {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  border-radius: inherit;
  overflow: hidden;
}
.fv-inp-inv-letter {
  position: relative;
  font-size: 12px;
  line-height: 1;
  font-weight: 500;
  letter-spacing: 0;
  color: #fff;
}
.fv-inp-inv-face-chip .fv-inp-inv-letter { font-size: 11px; }
.fv-inp-inv-count { font-size: 13px; letter-spacing: 0; color: var(--fi-mute); white-space: nowrap; }
.fv-inp-inv-num {
  display: inline-block;
  font-variant-numeric: tabular-nums;
  animation: fv-inp-roll 320ms var(--fi-ease) both;
}
.fv-inp-inv-bar { display: flex; align-items: flex-start; gap: 8px; margin-top: 24px; }
.fv-inp-inv-field {
  position: relative;
  flex: 1;
  min-width: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  min-height: 40px;
  padding: 4px 8px 4px 6px;
  border-radius: 10px;
  box-shadow: inset 0 0 0 1px var(--fi-line);
  cursor: text;
  transition: box-shadow 160ms ease, border-radius 200ms ease;
}
.fv-inp-inv-field[data-one] { border-radius: 20px; }
.fv-inp-inv-field:focus-within { box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--fi-ink) 32%, var(--fi-slab)); }
.fv-inp-inv-input {
  flex: 1;
  min-width: 12px;
  height: 28px;
  padding: 0 4px;
  border: 0;
  outline: 0;
  background: none;
  font-size: 13px;
  letter-spacing: 0;
}
.fv-inp-inv-input::placeholder { color: var(--fi-mute); }
.fv-inp-inv-chip {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  max-width: 100%;
  height: 28px;
  padding: 2px 8px 2px 2px;
  border-radius: 999px;
  background: var(--fi-wash);
  overflow: hidden;
}
.fv-inp-inv-face-chip { width: 24px; height: 24px; box-shadow: none; }
.fv-inp-inv-email {
  font-size: 13px;
  letter-spacing: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.fv-inp-inv-x {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  display: grid;
  place-items: center end;
  width: 32px;
  padding: 0 8px 0 0;
  border: 0;
  border-radius: 0 999px 999px 0;
  background: linear-gradient(to right, transparent, var(--fi-wash) 45%);
  color: var(--fi-mute);
  opacity: 0;
  cursor: pointer;
  transition: opacity 160ms ease, color 160ms ease;
}
.fv-inp-inv-chip:hover .fv-inp-inv-x, .fv-inp-inv-x:focus-visible { opacity: 1; }
.fv-inp-inv-x:hover { color: var(--fi-ink); }
.fv-inp-inv-undo {
  position: absolute;
  right: 12px;
  top: 50%;
  translate: 0 -50%;
  padding: 0;
  border: 0;
  background: none;
  color: var(--fi-mute);
  font-size: 13px;
  letter-spacing: 0;
  cursor: pointer;
  transition: color 160ms ease;
}
.fv-inp-inv-undo:hover { color: var(--fi-ink); }
.fv-inp-inv-go {
  flex: none;
  height: 40px;
  width: 74px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: color-mix(in srgb, var(--fi-ink) 8%, var(--fi-slab));
  color: var(--fi-mute);
  font-size: 13px;
  font-weight: 500;
  letter-spacing: -0.01em;
  transition: background-color 220ms ease, color 220ms ease, scale 160ms ease;
}
.fv-inp-inv-go[data-ready], .fv-inp-inv-go[data-sent] { background: var(--fi-ink); color: var(--fi-slab); cursor: pointer; }
.fv-inp-inv-go[data-sent] { cursor: default; }
.fv-inp-inv-go[data-ready]:active { scale: 0.96; }
.fv-inp-inv-go-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  animation: fv-inp-roll 320ms var(--fi-ease) both;
}
@keyframes fv-inp-roll { from { transform: translateY(0.4em); opacity: 0; } }
@keyframes fv-inp-face-in {
  from { opacity: 0; transform: translateY(12px) scale(0.6); }
  to { opacity: 1; transform: none; }
}

/* ══ counter — the rolling number ═══════════════════════════════════════ */
.fv-inp-rct {
  display: flex;
  align-items: center;
  gap: 0;
  padding: 5px;
  border-radius: var(--fi-rct-r, 16px);
  background: var(--fi-slab);
  color: var(--fi-ink);
  box-shadow: inset 0 0 0 1px var(--fi-line);
}
.fv-inp-rct-btn {
  display: grid;
  place-items: center;
  width: 40px;
  height: var(--fi-rct-cell, 46px);
  flex: none;
  padding: 0;
  border: 0;
  border-radius: var(--fi-rct-in, 11px);
  background: color-mix(in srgb, var(--fi-ink) 6%, var(--fi-slab));
  color: inherit;
  cursor: pointer;
  transition: scale 200ms cubic-bezier(0.3, 0.9, 0.4, 1), background-color 160ms ease;
  -webkit-tap-highlight-color: transparent;
}
.fv-inp-rct-btn:hover { background: color-mix(in srgb, var(--fi-ink) 10%, var(--fi-slab)); }
.fv-inp-rct-btn:active { scale: 0.9; transition-duration: 110ms; }
.fv-inp-rct-num {
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 0 14px;
  height: var(--fi-rct-cell, 46px);
  border-radius: 8px;
  font-size: 30px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
  line-height: var(--fi-rct-cell, 46px);
  cursor: ns-resize;
  touch-action: none;
  -webkit-user-select: none;
  user-select: none;
  mask-image: linear-gradient(transparent, #000 20%, #000 80%, transparent);
  -webkit-mask-image: linear-gradient(transparent, #000 20%, #000 80%, transparent);
}
.fv-inp-rct-num[data-editing] {
  cursor: text;
  mask-image: none;
  -webkit-mask-image: none;
}
.fv-inp-rct-num:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--fi-accent);
  mask-image: none;
  -webkit-mask-image: none;
}
.fv-inp-rct-pair { display: flex; }
.fv-inp-rct-col {
  width: 0;
  height: var(--fi-rct-cell, 46px);
  opacity: 0;
  overflow: hidden;
  transition: width 320ms cubic-bezier(0.3, 1.2, 0.4, 1), opacity 220ms ease;
}
.fv-inp-rct-col[data-on] { width: 0.64em; opacity: 1; }
.fv-inp-rct-strip {
  display: flex;
  flex-direction: column;
  align-items: center;
  will-change: transform;
}
.fv-inp-rct-strip > span { height: var(--fi-rct-cell, 46px); }
.fv-inp-rct-sep {
  width: 0;
  opacity: 0;
  overflow: hidden;
  transition: width 320ms cubic-bezier(0.3, 1.2, 0.4, 1), opacity 220ms ease;
}
.fv-inp-rct-sep[data-on] { width: 0.26em; opacity: 1; }
.fv-inp-rct-edit {
  width: 6.2ch;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 30px;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
  text-align: center;
  outline: none;
}
.fv-inp-rct-edit:focus-visible { outline: 2px solid var(--fi-accent); outline-offset: 1px; }

/* ══ search — one object, the width is the state ════════════════════════ */
.fv-inp-sek {
  position: relative;
  display: grid;
  place-items: center;
  width: var(--fi-sek-frame, 296px);
  height: var(--fi-sek-frameh, 104px);
}
.fv-inp-sek-skin {
  position: relative;
  width: var(--fi-sek-w, 64px);
  height: 64px;
  border-radius: 999px;
  background: var(--fi-slab);
  box-shadow: inset 0 0 0 1px var(--fi-line);
  overflow: hidden;
  isolation: isolate;
  cursor: pointer;
  z-index: 1;
  transform: translate(
      calc(var(--fi-sek-lx, 0px) + var(--fi-sek-bx, 0px)),
      calc(var(--fi-sek-ly, 0px) + var(--fi-sek-by, 0px))
    )
    scale(var(--fi-sek-sk, 1));
  transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1), background-color 220ms ease, box-shadow 220ms ease;
}
.fv-inp-sek[data-open] .fv-inp-sek-skin { cursor: text; }
.fv-inp-sek:not([data-open]) .fv-inp-sek-skin:hover {
  --fi-sek-sk: 1.045;
  background: color-mix(in srgb, var(--fi-ink) 3%, var(--fi-slab));
}
.fv-inp-sek:not([data-open]) .fv-inp-sek-skin:active,
.fv-inp-sek:not([data-open])[data-press] .fv-inp-sek-skin {
  --fi-sek-sk: 0.93;
  transition-duration: 160ms;
}
.fv-inp-sek-skin:focus-within {
  box-shadow: inset 0 0 0 1px var(--fi-line), 0 0 0 2px var(--fi-accent);
}
.fv-inp-sek-lens {
  position: absolute;
  left: var(--fi-sek-inset, 18px);
  top: 50%;
  width: var(--fi-sek-lens, 28px);
  height: var(--fi-sek-lens, 28px);
  margin-top: calc(var(--fi-sek-lens, 28px) / -2);
  fill: none;
  stroke: var(--fi-faint);
  stroke-width: 1.5;
  stroke-linecap: round;
  pointer-events: none;
  transition: stroke 220ms ease, stroke-width 220ms ease;
}
.fv-inp-sek-skin:hover .fv-inp-sek-lens { stroke: var(--fi-ink); }
.fv-inp-sek[data-open] .fv-inp-sek-lens { stroke: var(--fi-faint); }
.fv-inp-sek[data-busy] .fv-inp-sek-lens { stroke: var(--fi-mute); stroke-width: 1.8; }
.fv-inp-sek-field {
  position: absolute;
  left: calc(var(--fi-sek-inset, 18px) + var(--fi-sek-lens, 28px) + 11px);
  right: 14px;
  top: 0;
  height: 100%;
  border: 0;
  background: none;
  font-size: 16px;
  letter-spacing: -0.01em;
  color: var(--fi-ink);
  outline: none;
  opacity: var(--fi-sek-say, 0);
  transform: translateX(calc((1 - var(--fi-sek-say, 0)) * -6px));
  pointer-events: none;
}
.fv-inp-sek[data-open] .fv-inp-sek-field { pointer-events: auto; }
.fv-inp-sek-field::placeholder { color: var(--fi-faint); }
.fv-inp-sek-field:focus-visible, .fv-inp-sek-hit:focus-visible { outline: none; }
.fv-inp-sek-hit {
  position: absolute;
  inset: 0;
  border: 0;
  border-radius: inherit;
  background: none;
  cursor: pointer;
}

/* ── the drag ball: two circles, one silhouette ──────────────────────────
   The ball is pinned to the pointer by --fi-sek-bx/by on the frame; the
   tail chases it a beat behind. Both are painted by one goo filter into a
   merged body, and the crisp skin rides on top of it, so the lens and its
   hairline never go through the alpha threshold. The layer is visible only
   while the field is shut; the ball is homed when it opens. */
.fv-inp-sek-goo {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  opacity: 0;
  transition: opacity 160ms ease;
}
.fv-inp-sek[data-ball]:not([data-open]) .fv-inp-sek-goo { opacity: 1; }
/* The ball cannot be --fi-slab: on a slab-coloured stage the tail is the
   same white as the ground and only the skin's hairline would show. One
   step of ink makes the body and its trail read as one material in both
   themes — the same choice the slider's liquid thumb makes. */
.fv-inp-sek-blob {
  position: absolute;
  left: 50%;
  top: 50%;
  width: var(--fi-sek-ball, 64px);
  height: var(--fi-sek-ball, 64px);
  margin: calc(var(--fi-sek-ball, 64px) / -2) 0 0 calc(var(--fi-sek-ball, 64px) / -2);
  border-radius: 999px;
  background: color-mix(in srgb, var(--fi-ink) 8%, var(--fi-slab));
  will-change: transform;
}
.fv-inp-sek[data-ball]:not([data-open]) .fv-inp-sek-skin {
  background: color-mix(in srgb, var(--fi-ink) 8%, var(--fi-slab));
  /* no hairline: the skin rides on a silhouette of the same fill, and a
     border across the neck would read as two overlapping circles rather
     than one liquid body */
  box-shadow: none;
}
/* keyboard focus still needs a ring, and it has to sit outside the skin
   (the ball's own edge is the goo's, not a box-shadow) */
.fv-inp-sek[data-ball] .fv-inp-sek-hit:focus-visible {
  outline: 2px solid var(--fi-accent);
  outline-offset: 3px;
}
.fv-inp-sek[data-ball]:not([data-open]) .fv-inp-sek-skin,
.fv-inp-sek[data-ball]:not([data-open]) .fv-inp-sek-hit {
  cursor: grab;
  touch-action: none;
  -webkit-user-select: none;
  user-select: none;
}
/* the ball is written every frame, so the 220ms transform ease would turn
   the hand into treacle; colours keep theirs */
.fv-inp-sek[data-ball-live]:not([data-open]) .fv-inp-sek-skin {
  transition: background-color 220ms ease, box-shadow 220ms ease;
  cursor: grabbing;
}
.fv-inp-sek[data-ball-live]:not([data-open]) .fv-inp-sek-hit { cursor: grabbing; }

/* ══ shared motion preferences ══════════════════════════════════════════ */
@media (prefers-reduced-motion: reduce) {
  .fv-inp *, .fv-inp *::before, .fv-inp *::after {
    animation-duration: 1ms !important;
    transition-duration: 1ms !important;
  }
}
`

let injected = false

export function ensureInputStyles(): void {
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
