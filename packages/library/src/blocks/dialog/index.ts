import DialogRoot from './Dialog.vue'

/** A modal on the native `<dialog>` element. Mounting it opens it; the
 *  caller closes it by unmounting. Escape, the backdrop and the browser's
 *  cancel all emit `close` instead of removing the dialog themselves.
 *
 *  ```
 *  <Dialog v-if="open" labelled-by="rename-title" @close="open = false">
 *    <h2 id="rename-title">Rename</h2>
 *  </Dialog>
 *  ```
 */
export const Dialog = DialogRoot

export { ensureDialogStyles } from './styles'
export type { DialogClose, DialogProps } from './types'
