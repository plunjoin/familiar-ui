import SearchFieldRoot from './SearchField.vue'
import CheckboxGroupRoot from './CheckboxGroup.vue'
import ButtonGroupRoot from './ButtonGroup.vue'
import ActionButtonRoot from './ActionButton.vue'

/** A search input with a leading magnifier and an optional loading slot. */
export const SearchField = SearchFieldRoot

/** A checkbox grid bound to an array of values. */
export const CheckboxGroup = CheckboxGroupRoot

/** A semantic group for a row of action buttons. */
export const ButtonGroup = ButtonGroupRoot

/** One button, five dressings, with its icon and label on one centre line. */
export const ActionButton = ActionButtonRoot

export { ensureFormControlsStyles } from './styles'
export type {
  ActionButtonProps,
  ActionButtonSize,
  ActionButtonVariant,
  ButtonGroupProps,
  CheckboxGroupOption,
  CheckboxGroupProps,
  SearchFieldProps,
} from './types'
