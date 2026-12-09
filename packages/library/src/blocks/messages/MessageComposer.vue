<script setup lang="ts">
/* ══ Message composer — text, pictures and emoji in one box ══════════════
 *
 * The box is one surface. Pictures the reader has chosen sit above the
 * words as small shots, each with its own remove button; the emoji row
 * floats above the box and drops a glyph into the caret. Nothing sends
 * itself: pressing the button emits the draft and leaves the clearing to
 * the caller, so a failed send can keep what was written.
 */
import { computed, ref } from 'vue'
import { CloseIcon, EmojiIcon, ImageIcon } from './icons'
import { COMPOSER_EMOJI } from './emoji'
import { ensureMessagesStyles } from './styles'
import { usePageTheme } from './theme'
import type { MessageDraft, MessageImage, MessagesPalette } from './types'
import type { ReactionOption } from '../message-actions/types'

defineOptions({ name: 'MessageComposer' })
ensureMessagesStyles()

const props = defineProps({
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: 'Write a message' },
  disabled: { type: Boolean, default: false },
  sending: { type: Boolean, default: false },
  maxlength: { type: Number, default: 2000 },
  maxImages: { type: Number, default: 4 },
  emoji: { type: Array as () => ReactionOption[] | undefined, default: undefined },
  allowImages: { type: Boolean, default: true },
  allowEmoji: { type: Boolean, default: true },
  sendLabel: { type: String, default: 'Send' },
  sendingLabel: { type: String, default: 'Sending…' },
  /** Show how much of `maxlength` has been used, as "12/500". */
  counter: { type: Boolean, default: false },
  ariaLabel: { type: String, default: 'Message' },
  /** The message being answered. Shown as a quote the reader can dismiss. */
  replyTo: { type: String, default: '' },
  replyClearLabel: { type: String, default: 'Remove reply' },
  replyLocateLabel: { type: String, default: 'Show the message this answers' },
  palette: { type: Object as () => MessagesPalette | undefined, default: undefined },
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
  'update:replyTo': [value: string]
  /** The reader clicked the quote, asking to jump back to that message. */
  replyLocate: []
  submit: [draft: MessageDraft]
}>()

const box = ref<HTMLTextAreaElement | null>(null)
const file = ref<HTMLInputElement | null>(null)
const images = ref<MessageImage[]>([])
const emojiOpen = ref(false)
const theme = usePageTheme()

const emoji = computed(() => (props.emoji && props.emoji.length ? props.emoji : COMPOSER_EMOJI))
const canSend = computed(() => !props.disabled && !props.sending && (props.modelValue.trim().length > 0 || images.value.length > 0))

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

function grow() {
  const area = box.value
  if (!area) return
  area.style.height = 'auto'
  area.style.height = Math.min(area.scrollHeight, 160) + 'px'
}

function write(value: string) {
  emit('update:modelValue', value)
}

/** Drop the chosen emoji in at the caret, then put the caret back after it. */
function insertEmoji(glyph: string) {
  const area = box.value
  const current = props.modelValue
  const start = area?.selectionStart ?? current.length
  const end = area?.selectionEnd ?? current.length
  const next = (current.slice(0, start) + glyph + current.slice(end)).slice(0, props.maxlength)
  write(next)
  emojiOpen.value = false
  const caret = Math.min(start + glyph.length, next.length)
  requestAnimationFrame(() => {
    area?.focus()
    area?.setSelectionRange(caret, caret)
    grow()
  })
}

function addFiles(list: FileList | null) {
  if (!list) return
  const room = Math.max(0, props.maxImages - images.value.length)
  const next = [...images.value]
  for (const item of Array.from(list).slice(0, room)) {
    if (!item.type.startsWith('image/')) continue
    next.push({ url: URL.createObjectURL(item), alt: item.name })
  }
  images.value = next
  if (file.value) file.value.value = ''
}

/** A pasted picture joins the same row as one chosen from the file picker.
 *  Pasting is its own way in, so it does not depend on the upload button being
 *  offered. The server still decides whether the picture may be sent. */
