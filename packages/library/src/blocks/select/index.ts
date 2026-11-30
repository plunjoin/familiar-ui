import SelectRoot from './Select.vue'

/** A combobox: a button that opens a floating listbox. Arrow keys, Home,
 *  End and a short typeahead move through the options; the list opens above
 *  the button when there is no room below, and into the open dialog that
 *  contains the button.
 *
 *  ```
 *  <Select v-model="voice" :options="voices" aria-label="Voice" />
 *  ```
 */
export const Select = SelectRoot

export { ensureSelectStyles } from './styles'
export type { SelectClasses, SelectOption, SelectProps } from './types'
