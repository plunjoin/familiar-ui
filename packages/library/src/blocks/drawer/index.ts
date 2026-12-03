import DrawerRoot from './Drawer.vue'

/** A side panel on the native `<dialog>` element. Mount it open; the caller
 *  closes it by unmounting after handling `close`.
 *
 *  ```
 *  <Drawer v-if="open" labelled-by="edit-title" @close="open = false">
 *    <h2 id="edit-title">Edit</h2>
 *  </Drawer>
 *  ```
 */
export const Drawer = DrawerRoot

export { ensureDrawerStyles } from './styles'
export type { DrawerClose, DrawerProps } from './types'
