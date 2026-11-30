import { defineComponent, h, normalizeClass, reactive, watch } from 'vue'
import { currentView, navigate, route } from './router'

type Query = Record<string, string>

const state = reactive({
  name: route.value.name,
  path: route.value.path,
  params: { ...route.value.params },
  query: { ...route.value.query },
})

watch(route, (value) => {
  state.name = value.name
  state.path = value.path
  state.params = { ...value.params }
  state.query = { ...value.query }
}, { deep: true, immediate: true })

export function useRoute() {
  return state
}

export function useRouter() {
  return {
    push(to: string) {
      navigate(to)
    },
    replace(location: { query?: Query }) {
      if (!location.query) return
      const params = new URLSearchParams(location.query)
      const target = `${route.value.path}?${params.toString()}`
      navigate(target, true)
    },
  }
}

function callHandlers(value: unknown, event: MouseEvent) {
  if (typeof value === 'function') (value as (event: MouseEvent) => void)(event)
  else if (Array.isArray(value)) value.forEach((handler) => callHandlers(handler, event))
}

export const RouterLink = defineComponent({
  name: 'RouterLink',
  props: {
    to: { type: String, required: true },
    activeClass: { type: String, default: '' },
    exactActiveClass: { type: String, default: '' },
  },
  setup(props, { slots, attrs }) {
    return () => {
      const active = props.to === '/' ? state.path === '/' : state.path.startsWith(props.to)
      const classes = normalizeClass([
        attrs.class,
        active ? props.activeClass : '',
        active ? props.exactActiveClass : '',
      ])
      const originalClick = attrs.onClick
      const anchorAttrs = { ...attrs }
      delete anchorAttrs.onClick
      return h('a', {
        ...anchorAttrs,
        class: classes || undefined,
        href: `#${props.to}`,
        onClick: (event: MouseEvent) => {
          callHandlers(originalClick, event)
          if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
          event.preventDefault()
          navigate(props.to)
        },
      }, slots.default?.())
    }
  },
})

export const RouterView = defineComponent({
  name: 'RouterView',
  setup() {
    return () => h(currentView.value)
  },
})
