/** Shared, unstyled-by-default form controls for host applications. */

import type { Component } from 'vue'

export interface SearchFieldProps {
  /** Search text. Use with `v-model`. */
  modelValue: string
  /** Native input type. Default `'search'`. */
  type?: 'search' | 'text'
  /** Placeholder shown in the input. */
  placeholder?: string
  /** Accessible name when no visible label exists. */
  ariaLabel?: string
  /** Disable the input. */
  disabled?: boolean
  /** Show the loading slot or the built-in spinner. */
  loading?: boolean
  /** Extra class names on the root label. */
  className?: string
  /** Extra class names on the input. */
  inputClassName?: string
  /** Marks the input with `data-dialog-focus` for host dialogs. */
  dialogFocus?: boolean
}

export interface CheckboxGroupOption {
  /** Value stored in `v-model`. */
  value: string
  /** Visible label. */
  label: string
  /** Disable just this option. */
  disabled?: boolean
}

export interface CheckboxGroupProps {
  /** Checked values. Use with `v-model`. */
  modelValue: string[]
  /** Options rendered as a checkbox grid. */
  options: CheckboxGroupOption[]
  /** Accessible name of the group. */
  ariaLabel?: string
  /** CSS grid column count. Default 2. */
  columns?: number
  /** Disable every option. */
  disabled?: boolean
  /** Extra class names on the group. */
  className?: string
  /** Extra class names on each option label. */
  optionClassName?: string
}

export interface ButtonGroupProps {
  /** Accessible name of the group. */
  ariaLabel?: string
  /** How buttons are laid out. Default `'end'`. */
  align?: 'start' | 'center' | 'end' | 'stretch'
  /** Extra class names on the group. */
  className?: string
  /** Slot for a host-defined class on each button. */
  buttonClassName?: string
}

/** How an action button is dressed. */
export type ActionButtonVariant = 'primary' | 'outline' | 'ghost' | 'text' | 'danger'

/** How tall an action button is. */
export type ActionButtonSize = 'small' | 'medium'

export interface ActionButtonProps {
  /** How the button is dressed. Default `'outline'`. */
  variant?: ActionButtonVariant
  /** How tall the button is. Default `'medium'`. */
  size?: ActionButtonSize
  /** Disable the button. */
  disabled?: boolean
  /** Button type. Ignored when `as` is not `'button'`. */
  type?: 'button' | 'submit' | 'reset'
  /** Element or component to render. Default `'button'`. */
  as?: string | Component
  /** Router target, for a link rendered as a component. */
  to?: string | Record<string, unknown>
  /** Href, for a link rendered as an anchor. */
  href?: string
  /** Accessible name when the button carries no visible label. */
  ariaLabel?: string
  /** Marks the button as carrying a state, such as an active filter. */
  active?: boolean
  /** Extra class names on the button. */
  className?: string
}
