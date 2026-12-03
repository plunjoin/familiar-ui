/** Singleton CSS injection for the drawer family. Importing the component
 *  installs the sheet once, the same way Dialog and Select do. */
const STYLE_ID = 'familiar-vue-drawer-styles'

const CSS = /* css */ `
.fv-drawer {
  position: fixed;
  inset: 0;
  width: 100vw;
  max-width: none;
  height: 100dvh;
  max-height: none;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--ink, #17181a);
  overflow: hidden;
}
.fv-drawer::backdrop {
  background: rgba(11, 12, 14, 0.52);
  backdrop-filter: blur(2px);
}
.fv-drawer[data-side='right'] .fv-drawer-panel,
.fv-drawer[data-side='left'] .fv-drawer-panel {
  position: absolute;
  top: 0;
  bottom: 0;
  width: min(460px, 100vw);
  max-width: 100%;
  overflow: auto;
  background: var(--slab, #fff);
  box-shadow: 0 24px 70px rgba(0, 0, 0, 0.24);
  animation: fv-drawer-slide-x 260ms cubic-bezier(0.22, 1, 0.36, 1) both;
}
.fv-drawer[data-side='right'] .fv-drawer-panel { right: 0; border-radius: 18px 0 0 18px; }
.fv-drawer[data-side='left'] .fv-drawer-panel { left: 0; border-radius: 0 18px 18px 0; animation-name: fv-drawer-slide-x-left; }
.fv-drawer[data-side='top'] .fv-drawer-panel,
.fv-drawer[data-side='bottom'] .fv-drawer-panel {
  position: absolute;
  left: 0;
  right: 0;
  width: 100%;
  max-height: min(78dvh, 720px);
  overflow: auto;
  background: var(--slab, #fff);
  box-shadow: 0 24px 70px rgba(0, 0, 0, 0.24);
  animation: fv-drawer-slide-y 260ms cubic-bezier(0.22, 1, 0.36, 1) both;
}
.fv-drawer[data-side='top'] .fv-drawer-panel { top: 0; border-radius: 0 0 18px 18px; }
.fv-drawer[data-side='bottom'] .fv-drawer-panel { bottom: 0; border-radius: 18px 18px 0 0; animation-name: fv-drawer-slide-y-bottom; }
@keyframes fv-drawer-slide-x { from { transform: translateX(18px); opacity: 0.7; } to { transform: translateX(0); opacity: 1; } }
@keyframes fv-drawer-slide-x-left { from { transform: translateX(-18px); opacity: 0.7; } to { transform: translateX(0); opacity: 1; } }
@keyframes fv-drawer-slide-y { from { transform: translateY(-18px); opacity: 0.7; } to { transform: translateY(0); opacity: 1; } }
@keyframes fv-drawer-slide-y-bottom { from { transform: translateY(18px); opacity: 0.7; } to { transform: translateY(0); opacity: 1; } }
@media (prefers-reduced-motion: reduce) {
  .fv-drawer .fv-drawer-panel { animation: none; }
}
`

let injected = false

/** Inject the drawer surface once. */
export function ensureDrawerStyles(): void {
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
