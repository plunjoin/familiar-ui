/** Singleton CSS injection for the dialog family. The package has no
 *  stylesheet subpath, so importing the component installs its sheet once. */
const STYLE_ID = 'familiar-vue-dialog-styles'

const CSS = /* css */ `
/* ══ Dialog ══════════════════════════════════════════════════════════════
   A modal <dialog>. The box is only a surface: width, padding and the
   contents belong to the caller. The backdrop and the open/close motion
   are the component's. */
.fv-dlg {
  --dlg-ink: #17181a;
  --dlg-slab: #ffffff;
  --dlg-font: var(--font-ui, var(--font-sans, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif));
  margin: auto;
  padding: 0;
  border: 0;
  border-radius: 20px;
  color: var(--dlg-ink);
  background: var(--dlg-slab);
  width: min(480px, calc(100vw - 32px));
  max-height: calc(100dvh - 40px);
  overflow: auto;
  font-family: var(--dlg-font);
  box-shadow: 0 28px 70px -28px rgba(23, 24, 26, 0.45);
}
.fv-dlg[data-theme="dark"] {
  --dlg-ink: #f4f3f1;
  --dlg-slab: #262626;
}
.fv-dlg::backdrop {
  background: rgba(23, 24, 26, 0.42);
}
.fv-dlg[open] {
  animation: fv-dlg-in 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}
.fv-dlg *, .fv-dlg *::before, .fv-dlg *::after { box-sizing: border-box; }
@keyframes fv-dlg-in {
  from { opacity: 0; transform: translateY(8px) scale(0.985); }
}
@media (prefers-reduced-motion: reduce) {
  .fv-dlg[open] { animation: none; }
}
`

let injected = false

export function ensureDialogStyles(): void {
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
