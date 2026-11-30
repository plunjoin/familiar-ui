<script setup lang="ts">
/* ══ Select — a combobox whose list floats over the page ═════════════════
 *
 * The trigger is a button. The list is a listbox, portalled so an ancestor
 * with overflow hidden cannot clip it, and portalled into the open <dialog>
 * when one contains the trigger: a dialog's top layer would otherwise paint
 * over anything attached to the body.
 *
 * ── THE LIST OPENS TOWARD THE ROOM ───────────────────────────────────────
 * Below the trigger when that side can hold the list, above it otherwise.
 * Scrolling or resizing the page remeasures; scrolling the list itself does
 * not, or the list would jump while the pointer is on it.
 */
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'
import { ensureSelectStyles } from './styles'
import type { SelectClasses, SelectOption, SelectProps } from './types'

defineOptions({ name: 'Select' })
ensureSelectStyles()

const props = withDefaults(defineProps<SelectProps>(), {
  ariaLabel: undefined,
  ariaLabelledby: undefined,
  placeholder: '',
  className: '',
  menuClassName: '',
  classes: () => ({}),
  disabled: false,
  title: undefined,
  maxHeight: 320,
})

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

type Placement = 'top' | 'bottom'
interface MenuPosition {
  top: number
  left: number
  width: number
  maxHeight: number
  placement: Placement
}

const MENU_GAP = 6
const VIEWPORT_PAD = 8

const triggerRef = ref<HTMLButtonElement | null>(null)
const menuRef = ref<HTMLDivElement | null>(null)
const open = ref(false)
const active = ref(-1)
const position = ref<MenuPosition | null>(null)
const portalHost = ref<HTMLElement | null>(null)
const typed = { text: '', at: 0 }

// useId keeps the SSR markup and the hydrated markup on the same ids. A
// random id would make aria-controls disagree between the two renders.
const instanceId = `fv-sel-${useId()}`
const listId = `${instanceId}-listbox`
const optionId = (index: number) => `${instanceId}-option-${index}`

const current = computed(() => props.options.find((option) => option.value === props.modelValue))

// A caller that already has a stylesheet names its own classes; the rest of
// the parts keep the defaults that ship with the component.
const DEFAULT_CLASSES: Required<SelectClasses> = {
  root: 'fv-sel',
  trigger: 'fv-sel-trigger',
  value: 'fv-sel-value',
  chevron: 'fv-sel-chevron',
  menu: 'fv-sel-menu',
  option: 'fv-sel-option',
  optionIcon: 'fv-sel-option-icon',
  optionLabel: 'fv-sel-option-label',
  check: 'fv-sel-check',
}
const part = computed(() => ({ ...DEFAULT_CLASSES, ...props.classes }))

const menuStyle = computed(() =>
  position.value
    ? {
        top: `${position.value.top}px`,
        left: `${position.value.left}px`,
        width: `${position.value.width}px`,
        maxHeight: `${position.value.maxHeight}px`,
      }
    : { top: '0px', left: '0px', visibility: 'hidden' as const },
)

function place() {
  const trigger = triggerRef.value
  if (!trigger) return
  const rect = trigger.getBoundingClientRect()
  const viewportWidth = window.innerWidth
  const viewportHeight = window.innerHeight
  if (rect.bottom < 0 || rect.top > viewportHeight) {
    open.value = false
    return
  }
  const width = Math.min(Math.max(rect.width, 200), Math.min(viewportWidth - VIEWPORT_PAD * 2, 360))
  const left = Math.max(VIEWPORT_PAD, Math.min(rect.left, viewportWidth - width - VIEWPORT_PAD))
  const wanted = Math.min(menuRef.value?.offsetHeight || props.maxHeight, props.maxHeight)
  const belowSpace = viewportHeight - rect.bottom - VIEWPORT_PAD
  const aboveSpace = rect.top - VIEWPORT_PAD
  const below = belowSpace >= wanted || belowSpace >= aboveSpace
  const available = below ? belowSpace : aboveSpace
  position.value = {
    top: below
      ? rect.bottom + MENU_GAP
      : Math.max(VIEWPORT_PAD, rect.top - Math.min(wanted, available) - MENU_GAP),
    left,
    width,
    maxHeight: Math.min(props.maxHeight, Math.max(96, available)),
    placement: below ? 'bottom' : 'top',
  }
}

async function show() {
  if (props.disabled) return
  portalHost.value = (triggerRef.value?.closest('dialog[open]') as HTMLElement | null) ?? document.body
  open.value = true
  const selected = props.options.findIndex((option) => option.value === props.modelValue && !option.disabled)
  active.value = selected >= 0 ? selected : props.options.findIndex((option) => !option.disabled)
  await nextTick()
  place()
}

function toggle() {
  if (open.value) open.value = false
  else void show()
}

function choose(index: number) {
  const option = props.options[index]
  if (!option || option.disabled) return
  emit('update:modelValue', option.value)
  open.value = false
  triggerRef.value?.focus()
}

