<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
  useTemplateRef,
  watch,
} from 'vue'
import LabSection from '../components/LabSection.vue'
import { BotAvatar, BotList } from 'familiar-vue/bots'
import type { BotListItem } from 'familiar-vue/bots'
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
import { ResizablePanels } from 'familiar-vue/panels'
import type { ResizablePanelsChange, ResizablePanelsHandle } from 'familiar-vue/panels'
import { theme } from '../composables/theme'
import PanelsDetails from './PanelsDetails.vue'

/* ── layout status ───────────────────────────────────────────────────── */
const status = ref('Drag the first divider to fold the assistant rail.')

/* ── The case: an assistant workspace ─────────────────────────────────
   Three panes on one slab: a BotList Sidebar, the conversation, and its
   Details settings. Drag the Sidebar divider left and the list folds to
   avatars alone while the conversation and details keep their layout.
   The floor is 88px, so the rail always keeps a full avatar column.
   On a narrow slab the layout switches to two panes and Details moves
   into a sheet over it. */

const assistants: BotListItem[] = [
  {
    id: 'nova',
    name: 'Nova',
    preview: 'Release notes are ready.',
    meta: 'now',
    unread: 2,
    avatar: { type: 'droid', shading: 'neon', state: 'working', color: '#7c9cff' },
  },
  {
    id: 'atlas',
    name: 'Atlas',
    preview: 'Which branch should I review?',
    meta: '12m',
    avatar: {
      type: 'hexagon',
      shading: 'plastic',
      state: 'questioning',
      color: '#9a9aa2',
      glasses: 'square',
    },
  },
  {
    id: 'muse',
    name: 'Muse',
    preview: 'Three headline options inside.',
    meta: '1h',
    avatar: { type: 'pill', shading: 'glass', state: 'playful', color: '#ff3355', hat: 'beret' },
  },
  {
    id: 'pixel',
    name: 'Pixel',
    preview: 'The icon set is exported.',
    meta: '2h',
    avatar: {
      type: 'cat',
      shading: 'fabric',
      state: 'happy',
      eyes: 'happy',
      color: '#e8b86d',
      hat: 'beanie',
    },
  },
  {
    id: 'sage',
    name: 'Sage',
    preview: 'I drafted the migration plan.',
    meta: 'Mon',
    avatar: { type: 'cloud', shading: 'metal', state: 'sleeping', color: '#6f8f6a' },
  },
]

interface ChatMessage {
  role: 'bot' | 'user'
  text: string
  time: string
  /** Reactions already on this message, keyed by role and message text. */
  reactions?: ReactionChip[]
}

const threads = reactive<Record<string, ChatMessage[]>>({
  nova: [
    {
      role: 'bot',
      text: 'Morning! The release notes are drafted — five bullets, each linked to its pull request.',
      time: '09:41',
      reactions: [{ emoji: '🚀', count: 2 }],
    },
    { role: 'user', text: 'Great. Trim the migration section and post it to #release-notes.', time: '09:42' },
    {
      role: 'bot',
      text: 'Done. Migration is a follow-up thread now, and the main post is under 300 words.',
      time: '09:43',
    },
  ],
  atlas: [
    {
      role: 'bot',
      text: 'I found two risky reads in the payments service. Which branch should I review first?',
      time: '11:18',
      reactions: [{ emoji: '👀', count: 1 }],
    },
    { role: 'user', text: 'Start with feat/retry-budget — that one touches the queue.', time: '11:19' },
  ],
  muse: [
    {
      role: 'bot',
      text: 'Three headline options are in the doc. The second one tests best with the landing copy.',
      time: '10:02',
    },
  ],
  pixel: [
    {
      role: 'bot',
      text: 'The icon set is exported as SVG and a sprite sheet, with a 16px optical grid.',
      time: '09:07',
    },
  ],
  sage: [
    {
      role: 'bot',
      text: 'Migration plan: lift the schema first, dual-write for a week, then cut reads over.',
      time: 'Yesterday',
    },
    { role: 'user', text: 'Add a rollback checkpoint before the read cutover.', time: 'Yesterday' },
    {
      role: 'bot',
      text: 'Added. The checkpoint is a feature flag and a one-command restore.',
      time: 'Yesterday',
    },
  ],
})