function onPaste(event: ClipboardEvent) {
  if (props.disabled) return
  const items = event.clipboardData?.items
  if (!items) return
  const pictures: File[] = []
  for (const item of Array.from(items)) {
    if (item.kind === 'file' && item.type.startsWith('image/')) {
      const picture = item.getAsFile()
      if (picture) pictures.push(picture)
    }
  }
  if (!pictures.length) return
  event.preventDefault()
  const room = Math.max(0, props.maxImages - images.value.length)
  const next = [...images.value]
  for (const picture of pictures.slice(0, room)) {
    next.push({ url: URL.createObjectURL(picture), alt: picture.name || 'image' })
  }
  images.value = next
}

function removeImage(index: number) {
  const removed = images.value[index]
  if (removed?.url.startsWith('blob:')) URL.revokeObjectURL(removed.url)
  images.value = images.value.filter((_, at) => at !== index)
}

function submit() {
  if (!canSend.value) return
  const quote = props.replyTo.trim()
  emit('submit', {
    body: props.modelValue.trim(),
    images: images.value.map((image) => ({ ...image })),
    replyTo: quote || undefined,
  })
}

/** Drop the draft. The caller does this once a send has landed. */
function clear() {
  for (const image of images.value) {
    if (image.url.startsWith('blob:')) URL.revokeObjectURL(image.url)
  }
  images.value = []
  write('')
  if (box.value) box.value.style.height = 'auto'
}

defineExpose({ clear, images })
</script>

<template>
  <form class="fv-msg fv-msg-compose" :data-theme="theme" :style="paletteStyle" @submit.prevent="submit">
    <div v-if="replyTo" class="fv-msg-reply is-linked" role="button" tabindex="0" :aria-label="replyLocateLabel" @click="emit('replyLocate')" @keydown.enter.prevent="emit('replyLocate')">
      <span>{{ replyTo }}</span>
      <button type="button" :aria-label="replyClearLabel" @click.stop="emit('update:replyTo', '')"><CloseIcon /></button>
    </div>
    <div v-if="emojiOpen" class="fv-msg-emoji" role="listbox" :aria-label="ariaLabel">
      <button v-for="item in emoji" :key="item.emoji" type="button" role="option" :aria-label="item.label" :title="item.label" @click="insertEmoji(item.emoji)">{{ item.emoji }}</button>
    </div>
    <div class="fv-msg-compose-box">
      <div v-if="images.length" class="fv-msg-shots">
        <span v-for="(image, index) in images" :key="image.url" class="fv-msg-shot">
          <img :src="image.url" :alt="image.alt || ''" />
          <button type="button" :aria-label="image.alt || 'Remove'" @click="removeImage(index)"><CloseIcon /></button>
        </span>
      </div>
      <textarea
        ref="box"
        :value="modelValue"
        :maxlength="maxlength"
        :placeholder="placeholder"
        :aria-label="ariaLabel"
        :disabled="disabled"
        rows="1"
        @input="write(($event.target as HTMLTextAreaElement).value); grow()"
        @keydown.enter.exact.prevent="submit"
        @paste="onPaste"
      />
      <div class="fv-msg-tools">
        <button v-if="allowImages" type="button" class="fv-msg-tool" :disabled="disabled || images.length >= maxImages" aria-label="Add image" @click="file?.click()"><ImageIcon /></button>
        <button v-if="allowEmoji" type="button" class="fv-msg-tool" :disabled="disabled" aria-label="Add emoji" :aria-expanded="emojiOpen" @click="emojiOpen = !emojiOpen"><EmojiIcon /></button>
        <span v-if="counter" class="fv-msg-count">{{ modelValue.length }}/{{ maxlength }}</span>
        <button type="submit" class="fv-msg-send" :disabled="!canSend">{{ sending ? sendingLabel : sendLabel }}</button>
      </div>
    </div>
    <input ref="file" class="fv-msg-file" type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple tabindex="-1" @change="addFiles(($event.target as HTMLInputElement).files)" />
  </form>
</template>
