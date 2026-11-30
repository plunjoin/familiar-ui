<script setup lang="ts">
/* Conversation settings shown in the Details pane of the ResizablePanels
   case — and as a drawer over the conversation on a narrow board.
   The pane measures the width it is handed and folds to an icon rail
   under 150px, so the slot's live width is visible in the UI itself. */
import { computed, ref } from 'vue'
import type { BotListItem } from 'familiar-vue/bots'

const props = defineProps<{
  bot: BotListItem
  width: number
  state: string
}>()

const rail = computed(() => props.width < 150)
const compact = computed(() => props.width < 188)

const styleOptions = [
  { id: 'concise', label: 'Concise', short: 'S' },
  { id: 'balanced', label: 'Balanced', short: 'B' },
  { id: 'deep', label: 'Deep', short: 'D' },
] as const

const style = ref<'concise' | 'balanced' | 'deep'>('balanced')
const autoReply = ref(true)
const muted = ref(false)
</script>

<template>
  <aside
    class="details"
    :data-rail="rail ? 'true' : undefined"
    :aria-label="`${bot.name} conversation details`"
  >
    <div class="det-scroll">
      <div class="det-profile">
        <div class="det-id">
          <span class="det-name">{{ bot.name }}</span>
          <span v-if="!rail" class="det-state"><i aria-hidden="true" />{{ state }}</span>
        </div>
        <span v-if="!compact" class="det-kind">Assistant</span>
      </div>

      <section class="det-group">
        <span v-if="!compact" class="det-label">Response style</span>
        <div class="det-seg" role="radiogroup" aria-label="Response style">
          <button
            v-for="option in styleOptions"
            :key="option.id"
            type="button"
            role="radio"
            :aria-checked="style === option.id"
            :class="{ 'is-on': style === option.id }"
            :title="option.label"
            @click="style = option.id"
          >
            {{ rail ? option.short : option.label }}
          </button>
        </div>
      </section>

      <section class="det-group">
        <span v-if="!compact" class="det-label">Behaviour</span>

        <button
          type="button"
          class="det-toggle"
          :aria-pressed="autoReply"
          :aria-label="`Auto-reply ${autoReply ? 'on' : 'off'}`"
          @click="autoReply = !autoReply"
        >
          <span class="det-toggle-icon" aria-hidden="true">
            <svg viewBox="0 0 20 20">
              <path d="M4 5h12a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H9l-4 3v-3H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />
              <path d="M7 9h6M7 11.5h4" />
            </svg>
          </span>
          <span v-if="!rail" class="det-toggle-copy">
            <span>Auto-reply</span>
            <small>Answer while you are away</small>
          </span>
          <span v-if="!rail" class="det-switch" :data-on="autoReply ? 'true' : undefined" aria-hidden="true" />
          <span v-else class="det-rail-state" :data-on="autoReply ? 'true' : undefined" aria-hidden="true" />
        </button>

        <button
          type="button"
          class="det-toggle"
          :aria-pressed="muted"
          :aria-label="muted ? 'Unmute conversation' : 'Mute conversation'"
          @click="muted = !muted"
        >
          <span class="det-toggle-icon" aria-hidden="true">
            <svg viewBox="0 0 20 20">
              <path d="M4 8v4h2.5L10 15V5L6.5 8H4Z" />
              <path v-if="!muted" d="M12.5 7.5a3.5 3.5 0 0 1 0 5M14.5 5.5a6 6 0 0 1 0 9" />
              <path v-else d="m12.5 8 4 4m0-4-4 4" />
            </svg>
          </span>
          <span v-if="!rail" class="det-toggle-copy">
            <span>Notifications</span>
            <small>{{ muted ? 'Muted' : 'All messages' }}</small>
          </span>
          <span v-if="!rail" class="det-switch" :data-on="muted ? undefined : 'true'" aria-hidden="true" />
          <span v-else class="det-rail-state" :data-on="muted ? undefined : 'true'" aria-hidden="true" />
        </button>
      </section>

      <section v-if="!compact" class="det-group">
        <span class="det-label">Capabilities</span>
        <div class="det-chips">
          <span>Code</span>
          <span>Search</span>
          <span>Files</span>
        </div>
      </section>

      <section v-if="!compact" class="det-group">
        <span class="det-label">Shared files</span>
        <a class="det-file" href="#" @click.prevent>
          <span>release-notes.md</span>
          <small>12 KB</small>
        </a>
        <a class="det-file" href="#" @click.prevent>
          <span>migration-plan.md</span>
          <small>8 KB</small>
        </a>
      </section>
    </div>
  </aside>
</template>

<style scoped>
.details {
  box-sizing: border-box;
  display: flex;
  height: 100%;
  min-width: 0;
  flex-direction: column;
}

