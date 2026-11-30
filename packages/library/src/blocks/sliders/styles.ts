/** Global, idempotent style injection for <ExpressiveSlider>.
 *  The published library must work without a separate CSS import (the
 *  package exports map has no stylesheet subpath), so the component
 *  installs its small stylesheet once per document. */
const STYLE_ID = 'familiar-vue-sliders-styles'

const CSS = /* css */ `
.fvs {
  --fvs-ink: var(--cd-ink, #17181a);
  --fvs-slab: var(--cd-slab, #f4f4f2);
  --fvs-well: color-mix(in srgb, var(--fvs-ink) 11%, var(--fvs-slab));
  /* The goo silhouette paints behind the crisp thumb; it needs a touch more
     ink than a resting well so its lagging trail stays legible. */
  --fvs-goo: color-mix(in srgb, var(--fvs-ink) 30%, var(--fvs-slab));
  --fvs-accent: var(--accent, #b8e986);
  --fvs-r: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  color: var(--fvs-ink);
  font-family: var(--font-ui, var(--font-sans, system-ui, sans-serif));
  font-size: 14px;
  font-weight: 500;
  letter-spacing: -0.01em;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.fvs-label { display: flex; justify-content: space-between; padding: 0 4px; }
.fvs-readout { color: color-mix(in srgb, var(--fvs-ink) 52%, var(--fvs-slab)); font-variant-numeric: tabular-nums; }
.fvs-track { position: relative; touch-action: none; cursor: ew-resize; outline: none; }
.fvs-track:not(.fvs-thumb):focus-visible { box-shadow: 0 0 0 2px var(--fvs-slab), 0 0 0 4px var(--fvs-accent); }
.fvs-track[data-held] { cursor: grabbing; }

/* ── elastic: the pill itself stretches, the ink inside is the value ── */
.fvs-pill { overflow: visible; border-radius: 999px; background: transparent; }
.fvs-rubber {
  position: absolute; inset: 0; overflow: hidden;
  border-radius: 999px; background: var(--fvs-slab);
  transform-origin: 50% 50%; will-change: transform;
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--fvs-ink) 12%, transparent);
}
.fvs-fill {
  position: absolute; inset: 0 auto 0 0; border-radius: inherit;
  background: var(--fvs-ink); transition: width 90ms linear;
}
.fvs-track[data-held] .fvs-fill { transition: none; }

/* ── slosh: rigid handle, soft fill, velocity-driven meniscus ──────── */
.fvs-slosh { overflow: hidden; border-radius: var(--fvs-r); background: var(--fvs-well); }
.fvs-sloshed {
  position: absolute; top: 0; bottom: 0; left: 0;
  background: var(--fvs-slab);
  clip-path: polygon(0 0, calc(100% + var(--fvs-lean, 0px)) 0, calc(100% - var(--fvs-lean, 0px)) 100%, 0 100%);
  will-change: width;
}
.fvs-knob {
  position: absolute; top: 6px; bottom: 6px; width: 3px;
  margin-left: -1.5px; border-radius: 999px;
  background: var(--fvs-ink); pointer-events: none;
}

/* ── wake: each thin bar holds a little decaying energy ───────────── */
.fvs-wake-row { display: flex; align-items: center; gap: 16px; }
.fvs-wake { display: flex; align-items: center; gap: 4px; border-radius: 6px; }
.fvs-bar {
  flex: none; width: 3px; height: 20px; border-radius: 3px;
  background: color-mix(in srgb, var(--fvs-ink) 32%, var(--fvs-slab));
  transform-origin: 50% 50%;
  transition: background-color 160ms ease;
  will-change: transform;
}
.fvs-bar[data-on] { background: var(--fvs-ink); }
.fvs-wake-value { min-width: 3ch; }

/* ── liquid: the slider paints its own trailing goo silhouette here ── */
.fvs-liquid-stage { position: relative; height: 80px; }
.fvs-liquid { position: relative; width: 100%; height: 100%; }
.fvs-liquid-rail {
  position: absolute; top: 50%; right: 0; left: 0;
  height: 4px; margin-top: -2px; border-radius: 999px;
  background: color-mix(in srgb, var(--fvs-ink) 32%, var(--fvs-slab));
}
.fvs-thumb {
  position: absolute; top: 50%; left: 0; width: 24px; height: 24px;
  margin-top: -12px; border-radius: 50%;
  pointer-events: auto; cursor: grab; will-change: transform;
  /* Hit area only: the ball you see is the slider's own goo silhouette plus
     the white core painted above it, both driven by the same spring. */
  background: transparent;
}
.fvs-thumb:active { cursor: grabbing; }
/* The white core is the visible ball; it follows the goo's spring pose, so
   the focus ring has to follow the visible ball, not the hit area. */
.fvs-liquid-disc {
  position: absolute; top: 0; left: 0; width: 18px; height: 18px;
  border-radius: 50%; pointer-events: none;
  background: var(--fvs-slab);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--fvs-ink) 18%, transparent);
  transform-origin: 50% 50%;
  will-change: transform;
}
/* Keyboard focus only: the thumb owns focus, the core is what you see. */
.fvs-liquid-stage:has(.fvs-thumb:focus-visible) .fvs-liquid-disc {
  outline: 2px solid var(--fvs-accent);
  outline-offset: 3px;
}
/* Browsers without :has() still get a focus ring, just on the hit area. */
@supports not selector(:has(*)) {
  .fvs-thumb:focus-visible { outline: 2px solid var(--fvs-accent); outline-offset: 3px; }
}

@media (prefers-reduced-motion: reduce) {
  .fvs-fill, .fvs-bar { transition: none; }
}
`

export function ensureStylesInjected(): void {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return
  const style = document.createElement('style')
  style.id = STYLE_ID
  style.textContent = CSS
  document.head.appendChild(style)
}