const stateText: Record<string, string> = {
  default: 'Idle',
  working: 'Working',
  sleeping: 'Sleeping',
  sleepy: 'Sleepy',
  happy: 'Happy',
  questioning: 'Thinking',
  loving: 'Loving',
  surprised: 'Surprised',
  playful: 'Playful',
}

const selectedId = ref('nova')
const assistantItems = computed(() => assistants)
const current = computed(() => assistants.find((bot) => bot.id === selectedId.value) ?? assistants[0])
const currentMessages = computed(() => threads[selectedId.value] ?? [])
const currentState = computed(() => stateText[current.value.avatar?.state ?? 'default'] ?? 'Idle')

/* ── Message Actions ───────────────────────────────────────────────────
   Every bubble is a MessageActions surface: hover quick actions, a
   right-click menu, and an opt-in emoji picker. Each reaction stays on
   its message when you switch threads and come back. */
const reactionSets: ReactionSetName[] = ['Work', 'Classic', 'Hearts']
const reactionSet = ref<ReactionSetName>('Work')
const reactionsOn = ref(true)
const messageMenu: MessageMenuItem[] = [
  { id: 'reply', label: 'Reply', icon: '↩', shortcut: 'R' },
  { id: 'copy', label: 'Copy text', icon: '⧉', shortcut: 'Ctrl C' },
  { id: 'pin', label: 'Pin message', icon: '📌' },
]

const reactionPalette = computed<MessageActionsPalette>(() => theme.value === 'light'
  ? { ink: '#1c1c1e', slab: '#f4f3ef', accent: '#3f7226' }
  : { ink: '#f2f2ef', slab: '#2c2c30', accent: '#b8e986' },
)

function onReactionChange(message: ChatMessage, event: ReactionChange) {
  message.reactions = event.reactions
}

function onMenuSelect(message: ChatMessage, event: MessageMenuSelect) {
  if (event.id === 'copy') {
    void navigator.clipboard?.writeText(message.text).catch(() => undefined)
    status.value = 'Message copied to clipboard.'
  } else if (event.id === 'reply') {
    draft.value = `Re: ${message.text.slice(0, 48)}${message.text.length > 48 ? '…' : ''} `
    status.value = 'Reply started in the composer.'
  } else {
    status.value = `${event.item.label} · ${message.text.slice(0, 32)}…`
  }
}

function onQuickAction(message: ChatMessage, event: MessageQuickActionSelect) {
  onMenuSelect(message, {
    id: event.id,
    item: { id: event.id, label: event.action.label },
  })
}

/* ── composer ───────────────────────────────────────────────────────── */
const draft = ref('')
const logEl = useTemplateRef<HTMLElement>('log')
const timers = new Set<number>()

function timeNow() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function scrollLog() {
  nextTick(() => {
    const el = logEl.value
    if (el) el.scrollTop = el.scrollHeight
  })
}

function send() {
  const text = draft.value.trim()
  if (!text) return
  const id = selectedId.value
  const thread = threads[id]
  if (!thread) return
  thread.push({ role: 'user', text, time: timeNow() })
  draft.value = ''
  scrollLog()

  const name = assistants.find((bot) => bot.id === id)?.name ?? 'The bot'
  const timer = window.setTimeout(() => {
    timers.delete(timer)
    thread.push({ role: 'bot', text: `${name} is on it — I will report back with a draft.`, time: timeNow() })
    if (selectedId.value === id) scrollLog()
  }, 700)
  timers.add(timer)
}

watch(selectedId, scrollLog)

