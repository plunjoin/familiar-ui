<script setup lang="ts">
import { computed, ref } from 'vue'
import LabSection from '../components/LabSection.vue'
import OptionScrubber, { type ScrubOption } from '../components/OptionScrubber.vue'
import { BotAvatar, BotList, botAvatarTypes, botAvatarPresets } from 'familiar-vue/bots'
import type {
  BotAvatarEyes,
  BotAvatarGlasses,
  BotAvatarHat,
  BotAvatarShading,
  BotAvatarState,
  BotAvatarType,
  BotListItem
} from 'familiar-vue/bots'

const states: Array<{ id: BotAvatarState; label: string }> = [
  { id: 'default', label: 'Idle' },
  { id: 'working', label: 'Working' },
  { id: 'sleeping', label: 'Sleeping' },
  { id: 'sleepy', label: 'sleepy' },
  { id: 'happy', label: 'happy' },
  { id: 'questioning', label: 'questioning' },
  { id: 'loving', label: 'loving' },
  { id: 'surprised', label: 'surprised' },
  { id: 'playful', label: 'playful' }
]

const type = ref<BotAvatarType>('droid')
const shading = ref<BotAvatarShading>('neon')
const eyes = ref<BotAvatarEyes>('default')
const hat = ref<BotAvatarHat>('none')
const glasses = ref<BotAvatarGlasses>('none')
const headphones = ref(false)
const bowTie = ref(false)
const scarf = ref(false)
const speed = ref(1)

// The renderer supports nine material treatments. Keep the demo in the
// same order as the public type so every supported shading is discoverable.
const shadings: BotAvatarShading[] = [
  'fabric',
  'plastic',
  'crisp',
  'smooth',
  'flat',
  'metal',
  'glass',
  'jelly',
  'neon'
]
const hats: BotAvatarHat[] = ['none', 'beret', 'beanie', 'party', 'crown', 'tophat', 'wizard', 'halo', 'flower']
const glassesOptions: BotAvatarGlasses[] = ['none', 'round', 'square', 'shades']
const eyesOptions: BotAvatarEyes[] = ['default', 'round', 'dot', 'happy', 'sleepy', 'angry', 'worried']

// 会话列表。头像就是上面的 BotAvatar，每条随便取一组参数。
// BotList 负责行样式、选择和键盘焦点，这里只描述数据。
const threads: BotListItem[] = [
  {
    id: 'google',
    name: 'Google AI Bot',
    preview: 'I have stopped the code changes...',
    meta: '09:41',
    unread: 2,
    avatar: {
      type: 'hexagon',
      shading: 'plastic',
      state: 'working',
      color: '#9a9aa2'
    }
  },
  {
    id: 'github',
    name: 'GitHub Bot',
    preview: 'Which one should I handle next?',
    meta: 'Yesterday',
    avatar: {
      type: 'circle',
      shading: 'metal',
      state: 'questioning',
      color: '#1a1a1a',
      glasses: 'square'
    }
  },
  {
    id: 'anime',
    name: 'Anime Model Training',
    preview: 'The address the New Bot asked about...',
    meta: 'Tuesday',
    avatar: {
      type: 'pill',
      shading: 'neon',
      state: 'playful',
      color: '#ff3355',
      hat: 'beanie'
    }
  },
  {
    id: 'weekly',
    name: 'Weekly Report Generation',
    preview: 'I have written the three items for this week...',
    meta: '周一',
    avatar: {
      type: 'cat',
      shading: 'fabric',
      state: 'happy',
      eyes: 'happy',
      hat: 'beret'
    }
  },
  {
    id: 'acrylic',
    name: 'Acrylic Studio Bot',
    preview: 'The jelly material is mixed and ready to pour...',
    meta: 'Monday',
    avatar: {
      type: 'circle',
      shading: 'jelly',
      state: 'happy',
      color: '#e1306c',
      glasses: 'round'
    }
  }
]

const selectedThread = ref('google')
const selectedName = computed(
  () => threads.find((thread) => thread.id === selectedThread.value)?.name ?? ''
)

function labelFor(id: BotAvatarType): string {
  return botAvatarPresets[id]?.label ?? id
}

const toOptions = (ids: string[]): ScrubOption[] => ids.map((value) => ({ value, label: value }))
const bodyOptions: ScrubOption[] = botAvatarTypes.map((id) => ({ value: id, label: labelFor(id) }))
const shadingOptions = toOptions(shadings)
const hatOptions = toOptions(hats)
const glassScrubOptions = toOptions(glassesOptions)
const eyeScrubOptions = toOptions(eyesOptions)
</script>

