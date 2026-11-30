import ToastStackRoot from './ToastStack.vue'

export const ToastStack = ToastStackRoot

export { defaultToastPool, defaultToasts } from './defaults'
export type {
  ToastKind,
  ToastStackAction,
  ToastStackDismiss,
  ToastStackItem,
  ToastStackPalette,
  ToastStackProps,
} from './types'