/* ── slab sizing ────────────────────────────────────────────────────── */
const panelsEl = useTemplateRef<ResizablePanelsHandle>('panelsEl')
const boardEl = useTemplateRef<HTMLElement>('board')
const boardWidth = ref(720)
const width = ref(760)
let observer: ResizeObserver | null = null

function measure() {
  const el = boardEl.value
  if (el) boardWidth.value = el.clientWidth
}

onMounted(() => {
  measure()
  scrollLog()
  if (typeof ResizeObserver === 'undefined') {
    window.addEventListener('resize', measure)
    return
  }
  observer = new ResizeObserver(measure)
  if (boardEl.value) observer.observe(boardEl.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  observer = null
  window.removeEventListener('resize', measure)
  for (const timer of timers) window.clearTimeout(timer)
  timers.clear()
})

const slabWidth = computed(() => Math.max(260, Math.min(width.value, boardWidth.value - 24)))
const slabHeight = computed(() => (boardWidth.value < 560 ? 460 : 560))

// Responsive mode follows the slab's own width, not the browser window:
// the Canvas max slider can make a three-pane split too tight even on a
// wide screen. `slabWidth` is the same px the ResizablePanels receives.
const narrowSlab = computed(() => slabWidth.value < 620)
const paneMode = computed<'2' | '3'>(() => (narrowSlab.value ? '2' : '3'))
const detailsOpen = ref(false)
const detailsShown = ref(true)
const detailsWidth = ref(217)
watch(narrowSlab, (narrow) => {
  if (narrow) {
    detailsOpen.value = false
    // A narrow slab starts with the rail already folded to its floor.
    nextTick(() => panelsEl.value?.setPaneWidth(0, sidebarMin.value))
  } else {
    detailsShown.value = true
  }
})

/* ── controls ───────────────────────────────────────────────────────── */
const corner = ref(16)
const sidebarMin = ref(88)
const compactAt = ref(170)

const palette = computed(() => theme.value === 'light'
  ? { ink: '#1c1c1e', slab: '#ffffff', accent: '#3f7226' }
  : { ink: '#f2f2ef', slab: '#202024', accent: '#b8e986' },
)

function onChange(event: ResizablePanelsChange) {
  const parts = [`Sidebar ${event.widths[0]} px`, `Conversation ${event.widths[1]} px`]
  if (event.widths.length === 3) {
    parts.push(`Details ${event.widths[2]} px`)
    detailsShown.value = event.widths[2] > 0
    if (event.widths[2] > 72) detailsWidth.value = event.widths[2]
  }
  status.value = parts.join(' · ')
}

/* The corner button folds the Details pane away and back, remembering
   the width it last had; on a narrow slab it opens the sheet instead. */
function toggleDetails() {
  if (narrowSlab.value) {
    detailsOpen.value = !detailsOpen.value
    return
  }
  if (detailsShown.value) {
    const live = panelsEl.value?.getWidths()[2] ?? detailsWidth.value
    if (live > 72) detailsWidth.value = live
    panelsEl.value?.setPaneWidth(2, 0)
  } else {
    panelsEl.value?.setPaneWidth(2, detailsWidth.value)
  }
}

function reset() {
  panelsEl.value?.reset()
  detailsShown.value = true
  status.value = 'Layout reset to its natural split.'
}
</script>

<template>
  <LabSection
    id="panels"
    index="09"
    title="Resizable Panels"
    package-name="resizable-panels"
    description="A complete assistant workspace: a BotList in the Sidebar, the conversation in Content, and its settings in Details. Drag the first divider left — the list folds to avatars alone — or use the corner button in Content to fold Details away and bring it back."
    source-url="https://github.com"
  >
    <template #stage>
      <div class="botcase">
        <div ref="board" class="botcase-board">
          <ResizablePanels
            ref="panelsEl"
            class="slab"
            :panels="paneMode"
            :corner="corner"
            :width="slabWidth"
            :height="slabHeight"
            :min-sidebar-width="sidebarMin"
            :palette="palette"
            @change="onChange"
          >
            <template #sidebar="{ width: railWidth }">
              <aside class="rail">
                <div v-if="railWidth > compactAt + 24" class="rail-head">
                  <span class="rail-title">Assistants</span>
                  <span class="rail-count">{{ assistantItems.length }}</span>
                </div>

                <div class="rail-scroll">
                  <BotList
                    v-model="selectedId"
                    class="rail-list"
                    :items="assistantItems"
                    surface="plain"
                    :avatar-size="44"
                    :gap="4"
                    :compact-at="compactAt"
                    :style="{
                      '--fv-botlist-accent': palette.accent,
                      '--fv-botlist-accent-ink': 'var(--accent-ink)',
                      '--fv-botlist-dot-ring': palette.slab,
                    }"
                    aria-label="Assistants"
                  />
                </div>

                <button v-if="railWidth > compactAt + 24" type="button" class="rail-new">
                  <span aria-hidden="true">+</span> New assistant
                </button>
              </aside>
            </template>

            <template #content="{ width: chatWidth }">
              <section class="chat" :data-narrow="chatWidth < 340">
                <header class="chat-head">
                  <BotAvatar
                    aria-hidden="true"
                    v-bind="current.avatar"
                    :size="20"
                    :theme="theme"
                    :interactive="false"
                  />
                  <div class="chat-id">
                    <span class="chat-name">{{ current.name }}</span>
                    <span class="chat-state">{{ currentState }}</span>
                  </div>
                  <span class="chat-tools">
                    <button
                      type="button"
                      class="chat-tool chat-details-toggle"
                      :aria-label="narrowSlab
                        ? (detailsOpen ? 'Close details' : 'Open conversation details')
                        : (detailsShown ? 'Hide details' : 'Show details')"
                      :aria-pressed="narrowSlab ? undefined : detailsShown"
                      :aria-expanded="narrowSlab ? detailsOpen : undefined"
                      @click="toggleDetails"
                    >
                      <svg viewBox="0 0 20 20" aria-hidden="true">
                        <rect x="3" y="4" width="14" height="12" rx="2" />
                        <path d="M12.5 4v12" />
                      </svg>
                    </button>
                    <button type="button" class="chat-tool" aria-label="Search conversation">
                      <svg viewBox="0 0 20 20" aria-hidden="true">
                        <circle cx="8.5" cy="8.5" r="5.5" />
                        <path d="m13 13 4 4" />
                      </svg>
                    </button>
                  </span>
                </header>

                <div ref="log" class="chat-log" role="log" aria-live="polite" aria-label="Conversation">
                  <article
                    v-for="(message, index) in currentMessages"
                    :key="index"
                    class="msg"
                    :class="`msg-${message.role}`"
                  >
                    <MessageActions
                      :message="message.text"
                      :key="`${reactionSet}-${reactionsOn}`"
                      :picker="reactionsOn"
                      :set="reactionSet"
                      :initial="message.reactions ?? []"
                      :menu="messageMenu"
                      :palette="reactionPalette"
                      :aria-label="`${message.role === 'bot' ? current.name : 'Your'} message actions`"
                      @change="onReactionChange(message, $event)"
                      @menu-select="onMenuSelect(message, $event)"
                      @quick-action="onQuickAction(message, $event)"
                    />
                    <span class="msg-time">{{ message.time }}</span>
                  </article>
                </div>

                <form class="chat-form" @submit.prevent="send">
                  <input
                    v-model="draft"
                    type="text"
                    :placeholder="`Message ${current.name}…`"
                    aria-label="Message"
                  />
                  <button type="submit" class="chat-send" :disabled="!draft.trim()">Send</button>
                </form>
              </section>
            </template>

            <template #details="{ width: detailWidth }">
              <PanelsDetails
                :bot="current"
                :width="detailWidth"
                :state="currentState"
              />
            </template>
          </ResizablePanels>

          <div
            v-if="narrowSlab && detailsOpen"
            class="chat-drawer"
            :style="{ width: `${slabWidth}px` }"
            role="dialog"
            aria-label="Conversation details"
          >
            <header class="chat-drawer-head">
              <span>Details</span>
              <button
                type="button"
                class="chat-drawer-close"
                aria-label="Close details"
                @click="detailsOpen = false"
              >
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path d="m6 6 8 8M14 6l-8 8" />
                </svg>
              </button>
            </header>
            <PanelsDetails
              class="chat-drawer-body"
              bare
              :bot="current"
              :width="slabWidth"
              :state="currentState"
            />
          </div>
        </div>

        <footer class="botcase-foot">
          <span class="botcase-dot" aria-hidden="true" />
          <span class="botcase-status" role="status">{{ status }}</span>
          <span class="botcase-hint">Drag · rail folds to avatars at {{ compactAt }} px</span>
        </footer>
      </div>
    </template>

    <template #controls>
      <p class="panel-label">Case controls</p>

      <label class="control">
        <span class="control-head"><span>Avatars only at</span><output>{{ compactAt }} px</output></span>
        <input
          v-model.number="compactAt"
          type="range"
          min="120"
          max="260"
          step="2"
          aria-label="Avatar-only threshold"
        />
      </label>

      <label class="control">
        <span class="control-head"><span>Sidebar min</span><output>{{ sidebarMin }} px</output></span>
        <input
          v-model.number="sidebarMin"
          type="range"
          min="88"
          max="180"
          step="1"
          aria-label="Sidebar minimum width"
        />
      </label>

      <label class="control">
        <span class="control-head"><span>Corner</span><output>{{ corner }} px</output></span>
        <input v-model.number="corner" type="range" min="0" max="28" step="1" aria-label="Slab corner radius" />
      </label>

      <label class="control">
        <span class="control-head"><span>Canvas max</span><output>{{ width }} px</output></span>
        <input v-model.number="width" type="range" min="360" max="900" step="10" aria-label="Maximum slab width" />
      </label>

      <div class="control">
        <div class="control-head"><span>Emoji set</span><output>{{ reactionSet }}</output></div>
        <div class="segmented" role="group" aria-label="Emoji set">
          <button
            v-for="option in reactionSets"
            :key="option"
            type="button"
            :aria-pressed="reactionSet === option"
            @click="reactionSet = option"
          >{{ option }}</button>
        </div>
      </div>

      <div class="switch-row">
        <span>Emoji reactions</span>
        <input v-model="reactionsOn" type="checkbox" aria-label="Emoji reactions" />
      </div>

      <button type="button" class="button secondary panels-reset" @click="reset">Reset split</button>

      <p class="lab-note">
        Every message is a Message Actions surface: hover for quick actions,
        right-click for the menu, and press the smile to react. The Sidebar
        holds a BotList, Content the conversation and Details its settings.
        Drag the first divider to the left: the Sidebar stops at
        {{ sidebarMin }} px and the list swaps to avatars alone. When the slab
        itself is narrower than 620px it becomes two panes and Details moves
        into a sheet.
      </p>
    </template>
  </LabSection>
