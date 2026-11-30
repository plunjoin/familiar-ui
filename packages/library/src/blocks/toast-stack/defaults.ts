import type { ToastStackItem } from './types'

/** The source block's five-toast pool. The first three are the ones on
 *  screen; the rest rise in at the front as toasts are dismissed.
 *
 *  It is deliberately mixed: an error that can be retried, an info, two
 *  successes and a warning, so the four status colours are all reachable
 *  without changing any data. */
export const defaultToastPool: ToastStackItem[] = [
  {
    kind: 'error',
    title: 'Payment declined',
    body: 'Try another card.',
    action: 'Retry',
    resolve: {
      kind: 'success',
      title: 'Payment complete',
      body: 'Your card was charged.',
      action: undefined,
    },
  },
  { kind: 'info', title: 'Kai joined your bench', body: 'They can comment and copy.' },
  { kind: 'success', title: 'brand-kit.zip uploaded', body: 'Saved to Launch week.' },
  { kind: 'warning', title: 'Storage is 92% full', body: 'Exports pause at the limit.' },
  { kind: 'success', title: 'Block saved', body: 'Swipe deck is in Favourites.' },
]

/** The three toasts on screen at mount, front first. */
export const defaultToasts: ToastStackItem[] = defaultToastPool.slice(0, 3)
