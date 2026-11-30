/** Singleton CSS injection for <ImageStudio>.
 *  One <style> tag per page, no matter how many cards are mounted. */

const STYLE_ID = 'familiar-vue-image-studio-styles'

const CSS = /* css */ `
/* ══ Image Studio ═══════════════════════════════════════════════════════
   One card, three states. The palette is light by default and follows the
   page's theme through html[data-theme], html.dark and the OS preference;
   an explicit theme prop pins it. */
.fv-ims {
  --ims-ink: #17181a;
  --ims-slab: #ffffff;
  --ims-accent: #2231dd;
  --ims-a: rgba(122, 162, 255, 0.11);
  --ims-b: rgba(184, 146, 255, 0.13);
  --ims-c: rgba(255, 176, 146, 0.11);
  --ims-shade: color-mix(in srgb, var(--ims-ink) 3%, transparent);
  --ims-rim-a: rgba(122, 162, 255, 0.4);
  --ims-rim-b: rgba(184, 146, 255, 0.45);
  --ims-rim-c: rgba(255, 176, 146, 0.4);
  --ims-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --ims-pop: cubic-bezier(0.24, 1.34, 0.38, 1);
  --ims-font: var(--font-ui, var(--font-sans, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif));
  position: relative;
  display: inline-flex;
  color: var(--ims-ink);
  font-family: var(--ims-font);
  font-size: 14px;
  line-height: 1.4;
  letter-spacing: -0.01em;
  -webkit-tap-highlight-color: transparent;
}
.fv-ims, .fv-ims *, .fv-ims *::before, .fv-ims *::after { box-sizing: border-box; }

.fv-ims[data-theme="dark"] {
  --ims-ink: #f4f3f1;
  --ims-slab: #262626;
  --ims-accent: #b8e986;
  --ims-a: rgba(122, 162, 255, 0.18);
  --ims-b: rgba(184, 146, 255, 0.2);
  --ims-c: rgba(255, 176, 146, 0.17);
  --ims-shade: color-mix(in srgb, var(--ims-ink) 4%, transparent);
}
@media (prefers-color-scheme: dark) {
  .fv-ims:not([data-theme]) {
    --ims-ink: #f4f3f1;
    --ims-slab: #262626;
    --ims-accent: #b8e986;
    --ims-a: rgba(122, 162, 255, 0.18);
    --ims-b: rgba(184, 146, 255, 0.2);
    --ims-c: rgba(255, 176, 146, 0.17);
    --ims-shade: color-mix(in srgb, var(--ims-ink) 4%, transparent);
  }
}
html[data-theme="dark"] .fv-ims:not([data-theme]),
html.dark .fv-ims:not([data-theme]) {
  --ims-ink: #f4f3f1;
  --ims-slab: #262626;
  --ims-accent: #b8e986;
  --ims-a: rgba(122, 162, 255, 0.18);
  --ims-b: rgba(184, 146, 255, 0.2);
  --ims-c: rgba(255, 176, 146, 0.17);
  --ims-shade: color-mix(in srgb, var(--ims-ink) 4%, transparent);
}

/* ══ shimmer: a tile centred in its stage ══════════════════════════════ */
.fv-ims[data-variant="shimmer"] {
  display: grid;
  place-items: center;
}
.fv-ims-tile {
  position: relative;
  width: calc(100% - 80px);
  height: calc(100% - 80px);
  max-width: 220px;
  max-height: 220px;
  overflow: hidden;
  isolation: isolate;
  background: var(--ims-slab);
}

/* ══ the card ══════════════════════════════════════════════════════════ */
.fv-ims-card {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  isolation: isolate;
  background: var(--ims-slab);
  user-select: none;
  -webkit-user-select: none;
}
.fv-ims[data-variant="compare"] .fv-ims-card {
  cursor: ew-resize;
  touch-action: none;
  outline: none;
}
.fv-ims[data-variant="compare"] .fv-ims-card:focus-visible {
  box-shadow: inset 0 0 0 2px var(--ims-accent);
}

/* ══ waiting — the shimmer ═════════════════════════════════════════════
   A pale blue, lilac and peach prism graded into one wide band, at about a
   tenth of their strength, over two slow blooms and a hairline rim that
   catches the light as it passes. See-through throughout. */
.fv-ims-shimmer {
  position: absolute;
  inset: 0;
  isolation: isolate;
  border-radius: var(--ims-radius, 20px);
  background: var(--ims-slab);
  pointer-events: none;
  transition: opacity 260ms linear;
}
.fv-ims-shimmer::before {
  content: "";
  position: absolute;
  inset: -30%;
  background:
    radial-gradient(closest-side, var(--ims-a), transparent) 20% 30% / 60% 60% no-repeat,
    radial-gradient(closest-side, var(--ims-c), transparent) 80% 75% / 55% 55% no-repeat;
  filter: blur(18px);
  opacity: 0.7;
  animation: fv-ims-drift 9s ease-in-out infinite alternate;
  pointer-events: none;
}
.fv-ims-prism {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(104deg, transparent 32%, var(--ims-a) 42%, var(--ims-b) 50%, var(--ims-c) 58%, transparent 68%) 0 0 / 300% 100% no-repeat,
    linear-gradient(118deg, transparent 40%, var(--ims-shade) 50%, transparent 60%) 0 0 / 340% 100% no-repeat;
  animation: fv-ims-sweep var(--ims-dur, 2.4s) cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite;
  pointer-events: none;
}
.fv-ims-shimmer::after {
  content: "";
  position: absolute;
  inset: 0;
  padding: 1px;
  border-radius: inherit;
  background: linear-gradient(104deg, transparent 36%, var(--ims-rim-a) 44%, var(--ims-rim-b) 50%, var(--ims-rim-c) 56%, transparent 64%) 0 0 / 300% 100% no-repeat;
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
  animation: fv-ims-rim var(--ims-dur, 2.4s) cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite;
  pointer-events: none;
}
@keyframes fv-ims-sweep {
  from { background-position: 120% 0, 135% 0; }
  to { background-position: -20% 0, -35% 0; }
}
@keyframes fv-ims-rim {
  from { background-position: 120% 0; }
  to { background-position: -20% 0; }
}
@keyframes fv-ims-drift {
  from { transform: translate(-6%, -4%) rotate(0deg); }
  to { transform: translate(6%, 5%) rotate(20deg); }
}

/* ══ the picture ═══════════════════════════════════════════════════════ */
.fv-ims-img {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  user-select: none;
  -webkit-user-drag: none;
}
.fv-ims-before {
  position: absolute;
  inset: 0;
  will-change: clip-path;
}
.fv-ims-defs {
  position: absolute;
  width: 0;
  height: 0;
  pointer-events: none;
}

/* ══ compare — the line ════════════════════════════════════════════════ */
.fv-ims-tag {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 1;
  padding: 4px 12px;
  border-radius: 999px;
  background: rgba(23, 24, 26, 0.36);
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
  color: #fff;
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0;
  pointer-events: none;
}
.fv-ims-tag[data-side="after"] { left: auto; right: 12px; }
.fv-ims-line {
  position: absolute;
  inset: 0;
  overflow: visible;
  pointer-events: none;
  filter: drop-shadow(0 0 6px rgba(255, 255, 255, 0.5));
}
.fv-ims-line path { fill: none; stroke: #fff; stroke-width: 2; }
.fv-ims-grip {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 0;
  pointer-events: none;
}
.fv-ims-knob {
  position: absolute;
  left: 50%;
  top: 50%;
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  translate: -50% -50%;
  border-radius: 50%;
  background: var(--ims-slab);
  color: var(--ims-ink);
  box-shadow: 0 2px 12px rgba(23, 24, 26, 0.25);
  transition: scale 220ms var(--ims-pop);
}
.fv-ims-card:hover .fv-ims-knob { scale: 1.08; }
.fv-ims[data-held="true"] .fv-ims-knob { scale: 0.9; }

/* ══ melt — two cards, molten where they touch ═════════════════════════ */
.fv-ims-melt {
  position: relative;
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  cursor: ew-resize;
  touch-action: none;
  outline: none;
  user-select: none;
  -webkit-user-select: none;
}
.fv-ims-melt[data-held="true"] { cursor: grabbing; }
.fv-ims-melt:focus-visible {
  border-radius: var(--ims-radius, 20px);
  box-shadow: inset 0 0 0 2px var(--ims-accent);
}
.fv-ims-melt-pair {
  display: flex;
  align-items: center;
  height: 73.333%;
  max-height: 176px;
}
.fv-ims-melt-card {
  position: relative;
  flex: none;
  height: 100%;
  aspect-ratio: 132 / 176;
  overflow: hidden;
  background: var(--ims-slab);
  /* The shared SVG paints both cards; the DOM copies exist for layout and
     alt text only. */
  opacity: 0;
  will-change: transform;
}
.fv-ims-melt-card img {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  -webkit-user-drag: none;
}

/* ══ generation — the WebGL form's host card ═══════════════════════════ */
.fv-ims-gen-card {
  display: block;
  background: var(--ims-slab);
}

/* ══ the way in ════════════════════════════════════════════════════════ */
.fv-ims-go {
  position: absolute;
  left: 50%;
  top: 50%;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 42px;
  padding: 0 20px;
  border: 0;
  border-radius: 999px;
  background: color-mix(in srgb, var(--ims-ink) 6%, var(--ims-slab));
  color: var(--ims-ink);
  font: inherit;
  font-size: 14px;
  font-weight: 500;
  letter-spacing: -0.01em;
  cursor: pointer;
  translate: -50% -50%;
  transition: opacity 220ms ease, scale 220ms var(--ims-ease), background 220ms ease;
}
.fv-ims-go:hover:not(:disabled) { scale: 0.97; }
.fv-ims-go:active:not(:disabled) { scale: 0.96; transition-duration: 160ms; }
.fv-ims-go:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--ims-slab), 0 0 0 4px color-mix(in srgb, var(--ims-accent) 55%, transparent);
}
.fv-ims-go:disabled { opacity: 0.4; cursor: default; }
.fv-ims[data-phase="generating"] .fv-ims-go {
  opacity: 0;
  scale: 0.9;
  pointer-events: none;
}
.fv-ims[data-phase="ready"] .fv-ims-go {
  opacity: 0;
  background: var(--ims-slab);
}
.fv-ims[data-phase="ready"] .fv-ims-card:hover .fv-ims-go,
.fv-ims[data-phase="ready"] .fv-ims-go:focus-visible {
  opacity: 1;
}

/* ══ the count ═════════════════════════════════════════════════════════ */
.fv-ims-pct {
  position: absolute;
  left: 10px;
  bottom: 10px;
  z-index: 3;
  display: grid;
  place-items: center;
  height: 22px;
  padding: 0 8px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--ims-slab) 80%, transparent);
  -webkit-backdrop-filter: blur(8px);
  backdrop-filter: blur(8px);
  color: var(--ims-ink);
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  letter-spacing: 0;
  font-variant-numeric: tabular-nums;
  opacity: 0;
  translate: 0 4px;
  transition: opacity 220ms ease, translate 220ms ease;
  pointer-events: none;
}
.fv-ims[data-phase="generating"] .fv-ims-pct,
.fv-ims[data-count="true"] .fv-ims-pct {
  opacity: 1;
  translate: 0 0;
}

@media (prefers-reduced-motion: reduce) {
  .fv-ims-shimmer,
  .fv-ims-prism,
  .fv-ims-shimmer::before,
  .fv-ims-shimmer::after { animation: none; }
  .fv-ims-go,
  .fv-ims-pct,
  .fv-ims-knob { transition-duration: 160ms; }
}
`

let injected = false

export function ensureImageStudioStyles(): void {
  if (typeof document === 'undefined') return
  if (injected) return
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
