<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import LabSection from '../components/LabSection.vue'
import { MessageActions } from 'familiar-vue/message-actions'
import type {
  MessageActionsPalette,
  MessageMenuItem,
  MessageMenuSelect,
  MessageQuickActionSelect,
  ReactionChange,
  ReactionChip,
  ReactionSetName,
} from 'familiar-vue/message-actions'
import { theme } from '../composables/theme'

const sets: ReactionSetName[] = ['Work', 'Classic', 'Hearts']

const set = ref<ReactionSetName>('Work')
const magnify = ref(50)
const bounce = ref(45)
const corner = ref(20)
const message = ref('Shipped the new onboarding flow')
/* Emoji are optional and off by default; this switch is the only thing
 * that turns them on. */
const picker = ref(false)
const initial = computed<ReactionChip[]>(() => (picker.value
  ? [{ emoji: '🚀', count: 3 }, { emoji: '🔥', count: 2 }]
  : []))
const showDelete = ref(true)
const run = ref(0)
const state = ref('No reactions yet')
const action = ref('—')

watch(picker, () => {
  state.value = picker.value ? '🚀 3   🔥 2' : 'No reactions yet'
  action.value = '—'
})

/* The right-click menu is entirely yours: these are only the demo's
 * entries. `Delete` can be toggled away from the panel. */
const menu = computed<MessageMenuItem[]>(() => [
  { id: 'reply', label: 'Reply', icon: '↩', shortcut: 'R' },
  { id: 'copy', label: 'Copy text', icon: '⧉', shortcut: 'Ctrl C' },
  { id: 'pin', label: 'Pin message', icon: '📌' },
  ...(showDelete.value
    ? [{ id: 'delete', label: 'Delete', icon: '🗑', danger: true }]
    : []),
])

const palette = computed<MessageActionsPalette>(() => (theme.value === 'light'
  ? { ink: '#1c1c1e', slab: '#fbfaf7', accent: '#3f7226' }
  : { ink: '#f2f2ef', slab: '#242529', accent: '#b8e986' }))

function onChange(event: ReactionChange) {
  state.value = event.reactions.map((reaction) => `${reaction.emoji} ${reaction.count}`).join('   ') || 'No reactions yet'
}

function onMenu(event: MessageMenuSelect) {
  action.value = `Menu · ${event.item.label}`
}

function onQuick(event: MessageQuickActionSelect) {
  action.value = `Quick action · ${event.action.label}`
}

function reset() {
  run.value += 1
  state.value = picker.value ? '🚀 3   🔥 2' : 'No reactions yet'
  action.value = '—'
}
</script>

<template>
  <LabSection
    id="message-actions"
    index="10"
    title="Message Actions"
    package-name="message-actions"
    description="A message and the things you can do to it. Hover for quick actions, right-click for a menu you define, and turn the emoji picker on only when a message should take reactions. With it on, press the smile and the message eases into a row of emoji; a picked copy arcs down to its chip while the count rolls up."
    source-url="https://github.com"
  >
    <template #stage>
      <div class="reaction-stage">
        <MessageActions
          :key="`${run}-${picker ? 'reactions' : 'plain'}`"
          :set="set"
          :magnify="magnify"
          :bounce="bounce"
          :corner="corner"
          :message="message"
          :palette="palette"
          :picker="picker"
          :initial="initial"
          :menu="menu"
          @change="onChange"
          @menu-select="onMenu"
          @quick-action="onQuick"
        />
        <p class="reaction-note">Hover for quick actions · right-click for the custom menu · turn Emoji reactions on to add the picker.</p>
        <p class="reaction-state">Reactions: <span>{{ state }}</span></p>
        <p class="reaction-action">Last action: <span>{{ action }}</span></p>
      </div>
    </template>

    <template #controls>
      <p class="panel-label">Message controls</p>

      <template v-if="picker">
        <div class="control">
          <div class="control-head"><span>Emoji set</span><output>{{ set }}</output></div>
          <div class="segmented" role="group" aria-label="Emoji set">
            <button
              v-for="option in sets"
              :key="option"
              type="button"
              :aria-pressed="set === option"
              @click="set = option"
            >{{ option }}</button>
          </div>
        </div>

        <label class="control">
          <span class="control-head"><span>Magnify</span><output>{{ magnify }}</output></span>
          <input v-model.number="magnify" type="range" min="0" max="100" step="1" aria-label="Magnify under the pointer" />
        </label>

        <label class="control">
          <span class="control-head"><span>Bounce</span><output>{{ bounce }}</output></span>
          <input v-model.number="bounce" type="range" min="0" max="100" step="1" aria-label="Bounce of the pill and landings" />
        </label>
      </template>

      <label class="control">
        <span class="control-head"><span>Corner</span><output>{{ corner }}px</output></span>
        <input v-model.number="corner" type="range" min="0" max="30" step="1" aria-label="Message corner radius" />
      </label>

      <label class="control">
        <span class="control-head"><span>Message</span></span>
        <input v-model="message" type="text" aria-label="Message text" />
      </label>

      <div class="switch-row">
        <span>Emoji reactions</span>
        <input v-model="picker" type="checkbox" aria-label="Emoji reactions" />
      </div>

      <div class="switch-row">
        <span>Delete menu item</span>
        <input v-model="showDelete" type="checkbox" aria-label="Delete menu item" />
      </div>

      <button type="button" class="button secondary reaction-reset" @click="reset">Reset reactions</button>
    </template>
  </LabSection>
</template>

<style scoped>
.reaction-stage {
  display: flex;
  width: 100%;
  min-height: 320px;
  box-sizing: border-box;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 24px;
  padding: 32px;
  border-radius: 18px;
  background:
    radial-gradient(circle at 38% 30%, color-mix(in srgb, var(--accent) 12%, transparent), transparent 46%),
    linear-gradient(135deg, var(--surface-2), var(--surface-sunken));
}
.reaction-note {
  margin: 0;
  color: var(--muted);
  font: 11px/1.5 var(--font-mono);
  text-align: center;
}
.reaction-state {
  display: flex;
  gap: 10px;
  justify-content: center;
  margin: 0;
  color: var(--muted);
  font: 11px/1.4 var(--font-mono);
}
.reaction-state span { color: var(--text); }
.reaction-action {
  display: flex;
  gap: 10px;
  justify-content: center;
  margin: -14px 0 0;
  color: var(--muted);
  font: 11px/1.4 var(--font-mono);
}
.reaction-action span { color: var(--text); }
.reaction-reset { width: 100%; }
</style>
