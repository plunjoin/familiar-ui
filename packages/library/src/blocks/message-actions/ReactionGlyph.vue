<script setup lang="ts">
import { computed, type CSSProperties } from 'vue'

/* Every emoji has a way of arriving: the rocket launches, the fire
 * flickers, the party popper bursts, the eyes glance. The motion plays
 * when a reaction lands on its chip, when you join a chip, and while
 * you rest on it in the pill. */
const KINDS: Record<string, string> = {
  '🚀': 'launch',
  '🔥': 'flicker',
  '🎉': 'confetti',
  '👀': 'glance',
  '✅': 'tick',
  '👍': 'nod',
  '😂': 'laugh',
  '😮': 'wow',
  '😢': 'droop',
  '🙏': 'bow',
  '❤️': 'beat',
  '🧡': 'beat',
  '💛': 'beat',
  '💚': 'beat',
  '💙': 'beat',
  '💜': 'beat',
}

const ANGLES = [0, 60, 120, 180, 240, 300]
const COLORS = ['#f5a524', '#e5484d', '#2f6bff', '#12a150', '#a855f7', '#f5a524']

const props = defineProps<{ emoji: string; play?: boolean }>()

const kind = computed(() => KINDS[props.emoji] ?? 'nod')

function bitStyle(angle: number, index: number): CSSProperties {
  return {
    '--a': `${angle + 15}deg`,
    '--c': COLORS[index % COLORS.length],
  } as CSSProperties
}
</script>

<template>
  <i class="fv-rxn-p" :data-k="kind" :data-play="play ? '' : undefined">
    {{ emoji }}
    <span v-if="play && kind === 'confetti'" class="fv-rxn-bits" aria-hidden="true">
      <b v-for="(angle, index) in ANGLES" :key="angle" :style="bitStyle(angle, index)" />
    </span>
  </i>
</template>
