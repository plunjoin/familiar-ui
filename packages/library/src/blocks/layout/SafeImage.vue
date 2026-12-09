<script setup lang="ts">
/* ══ Safe Image ═══════════════════════════════════════════════════════════
 * An image that never shows a broken glyph. A missing or failed source
 * falls back to a quiet, accessible placeholder. Use it wherever the host
 * has cover art that may be an audio/video URL or may arrive late.
 */
import { computed, ref, watch } from 'vue'
import { ensureLayoutStyles } from './styles'
import type { SafeImageProps } from './types'

defineOptions({ name: 'SafeImage' })
ensureLayoutStyles()

const props = withDefaults(defineProps<SafeImageProps>(), {
  src: undefined,
  alt: '',
  fallback: 'image',
  fit: 'cover',
  loading: 'lazy',
  className: '',
  imageClassName: '',
})

const failed = ref(false)
watch(() => props.src, () => { failed.value = false })

const kind = computed(() => {
  if (props.fallback === 'none') return ''
  if (props.fallback !== 'image') return props.fallback
  const src = props.src || ''
  return /\.(mp3|wav|ogg|m4a|flac|aac)(\?|$)/i.test(src) ? 'music' : 'image'
})
const showImage = computed(() => !!props.src && !failed.value)
</script>

<template>
  <span class="fv-safe-image" :class="[className, `is-${fit}`]">
    <img
      v-if="showImage"
      :class="imageClassName"
      :src="src || undefined"
      :alt="alt"
      :loading="loading"
      decoding="async"
      @error="failed = true"
    />
    <span v-else-if="kind" class="fv-safe-image-fallback" :aria-label="alt || 'Image unavailable'" role="img">
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <template v-if="kind === 'music'">
          <path d="M9 18V5l10-2v13" />
          <circle cx="6" cy="18" r="3" />
          <circle cx="16" cy="16" r="3" />
        </template>
        <template v-else-if="kind === 'video'">
          <rect x="3" y="5" width="18" height="14" rx="3" />
          <path d="m10 9 5 3-5 3z" />
        </template>
        <template v-else>
          <rect x="3" y="4" width="18" height="16" rx="3" />
          <circle cx="8.5" cy="9.5" r="1.5" />
          <path d="m4 17 5-5 4 4 2-2 5 5" />
        </template>
      </svg>
    </span>
  </span>
</template>
