import type { NavigationItem, NavigationMode } from './types'

const ICON_ITEMS: NavigationItem[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'search', label: 'Search', icon: 'search' },
  { id: 'files', label: 'Files', icon: 'folder' },
  { id: 'saved', label: 'Saved', icon: 'bookmark' },
  { id: 'you', label: 'You', icon: 'user' },
]

const EXPAND_ITEMS: NavigationItem[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'search', label: 'Search', icon: 'search' },
  { id: 'inbox', label: 'Inbox', icon: 'inbox' },
  { id: 'saved', label: 'Saved', icon: 'bookmark' },
]

const JELLY_ITEMS: NavigationItem[] = ['0.5×', '1×', '1.25×', '1.5×', '2×'].map((speed) => ({
  id: speed,
  label: speed,
}))

/** Each mode ships with the set its source block was tuned for. */
export function defaultNavigationItems(mode: NavigationMode): NavigationItem[] {
  const source = mode === 'jelly'
    ? JELLY_ITEMS
    : mode === 'expand'
      ? EXPAND_ITEMS
      : ICON_ITEMS
  return source.map((item) => ({ ...item }))
}