</template>

<style scoped>
.botcase {
  display: flex;
  width: 100%;
  min-width: 0;
  flex-direction: column;
  align-items: center;
  gap: 14px;
}

.botcase-board {
  position: relative;
  display: flex;
  width: 100%;
  min-width: 0;
  justify-content: center;
}

.slab {
  box-shadow: 0 28px 64px -40px rgba(0, 0, 0, 0.55);
}

.botcase-foot {
  display: flex;
  max-width: 100%;
  align-items: center;
  gap: 8px;
  color: var(--muted);
  font: 10px/1.4 var(--font-mono);
}

.botcase-dot {
  width: 6px;
  height: 6px;
  flex: none;
  border-radius: 50%;
  background: var(--accent);
}

.botcase-status {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.botcase-hint {
  margin-left: auto;
  white-space: nowrap;
  opacity: 0.8;
}

/* ── assistant rail ────────────────────────────────────────────────── */
.rail {
  box-sizing: border-box;
  display: flex;
  height: 100%;
  min-width: 0;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
}

.rail-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 2px 6px 4px;
}

.rail-title {
  color: var(--muted);
  font: 600 10px/1.4 var(--font-mono);
  letter-spacing: 1.2px;
  text-transform: uppercase;
}

.rail-count {
  display: inline-grid;
  min-width: 16px;
  height: 16px;
  place-items: center;
  padding: 0 4px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--ink) 10%, transparent);
  color: var(--muted);
  font: 600 9px/1 var(--font-mono);
}

