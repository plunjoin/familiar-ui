<script setup lang="ts">
/* ══ Message settings — who may write, and which reminders arrive ═══════
 *
 * Two groups and nothing else. The first is a single choice: everyone, only
 * people who follow, only people followed back, or nobody. The second is a
 * switch per reminder. Every change emits the whole value, so the caller
 * saves one object.
 */
import { computed } from 'vue'
import { ensureMessagesStyles } from './styles'
import { usePageTheme } from './theme'
import type {
  MessagePermissionOption,
  MessageSettingsValue,
  MessagesPalette,
  NotificationChannel,
} from './types'

defineOptions({ name: 'MessageSettings' })
ensureMessagesStyles()

const props = defineProps({
  modelValue: {
    type: Object as () => MessageSettingsValue,
    default: (): MessageSettingsValue => ({ permission: 'everyone', channels: [] }),
  },
  permissions: { type: Array as () => MessagePermissionOption[] | undefined, default: undefined },
  permissionLabel: { type: String, default: 'Who can message you' },
  channelsLabel: { type: String, default: 'Reminders' },
  disabled: { type: Boolean, default: false },
  palette: { type: Object as () => MessagesPalette | undefined, default: undefined },
})

const emit = defineEmits<{ 'update:modelValue': [value: MessageSettingsValue] }>()

const theme = usePageTheme()

const DEFAULT_PERMISSIONS: MessagePermissionOption[] = [
  { value: 'everyone', label: 'Anyone', hint: 'Any signed-in person can start a conversation.' },
  { value: 'followers', label: 'People who follow you', hint: 'Only accounts that follow you.' },
  { value: 'mutual', label: 'People you follow back', hint: 'Only accounts you follow too.' },
  { value: 'none', label: 'No one', hint: 'Private messages are closed.' },
]

const choices = computed(() => (props.permissions && props.permissions.length ? props.permissions : DEFAULT_PERMISSIONS))

const paletteStyle = computed(() => {
  const palette = props.palette
  if (!palette) return undefined
  return {
    '--msg-ink': palette.ink,
    '--msg-slab': palette.slab,
    '--msg-accent': palette.accent,
    '--msg-accent-ink': palette.accentInk,
  }
})

function choose(value: string) {
  emit('update:modelValue', { ...props.modelValue, permission: value, channels: props.modelValue.channels.map((channel) => ({ ...channel })) })
}

function toggle(channel: NotificationChannel) {
  const channels = props.modelValue.channels.map((item) =>
    item.id === channel.id ? { ...item, enabled: !item.enabled } : { ...item },
  )
  emit('update:modelValue', { ...props.modelValue, channels })
}
</script>

<template>
  <div class="fv-msg fv-msg-settings" :data-theme="theme" :style="paletteStyle">
    <fieldset :disabled="disabled">
      <h3>{{ permissionLabel }}</h3>
      <label v-for="choice in choices" :key="choice.value" class="fv-msg-choice">
        <input type="radio" name="fv-msg-permission" :value="choice.value" :checked="modelValue.permission === choice.value" @change="choose(choice.value)" />
        <span>
          {{ choice.label }}
          <small v-if="choice.hint">{{ choice.hint }}</small>
        </span>
      </label>
    </fieldset>
    <fieldset v-if="modelValue.channels.length" :disabled="disabled">
      <h3>{{ channelsLabel }}</h3>
      <label v-for="channel in modelValue.channels" :key="channel.id" class="fv-msg-channel">
        <input type="checkbox" :checked="channel.enabled" @change="toggle(channel)" />
        <span>
          {{ channel.label }}
          <small v-if="channel.hint">{{ channel.hint }}</small>
        </span>
      </label>
    </fieldset>
  </div>
</template>
