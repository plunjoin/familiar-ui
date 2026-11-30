import InputFieldRoot from './InputField.vue'

/** Eleven ways to type — a floating label, a password meter, a one-time
 *  code, tags, an AI autocomplete, a prompt bar, a command bar, an email
 *  field with its error, an invite field whose chips become faces, a
 *  rolling counter and a search lens. One component, one v-model, one
 *  palette; pick with `variant`. */
export const InputField = InputFieldRoot

export type {
  InputChange,
  InputFieldProps,
  InputInvite,
  InputPalette,
  InputSubmit,
  InputVariant,
  InputVerify,
} from './types'

export { ensureInputStyles } from './styles'