.rail-scroll {
  min-height: 0;
  flex: 1;
  overflow-x: hidden;
  overflow-y: auto;
  scrollbar-width: thin;
}

.rail-list :deep(.fv-botlist-name) {
  font-size: 14px;
}

.rail-list :deep(.fv-botlist-preview) {
  font-size: 12px;
}

.rail-new {
  display: flex;
  min-height: 34px;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 1px dashed color-mix(in srgb, var(--muted) 42%, transparent);
  border-radius: 9px;
  background: transparent;
  color: var(--muted);
  font: 11px/1.3 var(--font-mono);
}

.rail-new:hover {
  border-color: var(--muted);
  color: var(--ink);
}

/* ── conversation ──────────────────────────────────────────────────── */
.chat {
  display: flex;
  height: 100%;
  min-width: 0;
  flex-direction: column;
}

.chat-head {
  display: flex;
  min-height: 58px;
  align-items: center;
  gap: 10px;
  padding: 0 16px;
  border-bottom: 1px solid var(--line);
}

.chat-id {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 1px;
}

.chat-name {
  overflow: hidden;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: -0.01em;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.chat-state {
  display: flex;
  align-items: center;
  gap: 5px;
  color: var(--muted);
  font: 10px/1.3 var(--font-mono);
}

.chat-state::before {
  content: "";
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--accent);
}

