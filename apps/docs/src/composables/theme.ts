import { nextTick, ref } from 'vue'
import { revealTheme } from 'familiar-vue/theme-reveal'

export type Theme = 'dark' | 'light'
const STORAGE_KEY = 'familiar-vue-theme'
const REVEAL_DURATION = 480
const REVEAL_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)'
export const theme = ref<Theme>('dark')

function apply(next: Theme) {
  theme.value = next
  document.documentElement.dataset.theme = next
}

export function applyThemePreference() {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved === 'dark' || saved === 'light') {
    apply(saved)
    return
  }
  apply(window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark')
}

export function toggleTheme(event?: MouseEvent) {
  const next: Theme = theme.value === 'dark' ? 'light' : 'dark'
  const commit = async () => {
    apply(next)
    localStorage.setItem(STORAGE_KEY, next)
    // Let Vue paint the new icon/label into the incoming snapshot.
    await nextTick()
  }

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    void commit()
    return
  }

  // Grow the new theme from the centre of whatever the user clicked.
  const source = event?.currentTarget instanceof HTMLElement ? event.currentTarget : null
  const rect = source?.getBoundingClientRect()
  const point = rect
    ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
    : { x: window.innerWidth / 2, y: 0 }

  revealTheme({
    geometry: { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight },
    origin: 'pointer',
    point,
    duration: REVEAL_DURATION,
    easing: REVEAL_EASING,
    direction: 'expand',
    name: 'root',
    apply: commit,
  })
}