<template>
  <LabSection
    id="bots"
    index="03"
    title="Bot Avatars"
    package-name="bot-avatars"
    description="Eighteen 3D bodies drawn on a 2D canvas, with nine shading styles from plush fur to acrylic jelly and neon glow, blink-and-glance faces, accessories and idle / working / sleeping animations — plus a BotList roster with names, previews, timestamps, unread badges and selection."
    source-url="https://github.com"
  >
    <template #stage>
      <div class="bot-stage">
        <div class="bot-row">
          <div v-for="state in states" :key="state.id" class="bot-cell">
            <BotAvatar
              :type="type"
              :state="state.id"
              :size="80"
              :speed="speed"
              :shading="shading"
              :eyes="eyes"
              :hat="hat"
              :glasses="glasses"
              :headphones="headphones"
              :bow-tie="bowTie"
              :scarf="scarf"
            />
            <span class="bot-name">{{ labelFor(type) }}</span>
            <span class="bot-state">{{ state.label }}</span>
          </div>
        </div>
        <p class="bot-hint">Click any bot to make it hop and turn around.</p>

        <BotList
          v-model="selectedThread"
          class="thread-case"
          :items="threads"
          aria-label="Bot List"
        />
        <p class="bot-hint">
          {{ selectedThread ? `Selected · ${selectedName}` : 'Click a row to select a bot.' }}
        </p>
      </div>
    </template>

    <template #controls>
      <p class="panel-label">Avatar controls</p>

      <label class="control">
        <span class="control-head"><span>Body</span></span>
        <OptionScrubber v-model="type" :options="bodyOptions" aria-label="Body shape" />
      </label>

      <label class="control">
        <span class="control-head"><span>Shading</span></span>
        <OptionScrubber v-model="shading" :options="shadingOptions" aria-label="Shading" />
      </label>

      <div class="control-grid">
        <label class="control">
          <span class="control-head"><span>Hat</span></span>
          <OptionScrubber v-model="hat" :options="hatOptions" aria-label="Hat" />
        </label>

        <label class="control">
          <span class="control-head"><span>Glasses</span></span>
          <OptionScrubber v-model="glasses" :options="glassScrubOptions" aria-label="Glasses" />
        </label>

        <label class="control">
          <span class="control-head"><span>Eyes</span></span>
          <OptionScrubber v-model="eyes" :options="eyeScrubOptions" aria-label="Eyes" />
        </label>
      </div>

      <div class="switch-row">
        <span>Headphones</span>
        <input v-model="headphones" type="checkbox" aria-label="Headphones" />
      </div>
      <div class="switch-row">
        <span>Bow tie</span>
        <input v-model="bowTie" type="checkbox" aria-label="Bow tie" />
      </div>
      <div class="switch-row">
        <span>Scarf</span>
        <input v-model="scarf" type="checkbox" aria-label="Scarf" />
      </div>

      <label class="control">
        <span class="control-head"><span>Speed</span><output>{{ speed.toFixed(2) }}×</output></span>
        <input v-model.number="speed" type="range" min="0.25" max="2" step="0.05" />
      </label>

      <p class="lab-note">
        Drag any picker sideways (or use its arrows, the wheel, or the ← → keys) to
        scroll through its options. Fabric bakes once per shape; plastic is lit per
        pixel. Each avatar gets its own blink seed.
      </p>
    </template>
  </LabSection>
</template>

<style scoped>
.bot-stage {
  display: flex;
  width: 100%;
  min-width: 0;
  flex-direction: column;
  align-items: center;
  gap: 22px;
}

.bot-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
}

.bot-cell {
  display: flex;
  width: 148px;
  min-height: 172px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  padding: 16px 8px 12px;
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: color-mix(in srgb, var(--surface-2) 62%, transparent);
}

.bot-name {
  margin-top: 8px;
  color: var(--ink);
  font-size: 11px;
  font-weight: 500;
}

.bot-state {
  color: var(--muted);
  font: 9px/1.35 "SFMono-Regular", Consolas, monospace;
  text-transform: uppercase;
  letter-spacing: 0.7px;
}

.bot-hint {
  margin: 0;
  color: var(--muted);
  font: 10px/1.5 "SFMono-Regular", Consolas, monospace;
}

.thread-case {
  width: 100%;
  max-width: 428px;
  text-align: left;
}

.control-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.control-grid .control {
  min-width: 0;
}

@media (max-width: 540px) {
  .bot-cell {
    width: 132px;
    min-height: 158px;
  }
}
</style>