.chat-tools {
  display: flex;
  flex: none;
  gap: 4px;
  margin-left: auto;
}

.chat-tool {
  display: grid;
  width: 28px;
  height: 28px;
  place-items: center;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--muted);
}

.chat-tool:hover {
  background: var(--surface-2);
  color: var(--ink);
}

.chat-tool svg {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
  stroke-linecap: round;
}

.chat-log {
  display: flex;
  min-height: 0;
  flex: 1;
  flex-direction: column;
  gap: 16px;
  overflow-x: hidden;
  overflow-y: auto;
  padding: 18px 16px;
  scrollbar-width: thin;
}

.msg {
  display: flex;
  max-width: 100%;
  min-width: 0;
  flex-direction: column;
  gap: 2px;
}

.msg-bot { align-items: flex-start; }
.msg-user { align-items: flex-end; }

.msg-time {
  padding: 0 4px;
  color: var(--muted);
  font: 9px/1.3 var(--font-mono);
}

/* MessageActions owns the pill, the hover actions, the picker and the
   chips; the demo only aligns it and fits its type into a chat log. */
.msg :deep(.fv-rxn) {
  width: min(100%, 310px);
  max-width: 100%;
  padding-top: 0;
  font-size: 12px;
}

.msg :deep(.fv-rxn-text) {
  max-width: 100%;
  padding: 0 12px;
  font-size: 12px;
  line-height: 1.55;
  white-space: normal;
}

.msg :deep(.fv-rxn-morph) {
  max-width: 100%;
  height: auto;
  min-height: 42px;
  padding: 10px 0;
  border-bottom-left-radius: 4px;
  border-bottom-right-radius: 4px;
}

.msg :deep(.fv-rxn-msg-row) { max-width: calc(100% - 64px); width: 100%; }
.msg :deep(.fv-rxn-msg) { max-width: 100%; width: 100%; align-items: flex-start; }
.msg-user :deep(.fv-rxn-msg) { align-items: flex-end; }

