import { textStream } from './catalog/text-stream'
import { botAvatars } from './catalog/bot-avatars'
import { cardDeck } from './catalog/card-deck'
import { copyField } from './catalog/copy-field'
import { expressiveSlider } from './catalog/expressive-slider'
import { gallery } from './catalog/gallery'
import { imageStudio } from './catalog/image-studio'
import { inputField } from './catalog/input-field'
import { formControls } from './catalog/forms'
import { layout } from './catalog/layout'
import { liquidGooey } from './catalog/liquid-gooey'
import { liquidMetal } from './catalog/liquid-metal'
import { messageActions } from './catalog/message-actions'
import { messages } from './catalog/messages'
import { navigationBar } from './catalog/navigation-bar'
import { resizablePanels } from './catalog/resizable-panels'
import { themeReveal } from './catalog/theme-reveal'
import { thinkingOrbs } from './catalog/thinking-orbs'
import { toastStack } from './catalog/toast-stack'
import { loading } from './catalog/loading'
import { jellySurface } from './catalog/jelly'
import { dialog } from './catalog/dialog'
import { drawer } from './catalog/drawer'
import { progressRing } from './catalog/progress-ring'
import { select } from './catalog/select'
import { tooltip } from './catalog/tooltip'
import type { ComponentCategory, ComponentMeta } from './types'

export const registry: ComponentMeta[] = [
  textStream,
  thinkingOrbs,
  cardDeck,
  liquidGooey,
  botAvatars,
  liquidMetal,
  imageStudio,
  navigationBar,
  expressiveSlider,
  inputField,
  formControls,
  layout,
  messageActions,
  messages,
  resizablePanels,
  toastStack,
  themeReveal,
  copyField,
  loading,
  gallery,
  jellySurface,
  dialog,
  drawer,
  progressRing,
  select,
  tooltip,
]

export const categories: ComponentCategory[] = [...new Set(registry.map((entry) => entry.category))].sort()

export function getComponent(slug: string): ComponentMeta | undefined {
  return registry.find((entry) => entry.slug === slug)
}

export function searchComponents(query: string, category = 'All', runtime = 'All'): ComponentMeta[] {
  const needle = query.trim().toLowerCase()
  return registry.filter((entry) => {
    if (category !== 'All' && entry.category !== category) return false
    if (runtime !== 'All' && entry.runtime !== runtime) return false
    if (!needle) return true
    return [
      entry.name,
      entry.packageName,
      entry.description,
      entry.category,
      entry.runtime,
      ...entry.tags,
      ...entry.importNames,
    ].join(' ').toLowerCase().includes(needle)
  })
}

export type { ComponentCategory, ComponentMeta, PropDoc } from './types'
