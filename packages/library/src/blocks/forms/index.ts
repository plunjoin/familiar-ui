import SearchFieldRoot from './SearchField.vue'
import CheckboxGroupRoot from './CheckboxGroup.vue'
import ButtonGroupRoot from './ButtonGroup.vue'

/** A search input with a leading magnifier and an optional loading slot. */
export const SearchField = SearchFieldRoot

/** A checkbox grid bound to an array of values. */
export const CheckboxGroup = CheckboxGroupRoot

/** A semantic group for a row of action buttons. */
export const ButtonGroup = ButtonGroupRoot

export { ensureFormControlsStyles } from './styles'
export type {
  ButtonGroupProps,
  CheckboxGroupOption,
  CheckboxGroupProps,
  SearchFieldProps,
} from './types'