function move(step: 1 | -1) {
  if (!props.options.length) return
  let index = active.value < 0 ? (step > 0 ? -1 : 0) : active.value
  for (let count = 0; count < props.options.length; count += 1) {
    index = (index + step + props.options.length) % props.options.length
    if (!props.options[index].disabled) {
      active.value = index
      return
    }
  }
}

function jump(edge: 'first' | 'last') {
  const order = props.options.map((_, index) => (edge === 'first' ? index : props.options.length - 1 - index))
  const target = order.find((index) => !props.options[index].disabled)
  if (target !== undefined) active.value = target
}

function typeahead(char: string) {
  const now = Date.now()
  if (now - typed.at > 600) typed.text = ''
  typed.text += char.toLowerCase()
  typed.at = now
  for (let offset = 1; offset <= props.options.length; offset += 1) {
    const index = (active.value + offset + props.options.length * 2) % props.options.length
    const option = props.options[index]
    if (option.disabled) continue
    if ((option.text ?? option.label).toLowerCase().startsWith(typed.text)) {
      active.value = index
      return
    }
  }
}

function onKeydown(event: KeyboardEvent) {
  if (props.disabled) return
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    if (!open.value) void show()
    else move(event.key === 'ArrowDown' ? 1 : -1)
    return
  }
  if (event.key === 'Home' || event.key === 'End') {
    if (!open.value) return
    event.preventDefault()
    jump(event.key === 'Home' ? 'first' : 'last')
    return
  }
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    if (!open.value) void show()
    else if (active.value >= 0) choose(active.value)
    return
  }
  if (event.key === 'Escape') {
    if (!open.value) return
    event.preventDefault()
    event.stopPropagation()
    open.value = false
    triggerRef.value?.focus()
    return
  }
  if (event.key === 'Tab') {
    if (open.value) open.value = false
    return
  }
  if (open.value && event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
    typeahead(event.key)
  }
}

function onPointerDown(event: PointerEvent) {
  const target = event.target as Node
  if (triggerRef.value?.contains(target) || menuRef.value?.contains(target)) return
  open.value = false
}

function onScroll(event: Event) {
  if (menuRef.value?.contains(event.target as Node)) return
  place()
}

watch(open, (value) => {
  if (typeof document === 'undefined') return
  if (value) {
    document.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', place)
  } else {
    position.value = null
    document.removeEventListener('pointerdown', onPointerDown)
    window.removeEventListener('scroll', onScroll, true)
    window.removeEventListener('resize', place)
  }
})

watch(active, (index) => {
  if (!open.value || index < 0 || typeof document === 'undefined') return
  document.getElementById(optionId(index))?.scrollIntoView({ block: 'nearest' })
})

onBeforeUnmount(() => {
  if (typeof document === 'undefined') return
  document.removeEventListener('pointerdown', onPointerDown)
  window.removeEventListener('scroll', onScroll, true)
  window.removeEventListener('resize', place)
})
</script>

<template>
  <span :class="part.root">
    <button
      ref="triggerRef"
      type="button"
      :class="[part.trigger, className]"
      role="combobox"
      aria-haspopup="listbox"
      :aria-expanded="open"
      :aria-controls="open ? listId : undefined"
      :aria-activedescendant="open && active >= 0 ? optionId(active) : undefined"
      :aria-label="ariaLabel"
      :aria-labelledby="ariaLabelledby"
      :title="title"
      :disabled="disabled"
      @click="toggle"
      @keydown="onKeydown"
    >
      <span :class="part.value">
        <slot name="value" :option="current">{{ current ? current.label : placeholder }}</slot>
      </span>
      <svg :class="part.chevron" viewBox="0 0 15 15" aria-hidden="true">
        <path d="M3.2 5.4 7.5 9.6l4.3-4.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </button>
  </span>
  <Teleport v-if="open && portalHost" :to="portalHost">
    <div
      :id="listId"
      ref="menuRef"
      role="listbox"
      :class="[part.menu, menuClassName]"
      :aria-label="ariaLabel"
      :aria-labelledby="ariaLabelledby"
      :data-placement="position?.placement"
      :style="menuStyle"
      @keydown="onKeydown"
    >
      <div
        v-for="(option, index) in options"
        :id="optionId(index)"
        :key="`${option.value}-${index}`"
        role="option"
        :class="part.option"
        :aria-selected="option.value === modelValue"
        :aria-disabled="option.disabled || undefined"
        :data-active="index === active || undefined"
        :title="option.text ?? option.label"
        @mousedown.prevent
        @mouseenter="!option.disabled && (active = index)"
        @click="choose(index)"
      >
        <span v-if="option.icon" :class="part.optionIcon"><component :is="option.icon" /></span>
        <span :class="part.optionLabel">{{ option.label }}</span>
        <svg v-if="option.value === modelValue" :class="part.check" viewBox="0 0 14 14" aria-hidden="true">
          <path d="M2.5 7.2 5.6 10.2 11.5 3.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </div>
    </div>
  </Teleport>
</template>