.msg-bot :deep(.fv-rxn-morph) {
  background: color-mix(in srgb, var(--surface-2) 85%, transparent);
}

.msg-user :deep(.fv-rxn-morph) {
  background: var(--accent);
  color: var(--accent-ink);
  box-shadow: none;
}

.msg-user :deep(.fv-rxn-morph) :deep(.fv-rxn-text) { color: inherit; }
.msg-user :deep(.fv-rxn) { --rxn-ink: var(--accent-ink); }

.msg :deep(.fv-rxn-row) {
  min-height: 0;
  gap: 5px;
  margin-top: 5px;
}

.msg :deep(.fv-rxn-chip),
.msg :deep(.fv-rxn-add) {
  height: 27px;
  font-size: 11px;
}

.msg :deep(.fv-rxn-chip) { padding: 0 9px 0 7px; gap: 5px; }
.msg :deep(.fv-rxn-chip-e) { font-size: 14px; }
.msg :deep(.fv-rxn-add) { width: 27px; }
.msg :deep(.fv-rxn-actions) { padding: 8px 0 8px 4px; }
.msg :deep(.fv-rxn-actions[data-side="left"]) { padding: 8px 4px 8px 0; }
.msg :deep(.fv-rxn-action) { width: 24px; height: 24px; }

.chat-form {
  display: flex;
  flex: none;
  gap: 8px;
  padding: 10px 12px;
  border-top: 1px solid var(--line);
}

.chat-form input {
  min-width: 0;
  min-height: 36px;
  flex: 1;
  padding: 0 12px;
  border: 1px solid var(--line);
  border-radius: 9px;
  background: var(--surface);
  color: var(--ink);
  font: 12.5px/1.4 var(--font-sans);
}

.chat-form input:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}

.chat-send {
  min-width: 62px;
  min-height: 36px;
  padding: 0 12px;
  border: 0;
  border-radius: 9px;
  background: var(--accent);
  color: var(--accent-ink);
  font: 600 11px/1 var(--font-mono);
}

.chat-send:disabled {
  opacity: 0.4;
  cursor: default;
}

.chat[data-narrow="true"] .chat-tool:not(.chat-details-toggle) { display: none; }
.chat[data-narrow="true"] .chat-head { padding: 0 12px; }
.chat[data-narrow="true"] .chat-log { padding: 14px 12px; }
.chat[data-narrow="true"] .msg :deep(.fv-rxn) { width: min(100%, 260px); }

/* Details on a narrow slab: a sheet sized to that same slab. */
.chat-drawer {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  z-index: 3;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: var(--radius-md, 14px);
  background: var(--surface);
  box-shadow: 0 24px 60px -28px rgba(0, 0, 0, 0.6);
  translate: -50% 0;
}

.chat-drawer-head {
  display: flex;
  height: 58px;
  flex: none;
  align-items: center;
  gap: 8px;
  padding: 0 8px 0 14px;
  border-bottom: 1px solid var(--line);
  font-size: 13px;
  font-weight: 600;
  letter-spacing: -0.01em;
}

.chat-drawer-close {
  display: grid;
  width: 30px;
  height: 30px;
  margin-left: auto;
  flex: none;
  place-items: center;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--muted);
}

.chat-drawer-close:hover {
  background: var(--surface-2);
  color: var(--ink);
}

.chat-drawer-close svg {
  width: 15px;
  height: 15px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
}

.chat-drawer-body {
  min-height: 0;
  flex: 1;
}

.panels-reset {
  width: 100%;
  margin-bottom: var(--space-4);
}

@media (max-width: 640px) {
  /* Use the stage's own 20px padding so the slab fills the phone width. */
  .botcase {
    width: calc(100% + 40px);
    margin-inline: -20px;
  }

  .botcase-hint { display: none; }
}
</style>
