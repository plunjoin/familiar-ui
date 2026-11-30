import type { Component } from 'vue'

/** Select — a combobox button with a listbox that floats over the page.
 *
 *  The list opens above or below the button, whichever side has room, and
 *  teleports into the open `<dialog>` it lives in so it is not trapped behind
 *  the dialog's top layer. Arrow keys, Home, End, Enter, Space and a short
 *  typeahead all move through the options; Escape closes the list and gives
 *  the focus back to the button.
 */

/** The class name of each part. Every field is optional. */
export interface SelectClasses {
  root?: string
  trigger?: string
  value?: string
  chevron?: string
  menu?: string
  option?: string
  optionIcon?: string
  optionLabel?: string
  check?: string
}

/** One option. `value` is what v-model holds; `label` is what is shown. */
export interface SelectOption {
  value: string
  label: string
  /** Plain text the typeahead matches against. Defaults to `label`. */
  text?: string
  disabled?: boolean
  /** A component rendered before the label. */
  icon?: Component
}

export interface SelectProps {
  /** The selected option's `value`. */
  modelValue: string
  options: SelectOption[]
  /** Accessible name of the combobox, when no visible label exists. */
  ariaLabel?: string
  /** Id of the visible label that names the combobox. */
  ariaLabelledby?: string
  /** Shown when no option matches `modelValue`. */
  placeholder?: string
  /** Extra class names on the trigger button. */
  className?: string
  /** Extra class names on the floating list. */
  menuClassName?: string
  /**
   * Replaces the built-in class names, one part at a time. A host that already
   * styles `sel`, `sel-trigger` and the rest can pass those names and keep its
   * own stylesheet; anything left out keeps the `fv-sel*` default.
   */
  classes?: SelectClasses
  disabled?: boolean
  /** Native tooltip on the trigger, for a truncated value. */
  title?: string
  /** Tallest the list may grow, in px. Default 320. */
  maxHeight?: number
}