.det-head {
  display: flex;
  height: 58px;
  flex: none;
  align-items: center;
  gap: 8px;
  padding: 0 14px;
  border-bottom: 1px solid var(--line);
}

.det-scroll {
  display: flex;
  min-height: 0;
  flex: 1;
  flex-direction: column;
  gap: 16px;
  overflow-y: auto;
  padding: 14px;
  scrollbar-width: thin;
}

.details[data-rail="true"] .det-scroll {
  align-items: center;
  gap: 12px;
  padding: 12px 8px;
}

.det-profile {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 10px;
  padding-bottom: 2px;
}

.det-id {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 2px;
}

.det-kind {
  margin-left: auto;
  padding: 2px 7px;
  border: 1px solid var(--line);
  border-radius: 999px;
  color: var(--muted);
  font: 9px/1.4 var(--font-mono);
  letter-spacing: 0.6px;
  text-transform: uppercase;
}

.det-name {
  overflow: hidden;
  font-size: 13.5px;
  font-weight: 600;
  letter-spacing: -0.01em;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.det-state {
  display: flex;
  align-items: center;
  gap: 5px;
  color: var(--muted);
  font: 10px/1.3 var(--font-mono);
}

.det-state i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--accent);
}

.det-group {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 7px;
}

.details[data-rail="true"] .det-group {
  width: 100%;
  align-items: center;
}

.det-label {
  color: var(--muted);
  font: 600 9px/1.4 var(--font-mono);
  letter-spacing: 1.2px;
  text-transform: uppercase;
}

.det-seg {
  display: flex;
  gap: 3px;
  padding: 3px;
  border-radius: 9px;
  background: var(--surface-2);
}

.det-seg button {
  min-width: 0;
  min-height: 26px;
  flex: 1;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--muted);
  font: 11px/1 var(--font-sans);
  transition: background-color 140ms ease, color 140ms ease;
}

.det-seg button.is-on {
  background: var(--surface);
  color: var(--ink);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.16);
}

.details[data-rail="true"] .det-seg {
  width: 100%;
  flex-direction: column;
  gap: 4px;
  padding: 0;
  background: transparent;
}

.details[data-rail="true"] .det-seg button {
  width: 100%;
  min-height: 24px;
  flex: none;
  border: 1px solid var(--line);
  font: 600 9px/1 var(--font-mono);
}

.details[data-rail="true"] .det-seg button.is-on {
  border-color: transparent;
  background: var(--accent);
  color: var(--accent-ink);
  box-shadow: none;
}

.det-toggle {
  display: flex;
  width: 100%;
  min-width: 0;
  align-items: center;
  gap: 8px;
  padding: 7px 8px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: var(--ink);
  text-align: left;
}

.det-toggle:hover {
  background: var(--surface-2);
}

.details[data-rail="true"] .det-toggle {
  width: auto;
  justify-content: center;
  padding: 5px;
}

.det-toggle-icon {
  display: grid;
  width: 24px;
  height: 24px;
  flex: none;
  place-items: center;
  border-radius: 6px;
  background: var(--surface-2);
  color: var(--muted);
}

.det-toggle-icon svg {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.det-toggle-copy {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  gap: 1px;
  font-size: 12px;
}

.det-toggle-copy small {
  color: var(--muted);
  font-size: 10px;
}

.det-switch {
  position: relative;
  width: 26px;
  height: 15px;
  flex: none;
  border-radius: 999px;
  background: var(--line);
  transition: background-color 140ms ease;
}

.det-switch::after {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 11px;
  height: 11px;
  border-radius: 50%;
  background: var(--surface);
  content: "";
  transition: translate 140ms ease, background-color 140ms ease;
}

.det-switch[data-on="true"] {
  background: var(--accent);
}

.det-switch[data-on="true"]::after {
  background: var(--accent-ink);
  translate: 11px 0;
}

.det-rail-state {
  width: 7px;
  height: 7px;
  border: 1px solid var(--muted);
  border-radius: 50%;
}

.det-rail-state[data-on="true"] {
  border-color: transparent;
  background: var(--accent);
}

.det-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.det-chips span {
  padding: 3px 7px;
  border: 1px solid var(--line);
  border-radius: 999px;
  color: var(--muted);
  font: 10px/1.3 var(--font-mono);
}

.det-file {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 7px;
  color: var(--ink);
  font-size: 11.5px;
  text-decoration: none;
}

.det-file:hover {
  background: var(--surface-2);
}

.det-file span {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.det-file small {
  margin-left: auto;
  flex: none;
  color: var(--muted);
  font: 9px/1 var(--font-mono);
}

@media (prefers-reduced-motion: reduce) {
  .det-seg button,
  .det-switch,
  .det-switch::after {
    transition: none;
  }
}
</style>
