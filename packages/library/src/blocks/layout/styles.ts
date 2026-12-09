/* ══ Layout primitives styles ═════════════════════════════════════════════
 * Shared, singleton styles for the layout blocks. Following the library
 * convention, CSS is injected once on first use instead of relying on a
 * global stylesheet import.
 */
let injected = false

export function ensureLayoutStyles(): void {
  if (injected || typeof document === 'undefined') return
  injected = true

  const style = document.createElement('style')
  style.dataset.fvLayoutStyles = 'true'
  style.textContent = `
.fv-masonry {
  --fv-layout-cols: 3;
  --fv-layout-gap: 16px;
  display: grid;
  grid-template-columns: repeat(var(--fv-layout-cols), minmax(0, 1fr));
  gap: var(--fv-layout-gap);
  align-items: start;
  width: 100%;
}
.fv-masonry-column {
  display: flex;
  flex-direction: column;
  gap: var(--fv-layout-gap);
  min-width: 0;
}
.fv-masonry-column > * {
  min-width: 0;
}
.fv-skeleton {
  display: block;
  overflow: hidden;
}
.fv-skeleton-media,
.fv-skeleton-line {
  display: block;
  border-radius: 14px;
  background: linear-gradient(90deg, #ebe6de 25%, #f4f1eb 50%, #ebe6de 75%);
  background-size: 240% 100%;
  animation: fv-layout-shimmer 1.5s linear infinite;
}
.fv-skeleton-media {
  width: 100%;
  aspect-ratio: var(--fv-skeleton-ratio, 4 / 5);
}
.fv-skeleton-line {
  height: 12px;
  margin-top: 10px;
  border-radius: 999px;
}
.fv-skeleton-line + .fv-skeleton-line {
  width: 62%;
  margin-top: 7px;
}
@keyframes fv-layout-shimmer {
  from { background-position: 100% 0; }
  to { background-position: -140% 0; }
}
@media (prefers-reduced-motion: reduce) {
  .fv-skeleton-media,
  .fv-skeleton-line {
    animation: none;
  }
}
.fv-pill-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.fv-pill-group--start { justify-content: flex-start; }
.fv-pill-group--center { justify-content: center; text-align: center; }
.fv-pill-group--end { justify-content: flex-end; }
.fv-chat-message {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  min-width: 0;
}
.fv-chat-message.is-mine {
  flex-direction: row-reverse;
}
.fv-chat-message-main {
  flex: 1 1 auto;
  min-width: 0;
}
.fv-chat-message.is-mine .fv-chat-message-main {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  text-align: right;
}
.fv-chat-message-avatar {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 999px;
  background: var(--fv-chat-avatar-bg, #eef1f8);
  color: var(--fv-chat-avatar-ink, #2f3a56);
  font-size: 13px;
  font-weight: 700;
}
.fv-chat-message-name {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 8px;
  margin-bottom: 5px;
  color: var(--text-secondary, #6b7280);
  font-size: 12px;
}
.fv-chat-message-name strong {
  color: var(--text-primary, #17181a);
  font-size: 13px;
  font-weight: 600;
}
.fv-safe-image {
  display: block;
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}
.fv-safe-image img {
  display: block;
  width: 100%;
  height: 100%;
}
.fv-safe-image.is-cover img {
  object-fit: cover;
}
.fv-safe-image.is-contain img {
  object-fit: contain;
}
.fv-safe-image-fallback {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  min-height: 44px;
  color: var(--text-tertiary, #9ca3af);
  background: var(--bg-subtle, #f5f6f8);
}
.fv-safe-image-fallback svg {
  width: 32%;
  height: 32%;
  max-width: 36px;
  max-height: 36px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.fv-dialog-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--fv-dialog-footer-gap, 8px);
  padding: var(--fv-dialog-footer-padding, 16px 20px);
  border-top: 1px solid var(--fv-dialog-footer-line, var(--border-subtle, #e5e7eb));
  background: var(--fv-dialog-footer-bg, var(--bg-subtle, #f8fafc));
  border-radius: var(--fv-dialog-footer-radius, 0 0 22px 22px);
}
.fv-dialog-footer--start { justify-content: flex-start; }
.fv-dialog-footer--center { justify-content: center; }
.fv-dialog-footer--end { justify-content: flex-end; }
`

  document.head.appendChild(style)
}
