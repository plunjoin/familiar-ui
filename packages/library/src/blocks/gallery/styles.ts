/** Singleton CSS injection for the gallery family. The package has no
 *  stylesheet subpath, so importing any gallery piece installs this sheet
 *  once. Every selector is prefixed `fv-gal-`, `fv-mus-` or `fv-vid-`. */
const STYLE_ID = 'familiar-vue-gallery-styles'

const CSS = /* css */ `
/* ══ Gallery family ═════════════════════════════════════════════════════
   One wall of work cards, one music disc that becomes a now-playing panel,
   one video window that becomes a theater. The three share a single motion
   idea: the piece grows out of the rect it was clicked in, and folds back
   into that rect when it closes. */

.fv-gal-root,
.fv-gal-detail,
.fv-mus,
.fv-mus-stage,
.fv-vid {
  --fv-gal-font: var(--font-ui, var(--font-sans, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif));
}
.fv-gal-root[data-theme="light"],
.fv-gal-detail[data-theme="light"],
.fv-mus[data-theme="light"],
.fv-mus-stage[data-theme="light"],
.fv-vid[data-theme="light"] {
  --fv-gal-ink: #1c1f2b;
  --fv-gal-muted: #6a7080;
  --fv-gal-surface: #fbfaf7;
  --fv-gal-sunken: #ecebe6;
  --fv-gal-accent: #5856d6;
  --fv-gal-backdrop: rgba(17, 21, 38, 0.46);
  --fv-gal-line: rgba(28, 31, 43, 0.09);
  --fv-gal-raise: rgba(28, 31, 43, 0.05);
}
.fv-gal-root[data-theme="dark"],
.fv-gal-detail[data-theme="dark"],
.fv-mus[data-theme="dark"],
.fv-mus-stage[data-theme="dark"],
.fv-vid[data-theme="dark"] {
  --fv-gal-ink: #f2f2ef;
  --fv-gal-muted: #a3a3ab;
  --fv-gal-surface: #1e1f24;
  --fv-gal-sunken: #141518;
  --fv-gal-accent: #a5b4fc;
  --fv-gal-backdrop: rgba(3, 5, 14, 0.65);
  --fv-gal-line: rgba(242, 242, 239, 0.1);
  --fv-gal-raise: rgba(242, 242, 239, 0.07);
}

:where(.fv-gal-root, .fv-gal-detail, .fv-mus, .fv-mus-stage, .fv-vid) * { box-sizing: border-box; }
:where(.fv-gal-root, .fv-gal-detail, .fv-mus, .fv-mus-stage, .fv-vid) button {
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  letter-spacing: inherit;
  cursor: pointer;
}
:where(.fv-gal-root, .fv-gal-detail, .fv-mus, .fv-mus-stage, .fv-vid) button:focus-visible {
  outline: 2px solid var(--fv-gal-accent);
  outline-offset: 2px;
}

/* ══ the wall ══════════════════════════════════════════════════════════ */
.fv-gal-root {
  position: relative;
  width: 100%;
  color: var(--fv-gal-ink);
  font-family: var(--fv-gal-font);
  -webkit-tap-highlight-color: transparent;
}
.fv-gal-grid {
  columns: var(--fv-gal-cols, 3);
  column-gap: var(--fv-gal-gap, 14px);
  width: 100%;
}
.fv-gal-card {
  break-inside: avoid;
  margin: 0 0 var(--fv-gal-gap, 14px);
  position: relative;
}
.fv-gal-frame {
  position: relative;
  padding: 7px 7px 4px;
  border: 1px solid var(--fv-gal-line);
  border-radius: calc(var(--fv-gal-corner, 20px) + 6px);
  background: var(--fv-gal-surface);
  box-shadow: 0 1px 2px rgba(20, 26, 52, 0.04), 0 20px 44px -32px rgba(20, 26, 52, 0.55);
  transition: transform 0.32s cubic-bezier(0.2, 0.8, 0.2, 1), border-color 0.25s;
}
/* The deeper hover shadow is its own layer, faded in with opacity, so the
   frame never repaints a blur while the pointer crosses the wall. */
.fv-gal-frame::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  box-shadow: 0 2px 4px rgba(20, 26, 52, 0.05), 0 30px 64px -34px rgba(20, 26, 52, 0.6);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.32s ease;
}
.fv-gal-card:hover .fv-gal-frame,
.fv-gal-card:focus-within .fv-gal-frame {
  transform: translateY(-4px);
  border-color: color-mix(in srgb, var(--fv-gal-accent) 26%, transparent);
  will-change: transform;
}
.fv-gal-card:hover .fv-gal-frame::after,
.fv-gal-card:focus-within .fv-gal-frame::after { opacity: 1; }
.fv-gal-media {
  position: relative;
  border-radius: var(--fv-gal-corner, 20px);
  overflow: hidden;
  background: var(--fv-gal-sunken);
}
.fv-gal-media img {
  display: block;
  width: 100%;
  height: auto;
  max-height: 420px;
  object-fit: cover;
  transition: transform 0.7s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fv-gal-card:hover .fv-gal-media > img { transform: scale(1.045); }
.fv-gal-media.has-ratio { width: 100%; }
.fv-gal-media.has-ratio > img { height: 100%; max-height: none; }
.fv-gal-card.is-video .fv-gal-media { aspect-ratio: 16 / 10; }
.fv-gal-card.is-music .fv-gal-media { aspect-ratio: 1; }

.fv-gal-poster {
  position: relative;
  display: flex;
  width: 100%;
  height: 100%;
  min-height: 168px;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  color: #eef1ff;
  background:
    radial-gradient(circle at 28% 20%, rgba(140, 156, 255, 0.55), transparent 46%),
    radial-gradient(circle at 80% 84%, rgba(88, 86, 214, 0.4), transparent 52%),
    linear-gradient(150deg, #2a3358, #161c34 58%, #0d1226);
}
.fv-gal-poster.has-poster { background: var(--fv-gal-sunken); }
.fv-gal-poster > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.fv-gal-poster-glow {
  display: grid;
  width: 64px;
  height: 64px;
  place-items: center;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.13);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.22);
  backdrop-filter: blur(6px);
}
.fv-gal-play-chip {
  position: absolute;
  z-index: 2;
  display: grid;
  width: 46px;
  height: 46px;
  place-items: center;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.9);
  color: #1c2240;
  box-shadow: 0 10px 24px rgba(8, 12, 30, 0.35);
  transform: scale(0.92);
  transition: transform 0.28s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fv-gal-card:hover .fv-gal-play-chip { transform: scale(1); }
.fv-gal-music-art,
.fv-gal-placeholder {
  display: flex;
  width: 100%;
  height: 100%;
  min-height: 168px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 18px;
  text-align: center;
  color: #5b6aa8;
  background:
    radial-gradient(circle at 30% 25%, rgba(214, 222, 255, 0.9), transparent 46%),
    linear-gradient(145deg, #eef1ff, #f7f9ff);
}
.fv-gal-music-art span,
.fv-gal-placeholder span {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  font-size: 0.8rem;
  font-weight: 600;
  color: #4a5680;
}
.fv-gal-music-art > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.fv-gal-music-art:has(> img) { background: var(--fv-gal-sunken); }
.fv-gal-kind {
  position: absolute;
  left: 10px;
  bottom: 10px;
  z-index: 3;
  padding: 4px 9px;
  border-radius: 999px;
  background: rgba(12, 16, 32, 0.58);
  backdrop-filter: blur(8px);
  color: #fff;
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0;
  transform: translateY(4px);
  transition: opacity 0.24s, transform 0.24s;
  pointer-events: none;
}
.fv-gal-card:hover .fv-gal-kind,
.fv-gal-card:focus-within .fv-gal-kind { opacity: 1; transform: none; }
.fv-gal-caption {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  padding: 9px 8px 8px;
}
.fv-gal-caption strong {
  overflow: hidden;
  color: var(--fv-gal-ink);
  font-size: 0.84rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.fv-gal-caption span { color: var(--fv-gal-muted); font-size: 0.72rem; }
.fv-gal-open {
  position: absolute;
  inset: 0;
  z-index: 4;
  border-radius: inherit;
}
.fv-gal-empty {
  padding: 40px 20px;
  border: 1px dashed var(--fv-gal-line);
  border-radius: calc(var(--fv-gal-corner, 20px) + 4px);
  color: var(--fv-gal-muted);
  font-size: 0.84rem;
  text-align: center;
}

/* ══ the detail stage ═══════════════════════════════════════════════════ */
.fv-gal-detail {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: grid;
  place-items: center;
  padding: clamp(10px, 2.4vw, 32px);
  color: var(--fv-gal-ink);
  font-family: var(--fv-gal-font);
}
.fv-gal-backdrop {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  background:
    radial-gradient(circle at 50% 38%, color-mix(in srgb, var(--fv-gal-backdrop) 76%, transparent), var(--fv-gal-backdrop));
  animation: fv-gal-fade 0.28s ease both;
  cursor: default;
}
.fv-gal-detail.is-closing .fv-gal-backdrop { opacity: 0; transition: opacity 0.3s ease; }
@keyframes fv-gal-fade { from { opacity: 0; } to { opacity: 1; } }

.fv-gal-panel {
  position: relative;
  z-index: 1;
  display: grid;
  width: min(100%, var(--fv-dialog-w, 1020px));
  height: min(100%, calc(var(--fv-dialog-w, 1020px) * 0.7));
  grid-template-columns: minmax(0, 1fr) clamp(310px, 34%, 392px);
  overflow: hidden;
  border-radius: var(--fv-gal-detail-corner, 28px);
  background: var(--fv-gal-sunken);
  box-shadow: 0 34px 90px rgba(8, 12, 30, 0.44);
  transform-origin: 0 0;
  will-change: transform;
  contain: layout paint;
}
.fv-gal-stage {
  position: relative;
  display: flex;
  min-width: 0;
  min-height: 0;
  align-items: center;
  justify-content: center;
  padding: clamp(18px, 3.4vw, 48px);
  overflow: hidden;
  background:
    radial-gradient(circle at 30% 18%, color-mix(in srgb, var(--fv-gal-surface) 82%, transparent), transparent 58%),
    var(--fv-gal-sunken);
}
/* A host stage (usually a player) owns the whole media column. */
.fv-gal-stage.has-host-stage {
  padding: clamp(8px, 1.2vw, 16px);
  align-items: stretch;
}
.fv-gal-stage-media {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  border-radius: 14px;
  box-shadow: 0 24px 60px -30px rgba(16, 22, 44, 0.5);
}
.fv-gal-stage-poster {
  position: relative;
  display: flex;
  width: min(100%, 760px);
  aspect-ratio: 16 / 10;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-radius: 18px;
  color: #eef1ff;
  background:
    radial-gradient(circle at 28% 20%, rgba(140, 156, 255, 0.5), transparent 46%),
    linear-gradient(150deg, #2a3358, #161c34 58%, #0d1226);
  box-shadow: 0 30px 70px -34px rgba(8, 12, 30, 0.7);
}
.fv-gal-stage-poster > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.fv-gal-big-play {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 13px 20px 13px 16px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.94);
  color: #1c2240;
  font-size: 0.82rem;
  font-weight: 650;
  box-shadow: 0 18px 40px rgba(6, 10, 26, 0.4);
  transition: transform 0.24s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fv-gal-big-play:hover { transform: translateY(-2px) scale(1.02); }
.fv-gal-stage-music {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
}
.fv-gal-stage-cover {
  position: relative;
  width: min(390px, 46vh, 100%);
  aspect-ratio: 1;
  overflow: hidden;
  border-radius: 50%;
  background: radial-gradient(circle at 32% 24%, #8e9df4, #4d5dc7 54%, #232c5b);
  box-shadow: 0 34px 70px -32px rgba(8, 12, 30, 0.75), inset 0 0 0 1px rgba(255, 255, 255, 0.18);
}
.fv-gal-stage-cover > img { display: block; width: 100%; height: 100%; object-fit: cover; }
.fv-gal-stage-cover span { display: grid; color: #dfe5ff; place-items: center; }
.fv-gal-stage-cover .fv-gal-stage-glyph { position: absolute; inset: 0; }
.fv-gal-stage-music .fv-gal-big-play { position: static; }
.fv-gal-stage-meta {
  display: flex;
  flex-direction: column;
  gap: 3px;
  text-align: center;
}
.fv-gal-stage-meta strong { color: var(--fv-gal-ink); font-size: 1rem; }
.fv-gal-stage-meta span { color: var(--fv-gal-muted); font-size: 0.78rem; }
.fv-gal-stage-missing {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 40px;
  color: var(--fv-gal-muted);
  font-size: 0.8rem;
  text-align: center;
}

.fv-gal-side {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  border-left: 1px solid var(--fv-gal-line);
  background: var(--fv-gal-surface);
}
.fv-gal-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 20px 20px 16px;
  border-bottom: 1px solid var(--fv-gal-line);
}
.fv-gal-kicker {
  color: var(--fv-gal-muted);
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.09em;
  text-transform: uppercase;
}
.fv-gal-head h2 {
  margin: 5px 0 0;
  color: var(--fv-gal-ink);
  font-size: 1.12rem;
  font-weight: 650;
  letter-spacing: -0.015em;
  line-height: 1.4;
}
.fv-gal-close {
  display: grid;
  width: 34px;
  height: 34px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 50%;
  background: var(--fv-gal-raise);
  color: var(--fv-gal-muted);
  transition: background 0.2s, color 0.2s;
}
.fv-gal-close:hover { background: color-mix(in srgb, var(--fv-gal-ink) 13%, transparent); color: var(--fv-gal-ink); }
.fv-gal-scroll {
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  padding: 18px 20px;
}
.fv-gal-block + .fv-gal-block { margin-top: 22px; }
.fv-gal-block-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 8px;
  color: var(--fv-gal-muted);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.fv-gal-copy {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 9px;
  border-radius: 999px;
  background: var(--fv-gal-raise);
  color: var(--fv-gal-muted);
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0;
  text-transform: none;
  transition: background 0.2s, color 0.2s;
}
.fv-gal-copy:hover { background: color-mix(in srgb, var(--fv-gal-ink) 13%, transparent); color: var(--fv-gal-ink); }
.fv-gal-prompt,
.fv-gal-text {
  margin: 0;
  color: var(--fv-gal-ink);
  font-size: 0.84rem;
  line-height: 1.72;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
.fv-gal-prompt {
  padding: 12px 13px;
  border: 1px solid var(--fv-gal-line);
  border-radius: 12px;
  background: var(--fv-gal-sunken);
}
.fv-gal-text { color: color-mix(in srgb, var(--fv-gal-ink) 78%, var(--fv-gal-surface)); }
.fv-gal-params {
  display: grid;
  margin: 22px 0 0;
  gap: 10px;
}
.fv-gal-params div { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.fv-gal-params dt { color: var(--fv-gal-muted); font-size: 0.74rem; }
.fv-gal-params dd { margin: 0; color: var(--fv-gal-ink); font-size: 0.78rem; font-weight: 600; text-align: right; }
.fv-gal-foot {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px 20px 20px;
  border-top: 1px solid var(--fv-gal-line);
}
.fv-gal-cta {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  min-height: 46px;
  border-radius: 13px;
  background: linear-gradient(135deg, color-mix(in srgb, var(--fv-gal-accent) 86%, #000), var(--fv-gal-accent));
  color: #fff;
  font-size: 0.84rem;
  font-weight: 650;
  box-shadow: 0 16px 30px -18px color-mix(in srgb, var(--fv-gal-accent) 70%, transparent);
  transition: transform 0.2s, box-shadow 0.2s;
}
.fv-gal-cta:hover { transform: translateY(-1px); box-shadow: 0 20px 36px -18px color-mix(in srgb, var(--fv-gal-accent) 78%, transparent); }
.fv-gal-hint { margin: 0; color: var(--fv-gal-muted); font-size: 0.7rem; text-align: center; }

/* ══ music: the disc ════════════════════════════════════════════════════ */
.fv-mus {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 1150;
  color: var(--fv-gal-ink);
  font-family: var(--fv-gal-font);
}
.fv-mus-disc-wrap {
  --fv-mus-disc: 78px;
  --fv-mus-wide: 248px;
  display: flex;
  width: var(--fv-mus-disc);
  height: var(--fv-mus-disc);
  align-items: center;
  overflow: hidden;
  border-radius: calc(var(--fv-mus-disc) / 2);
  background: color-mix(in srgb, var(--fv-gal-surface) 92%, transparent);
  box-shadow: 0 16px 36px -14px rgba(12, 16, 34, 0.5), 0 0 0 1px var(--fv-gal-line);
  backdrop-filter: blur(14px);
  transition: width 0.34s cubic-bezier(0.2, 0.8, 0.2, 1), transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1), box-shadow 0.25s;
}
.fv-mus-disc-wrap:hover,
.fv-mus-disc-wrap:focus-within {
  width: var(--fv-mus-wide);
  transform: translateY(-2px);
  box-shadow: 0 20px 42px -14px rgba(12, 16, 34, 0.55), 0 0 0 1px color-mix(in srgb, var(--fv-gal-accent) 32%, transparent);
}
.fv-mus-disc {
  position: relative;
  display: grid;
  width: var(--fv-mus-disc);
  height: var(--fv-mus-disc);
  flex: 0 0 var(--fv-mus-disc);
  place-items: center;
  border-radius: 50%;
}
.fv-mus-ring { position: absolute; inset: 3px; width: calc(100% - 6px); height: calc(100% - 6px); }
.fv-mus-ring .is-track { stroke: color-mix(in srgb, var(--fv-gal-ink) 14%, transparent); }
.fv-mus-ring .is-value { stroke: var(--fv-gal-accent); stroke-linecap: round; transition: stroke-dashoffset 0.25s linear; }
.fv-mus-cover {
  display: grid;
  width: 58px;
  height: 58px;
  overflow: hidden;
  place-items: center;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 25%, #8d9cf3, #4f5fc9 55%, #232c5b);
  color: #fff;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.22);
}
.fv-mus-cover img { display: block; width: 100%; height: 100%; object-fit: cover; }
.fv-mus-cover.is-spinning { animation: fv-mus-spin 14s linear infinite; }
@keyframes fv-mus-spin { to { transform: rotate(360deg); } }
.fv-mus-disc-toggle {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: rgba(10, 14, 30, 0.46);
  color: #fff;
  opacity: 0;
  transition: opacity 0.2s;
}
.fv-mus-disc:hover .fv-mus-disc-toggle,
.fv-mus-disc:focus-visible .fv-mus-disc-toggle { opacity: 1; }
.fv-mus-disc-controls {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 6px;
  margin-left: 6px;
  padding-right: 12px;
  opacity: 0;
  visibility: hidden;
  transform: translateX(-8px);
  transition: opacity 0.16s ease, transform 0.2s ease, visibility 0s linear 0.3s;
}
.fv-mus-disc-wrap:hover .fv-mus-disc-controls,
.fv-mus-disc-wrap:focus-within .fv-mus-disc-controls {
  opacity: 1;
  visibility: visible;
  transform: none;
  transition: opacity 0.22s ease 0.1s, transform 0.26s ease 0.06s, visibility 0s;
}
.fv-mus-disc-controls button {
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  border-radius: 50%;
  background: var(--fv-gal-raise);
  color: var(--fv-gal-muted);
  transition: background 0.2s, color 0.2s, transform 0.2s;
}
.fv-mus-disc-controls button:hover { transform: scale(1.06); background: color-mix(in srgb, var(--fv-gal-ink) 13%, transparent); color: var(--fv-gal-ink); }
.fv-mus-disc-controls button.is-danger:hover { background: #fbeeee; color: #b4565d; }

/* ══ music: the now-playing panel ═══════════════════════════════════════ */
.fv-mus-stage {
  position: fixed;
  inset: 0;
  z-index: 1200;
  display: grid;
  place-items: center;
  padding: clamp(10px, 2.4vw, 34px);
  color: var(--fv-gal-ink);
  font-family: var(--fv-gal-font);
}
.fv-mus-backdrop {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  background:
    radial-gradient(circle at 45% 40%, color-mix(in srgb, var(--fv-gal-backdrop) 76%, transparent), var(--fv-gal-backdrop));
  animation: fv-gal-fade 0.28s ease both;
  cursor: default;
}
.fv-mus-stage.is-closing .fv-mus-backdrop { opacity: 0; transition: opacity 0.3s ease; }
.fv-mus-panel {
  position: relative;
  z-index: 1;
  display: grid;
  width: min(100%, var(--fv-dialog-w, 1020px));
  height: min(100%, calc(var(--fv-dialog-w, 1020px) * 0.7));
  grid-template-columns: minmax(0, 1fr) clamp(320px, 36%, 420px);
  overflow: hidden;
  border-radius: var(--fv-mus-corner, 28px);
  background: var(--fv-gal-sunken);
  box-shadow: 0 34px 90px rgba(6, 10, 26, 0.46);
  transform-origin: bottom right;
  will-change: transform;
  contain: layout paint;
}
/* embedded: the same panel, in flow inside a host stage */
.fv-mus.is-embedded {
  position: static;
  right: auto;
  bottom: auto;
  z-index: auto;
  width: 100%;
  height: 100%;
  container-type: inline-size;
}
.fv-mus-stage.is-embedded {
  position: static;
  inset: auto;
  display: block;
  height: 100%;
  padding: 0;
}
.fv-mus.is-embedded .fv-mus-panel {
  width: 100%;
  height: 100%;
  grid-template-columns: 1fr;
  grid-template-rows: minmax(0, 1fr) minmax(0, 46%);
  border-radius: 14px;
  box-shadow: 0 18px 42px -26px rgba(6, 10, 26, 0.55);
}
.fv-mus.is-embedded .fv-mus-side { border-top: 1px solid var(--fv-gal-line); border-left: 0; }
.fv-mus.is-embedded .fv-mus-art { gap: 12px; padding: clamp(16px, 2.2vw, 28px); }
/* The stage is shorter than the standalone art column, so the cover is sized
   to fit and kept square; the live line is redundant beside the lyric list. */
.fv-mus.is-embedded .fv-mus-cover-wrap { width: min(24vh, 210px, 48%); flex-shrink: 0; }
.fv-mus.is-embedded .fv-mus-live { display: none; }
.fv-mus.is-embedded .fv-mus-lyric-list { padding: 10px 0 14px; }

/* Wide stage: artwork beside the lyrics, like the standalone panel. */
@container (min-width: 600px) {
  .fv-mus.is-embedded .fv-mus-panel {
    grid-template-columns: minmax(0, 1fr) clamp(290px, 44%, 380px);
    grid-template-rows: minmax(0, 1fr);
  }
  .fv-mus.is-embedded .fv-mus-side { border-top: 0; border-left: 1px solid var(--fv-gal-line); }
  .fv-mus.is-embedded .fv-mus-cover-wrap { width: min(38vh, 240px, 70%); }
  .fv-mus.is-embedded .fv-mus-live { display: block; }
}

/* Narrow stage: a compact now-playing row above a full-height lyric list. */
@container (max-width: 599px) {
  .fv-mus.is-embedded .fv-mus-panel { grid-template-rows: auto minmax(0, 1fr); }
  .fv-mus.is-embedded .fv-mus-art {
    flex-direction: row;
    align-items: center;
    justify-content: flex-start;
    gap: 14px;
    padding: 14px 16px;
  }
  .fv-mus.is-embedded .fv-mus-cover-wrap { width: 84px; flex: 0 0 auto; }
  .fv-mus.is-embedded .fv-mus-now { max-width: none; padding: 0; text-align: left; }
  .fv-mus.is-embedded .fv-mus-now h2 { font-size: 1.05rem; }
  .fv-mus.is-embedded .fv-mus-eq { display: none; }
}
.fv-mus-art {
  position: relative;
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: clamp(10px, 1.6vh, 18px);
  overflow: hidden;
  padding: clamp(20px, 3.4vw, 50px);
  color: #eef1ff;
  background:
    radial-gradient(circle at 26% 18%, rgba(123, 142, 255, 0.5), transparent 42%),
    radial-gradient(circle at 78% 86%, rgba(88, 86, 214, 0.28), transparent 50%),
    linear-gradient(150deg, #263159, #151c38 58%, #0d1226);
}
.fv-mus-art::before {
  content: "";
  position: absolute;
  inset: 0;
  background-image: radial-gradient(rgba(255, 255, 255, 0.14) 0.7px, transparent 0.7px);
  background-size: 22px 22px;
  opacity: 0.35;
  pointer-events: none;
}
.fv-mus-cover-wrap { position: relative; width: min(40vh, 380px, 72%); aspect-ratio: 1; flex-shrink: 1; min-height: 0; }
.fv-mus-cover-big {
  position: absolute;
  inset: 7%;
  display: grid;
  overflow: hidden;
  place-items: center;
  border-radius: 50%;
  background: radial-gradient(circle at 32% 24%, #8e9df4, #4d5dc7 54%, #232c5b);
  color: #dfe5ff;
  box-shadow: 0 30px 60px -26px rgba(0, 0, 0, 0.8), inset 0 0 0 1px rgba(255, 255, 255, 0.18);
}
.fv-mus-cover-big img { display: block; width: 100%; height: 100%; object-fit: cover; }
.fv-mus-cover-big.is-spinning { animation: fv-mus-spin 20s linear infinite; }
.fv-mus-cover-wrap .fv-mus-ring { inset: 0; width: 100%; height: 100%; }
.fv-mus-cover-wrap .fv-mus-ring .is-track { stroke: rgba(255, 255, 255, 0.16); }
.fv-mus-cover-wrap .fv-mus-ring .is-value { stroke: #aab7ff; }
.fv-mus-now { position: relative; z-index: 1; max-width: min(100%, 520px); padding: 0 10px; text-align: center; }
.fv-mus-badge { color: #aab7ff; font-size: 10px; font-weight: 700; letter-spacing: 0.15em; }
.fv-mus-now h2 {
  margin: 5px 0 0;
  color: #eef1ff;
  font-size: clamp(1.05rem, 1.8vw, 1.42rem);
  font-weight: 650;
  letter-spacing: -0.02em;
  line-height: 1.35;
}
.fv-mus-now p { margin: 5px 0 0; color: rgba(226, 232, 255, 0.64); font-size: 0.76rem; line-height: 1.55; }
.fv-mus-eq { display: flex; height: 18px; align-items: flex-end; gap: 3px; opacity: 0.45; transition: opacity 0.25s; }
.fv-mus-eq.is-active { opacity: 1; }
.fv-mus-eq span { width: 3px; height: 5px; border-radius: 2px; background: #aab7ff; }
.fv-mus-eq.is-active span { animation: fv-mus-eq 0.9s ease-in-out infinite alternate; }
.fv-mus-eq span:nth-child(2) { animation-delay: 0.12s; }
.fv-mus-eq span:nth-child(3) { animation-delay: 0.24s; }
.fv-mus-eq span:nth-child(4) { animation-delay: 0.06s; }
.fv-mus-eq span:nth-child(5) { animation-delay: 0.3s; }
.fv-mus-eq span:nth-child(6) { animation-delay: 0.18s; }
@keyframes fv-mus-eq { from { height: 5px; } to { height: 17px; } }
.fv-mus-live { position: relative; z-index: 1; max-width: min(100%, 560px); color: rgba(238, 241, 255, 0.78); font-size: 0.8rem; text-align: center; }

.fv-mus-side {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  border-left: 1px solid var(--fv-gal-line);
  background: var(--fv-gal-surface);
}
.fv-mus-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 20px 20px 16px;
  border-bottom: 1px solid var(--fv-gal-line);
}
.fv-mus-kicker { display: block; color: var(--fv-gal-muted); font-size: 10px; font-weight: 600; letter-spacing: 0.09em; text-transform: uppercase; }
.fv-mus-title {
  display: block;
  margin-top: 4px;
  overflow: hidden;
  color: var(--fv-gal-ink);
  font-size: 1rem;
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.fv-mus-head-actions { display: flex; flex: 0 0 auto; gap: 6px; }
.fv-mus-head-actions button {
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  border-radius: 50%;
  background: var(--fv-gal-raise);
  color: var(--fv-gal-muted);
  transition: background 0.2s, color 0.2s;
}
.fv-mus-head-actions button:hover { background: color-mix(in srgb, var(--fv-gal-ink) 13%, transparent); color: var(--fv-gal-ink); }
.fv-mus-head-actions button.is-danger:hover { background: #fbeeee; color: #b4565d; }
.fv-mus-lyrics { flex: 1; min-height: 0; overflow-y: auto; padding: 14px 20px; scroll-behavior: smooth; }
/* Vertical-only breathing room around the active lyric. Percentage padding
   would resolve against the list's width, which balloons when the panel is
   stacked in a wide stage. */
.fv-mus-lyric-list { display: flex; flex-direction: column; gap: 2px; padding: clamp(18px, 9vh, 84px) 0 clamp(22px, 11vh, 104px); }
.fv-mus-lyric {
  display: flex;
  align-items: baseline;
  gap: 12px;
  padding: 7px 10px;
  border-radius: 10px;
  color: var(--fv-gal-muted);
  cursor: pointer;
  text-align: left;
  transition: background 0.2s, color 0.2s;
}
.fv-mus-lyric:hover { background: var(--fv-gal-raise); color: var(--fv-gal-ink); }
.fv-mus-lyric.is-active { background: color-mix(in srgb, var(--fv-gal-accent) 13%, transparent); color: var(--fv-gal-ink); }
.fv-mus-lyric.is-active .fv-mus-lyric-text { font-weight: 650; }
.fv-mus-lyric-time { flex: 0 0 38px; color: var(--fv-gal-muted); font-family: var(--font-mono, ui-monospace, monospace); font-size: 10.5px; }
.fv-mus-lyric-text { font-size: 0.84rem; line-height: 1.6; }
.fv-mus-empty {
  display: flex;
  min-height: 100%;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: var(--fv-gal-muted);
  font-size: 0.8rem;
  text-align: center;
}
.fv-mus-foot {
  padding: 12px 20px 18px;
  border-top: 1px solid var(--fv-gal-line);
}
.fv-mus-progress { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
.fv-mus-progress span { flex: 0 0 auto; color: var(--fv-gal-muted); font-family: var(--font-mono, ui-monospace, monospace); font-size: 10.5px; }
.fv-mus-controls { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.fv-mus-controls-side { display: flex; min-width: 96px; align-items: center; gap: 4px; }
.fv-mus-controls-side.is-right { justify-content: flex-end; }
.fv-mus-controls-side button { display: grid; width: 34px; height: 34px; place-items: center; border-radius: 50%; color: var(--fv-gal-muted); transition: background 0.2s, color 0.2s; }
.fv-mus-controls-side button:hover { background: var(--fv-gal-raise); color: var(--fv-gal-ink); }
.fv-mus-center { display: flex; align-items: center; gap: 12px; }
.fv-mus-jump { display: grid; width: 34px; height: 34px; place-items: center; border-radius: 50%; color: var(--fv-gal-muted); transition: background 0.2s, color 0.2s; }
.fv-mus-jump:hover { background: var(--fv-gal-raise); color: var(--fv-gal-ink); }
.fv-mus-play {
  display: grid;
  width: 52px;
  height: 52px;
  place-items: center;
  border-radius: 50%;
  background: linear-gradient(135deg, #2b3660, #141b36);
  color: #fff;
  box-shadow: 0 16px 30px -18px rgba(20, 27, 55, 0.8);
  transition: transform 0.2s, box-shadow 0.2s;
}
.fv-mus-play:hover { transform: translateY(-1px); box-shadow: 0 20px 36px -18px rgba(20, 27, 55, 0.9); }
.fv-mus-speed { color: var(--fv-gal-muted); font-size: 11px; font-weight: 700; }

/* ══ range slider shared by music and video ═════════════════════════════ */
.fv-mus-slider,
.fv-vid-slider {
  width: 100%;
  height: 4px;
  margin: 0;
  border-radius: 999px;
  appearance: none;
  -webkit-appearance: none;
  background: color-mix(in srgb, var(--fv-gal-ink) 16%, transparent);
  cursor: pointer;
}
.fv-mus-slider::-webkit-slider-thumb,
.fv-vid-slider::-webkit-slider-thumb {
  width: 12px;
  height: 12px;
  border: 0;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 4px rgba(10, 14, 30, 0.35);
  appearance: none;
  -webkit-appearance: none;
}
.fv-mus-slider::-moz-range-thumb,
.fv-vid-slider::-moz-range-thumb { width: 12px; height: 12px; border: 0; border-radius: 50%; background: #fff; }

/* ══ video: the window and the theater ═════════════════════════════════ */
.fv-vid {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 1160;
  width: min(330px, calc(100vw - 32px));
  color: #fff;
  font-family: var(--fv-gal-font);
}
/* embedded: the same frame, in flow inside a host stage */
.fv-vid.is-embedded {
  position: relative;
  inset: auto;
  z-index: auto;
  width: 100%;
  filter: none;
}
.fv-vid.is-embedded .fv-vid-frame {
  border-radius: 14px;
  box-shadow: 0 24px 60px -34px rgba(8, 12, 30, 0.6);
  transform-origin: center;
}
.fv-vid-frame {
  position: relative;
  display: flex;
  width: 100%;
  flex-direction: column;
  overflow: hidden;
  border-radius: var(--fv-vid-corner, 18px);
  background: #0b0912;
  box-shadow: 0 22px 44px rgba(8, 12, 30, 0.42);
  transform-origin: bottom right;
  will-change: transform;
  contain: layout paint;
}
.fv-vid-header {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 11px;
  background: linear-gradient(to bottom, rgba(8, 6, 16, 0.88), rgba(8, 6, 16, 0));
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.22s;
}
.fv-vid-header.is-visible,
.fv-vid.is-theater .fv-vid-header { opacity: 1; pointer-events: auto; }
.fv-vid-title { display: flex; min-width: 0; align-items: center; gap: 8px; }
.fv-vid-badge {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.16);
  color: #dfe5ff;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.03em;
  backdrop-filter: blur(6px);
}
.fv-vid-name { overflow: hidden; color: #f2f4ff; font-size: 11.5px; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
.fv-vid-actions { display: flex; flex: 0 0 auto; align-items: center; gap: 4px; }
.fv-vid-icon-btn {
  display: grid;
  width: 28px;
  height: 28px;
  place-items: center;
  border-radius: 8px;
  color: #dbe1ff;
  transition: background 0.2s, color 0.2s;
}
.fv-vid-icon-btn:hover { background: rgba(255, 255, 255, 0.14); color: #fff; }
.fv-vid-icon-btn.is-danger:hover { background: rgba(180, 86, 93, 0.35); }
.fv-vid-stage {
  position: relative;
  display: flex;
  aspect-ratio: 16 / 10;
  width: 100%;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background: #07060c;
  cursor: pointer;
}
.fv-vid-el { display: block; width: 100%; height: 100%; object-fit: cover; }
.fv-vid-pause {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  pointer-events: none;
}
.fv-vid-pause span {
  display: grid;
  width: 52px;
  height: 52px;
  place-items: center;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.9);
  color: #1c2240;
  box-shadow: 0 12px 26px rgba(4, 8, 22, 0.4), 0 0 0 10px rgba(255, 255, 255, 0.14);
}
.fv-vid-controls {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 3;
  padding: 20px 11px 9px;
  background: linear-gradient(to top, rgba(8, 6, 16, 0.92), rgba(8, 6, 16, 0));
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.22s;
}
.fv-vid-controls.is-visible,
.fv-vid.is-theater .fv-vid-controls { opacity: 1; pointer-events: auto; }
.fv-vid-progress { margin-bottom: 6px; }
.fv-vid-slider { background: linear-gradient(to right, #fff var(--fv-vid-progress, 0%), rgba(255, 255, 255, 0.26) var(--fv-vid-progress, 0%)); }
.fv-vid-buttons { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.fv-vid-buttons-left,
.fv-vid-buttons-right { display: flex; align-items: center; gap: 6px; }
.fv-vid-btn { display: grid; width: 28px; height: 28px; place-items: center; border-radius: 50%; color: #e6eaff; transition: background 0.2s, color 0.2s; }
.fv-vid-btn:hover { background: rgba(255, 255, 255, 0.16); color: #fff; }
.fv-vid-time { color: rgba(235, 239, 255, 0.8); font-family: var(--font-mono, ui-monospace, monospace); font-size: 10.5px; }
.fv-vid-backdrop {
  position: fixed;
  inset: 0;
  display: none;
  background: radial-gradient(circle at 50% 45%, rgba(6, 8, 18, 0.5), rgba(6, 8, 18, 0.68));
  animation: fv-gal-fade 0.26s ease both;
  cursor: default;
}
.fv-vid.is-theater {
  inset: 0;
  right: 0;
  bottom: 0;
  display: grid;
  width: auto;
  place-items: center;
  padding: clamp(12px, 3vw, 40px);
  background: transparent;
  filter: none;
}
.fv-vid.is-theater .fv-vid-backdrop { display: block; }
.fv-vid.is-theater .fv-vid-frame {
  z-index: 1;
  width: min(94vw, var(--fv-dialog-w, 1020px));
  height: min(72vh, calc(var(--fv-dialog-w, 1020px) * 0.5926));
  max-height: 100%;
  border-radius: var(--fv-vid-corner, 18px);
  box-shadow: 0 40px 120px rgba(0, 0, 0, 0.62);
}
.fv-vid.is-theater .fv-vid-stage { flex: 1; min-height: 0; aspect-ratio: auto; cursor: default; }
.fv-vid.is-theater .fv-vid-el { object-fit: contain; }
.fv-vid.is-theater .fv-vid-header { padding: 12px 14px; }
.fv-vid.is-theater .fv-vid-actions .fv-vid-icon-btn { width: 32px; height: 32px; }
.fv-vid.is-theater .fv-vid-controls { padding: 24px 16px 12px; }
.fv-vid.is-theater .fv-vid-slider { height: 4px; }

/* ══ small screens ═════════════════════════════════════════════════════ */
@media (max-width: 880px) {
  .fv-gal-panel,
  .fv-mus-panel { width: 100%; height: 100%; grid-template-columns: 1fr; grid-template-rows: minmax(0, 1fr) minmax(0, 46%); }
  .fv-gal-stage { padding: 18px; }
  .fv-gal-side,
  .fv-mus-side { border-top: 1px solid var(--fv-gal-line); border-left: 0; }
  .fv-mus-art { padding: 18px; }
  .fv-mus-cover-wrap { width: min(30vh, 240px, 60%); }
  .fv-gal-stage-cover { width: min(220px, 30vh, 80%); }
  .fv-gal-panel { border-radius: 20px; }
  .fv-mus-panel { border-radius: 20px; }
}
@media (max-width: 560px) {
  .fv-mus { right: 14px; bottom: 14px; }
  .fv-vid { right: 12px; bottom: 12px; }
  .fv-vid.is-theater { padding: 8px; }
  .fv-gal-grid { columns: 1; }
  .fv-gal-caption { padding-bottom: 6px; }
}
@media (prefers-reduced-motion: reduce) {
  .fv-mus-cover.is-spinning,
  .fv-mus-cover-big.is-spinning { animation: none; }
  .fv-mus-eq.is-active span { animation: none; }
  .fv-gal-card:hover .fv-gal-frame { transform: none; }
  .fv-gal-card:hover .fv-gal-media > img { transform: none; }
}
`

let injected = false

export function ensureGalleryStyles(): void {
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
