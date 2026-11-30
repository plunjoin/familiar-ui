import { shallowRef, type Component } from 'vue'
import CatalogView from './views/CatalogView.vue'

type RouteName = 'catalog' | 'guide' | 'component'
type Query = Record<string, string>

export interface RouteState {
  name: RouteName
  path: string
  params: Record<string, string>
  query: Query
}

function readHash(): { path: string; query: Query } {
  const raw = window.location.hash.replace(/^#/, '') || '/'
  const [path, search = ''] = raw.split('?')
  const query: Query = {}
  for (const [key, value] of new URLSearchParams(search)) query[key] = value
  return { path: path.startsWith('/') ? path : `/${path}`, query }
}

function resolve(state: { path: string; query: Query }): RouteState {
  if (state.path === '/guide') return { name: 'guide', ...state, params: {} }
  const match = /^\/components\/([^/?]+)$/.exec(state.path)
  if (match) return { name: 'component', ...state, params: { slug: decodeURIComponent(match[1]) } }
  return { name: 'catalog', path: '/', query: state.query, params: {} }
}

const initial = resolve(readHash())
export const route = shallowRef<RouteState>(initial)
export const currentView = shallowRef<Component>(CatalogView)
const componentCache = new Map<RouteName, Promise<Component>>()

function load(name: RouteName): Promise<Component> {
  if (name === 'catalog') return Promise.resolve(CatalogView)
  let pending = componentCache.get(name)
  if (!pending) {
    pending = name === 'guide'
      ? import('./views/GuideView.vue').then((module) => module.default as Component)
      : import('./views/ComponentView.vue').then((module) => module.default as Component)
    componentCache.set(name, pending)
  }
  return pending
}

function focusMain() {
  requestAnimationFrame(() => {
    document.getElementById('main')?.focus({ preventScroll: true })
  })
}

function setTitle() {
  const current = route.value
  const name = current.name === 'component'
    ? (current.params.slug ?? 'component').split('-').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ')
    : current.name === 'guide' ? 'Guide' : 'Components'
  document.title = `${name.charAt(0).toUpperCase()}${name.slice(1)} · Familiar Vue`
  focusMain()
}

function commit(next: RouteState) {
  route.value = next
  load(next.name).then((view) => {
    if (route.value.path !== next.path) return
    currentView.value = view
    setTitle()
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'auto' }))
  })
}

function sync(event?: HashChangeEvent) {
  const raw = readHash()
  const next = resolve(raw)
  if (next.name === 'catalog' && raw.path !== '/') {
    window.location.replace('#/')
    return
  }
  if (event?.newURL.includes('?') && event.oldURL.split('?')[0] === event.newURL.split('?')[0]) {
    // A query-only update keeps the current view mounted and its controls alive.
    route.value = { ...route.value, query: next.query }
    return
  }
  if (route.value.path === next.path) {
    route.value = { ...route.value, query: next.query }
    return
  }
  commit(next)
}

if (initial.name !== 'catalog') {
  load(initial.name).then((view) => {
    currentView.value = view
    setTitle()
  })
} else {
  focusMain()
}
window.addEventListener('hashchange', sync)

export function navigate(to: string, replace = false) {
  const target = to.startsWith('#') ? to : `#${to}`
  if (window.location.hash === target) {
    sync()
    return
  }
  if (replace) window.location.replace(target)
  else window.location.hash = target
}
