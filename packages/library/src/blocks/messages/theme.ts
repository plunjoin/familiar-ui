import { onBeforeUnmount, onMounted, ref } from 'vue'

/** Light or dark, read the way MessageActions reads it: an explicit
 *  `data-theme` or `dark`/`light` class on the document wins, otherwise the
 *  system preference. The messages surfaces flip their tokens from it. */
export function usePageTheme() {
  const theme = ref<'light' | 'dark'>('light')
  let query: MediaQueryList | null = null
  let observer: MutationObserver | null = null

  function read() {
    if (typeof document === 'undefined') return
    const root = document.documentElement
    const explicit =
      root.dataset.theme ??
      (root.classList.contains('dark') ? 'dark' : root.classList.contains('light') ? 'light' : '')
    if (explicit === 'dark' || explicit === 'light') theme.value = explicit
    else theme.value = query?.matches ? 'dark' : 'light'
  }

  onMounted(() => {
    query = window.matchMedia?.('(prefers-color-scheme: dark)') ?? null
    query?.addEventListener?.('change', read)
    observer = new MutationObserver(read)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'class'],
    })
    read()
  })

  onBeforeUnmount(() => {
    query?.removeEventListener?.('change', read)
    observer?.disconnect()
  })

  return theme
}
