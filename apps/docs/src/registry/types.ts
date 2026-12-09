import type { Component } from 'vue'

export type ComponentCategory =
  | 'Avatar'
  | 'Effect'
  | 'Image'
  | 'Forms'
  | 'Interface'
  | 'Status'

export interface PropDoc {
  name: string
  type: string
  defaultValue?: string
  description: string
}

export interface ComponentMeta {
  slug: string
  name: string
  packageName: string
  importPath: string
  importNames: string[]
  description: string
  longDescription: string
  category: ComponentCategory
  tags: string[]
  status: 'stable' | 'beta' | 'experimental'
  /** Shown in the gallery only: not a subpath of the published package. */
  internal?: boolean
  sourceUrl: string
  runtime: 'Canvas' | 'SVG' | 'WebGL' | 'DOM'
  license?: string
  featured?: boolean
  docs?: string
  props: PropDoc[]
  usage: string
  preview: {
    kind: 'bots' | 'cards' | 'copy-field' | 'dialog' | 'form' | 'gallery' | 'gooey' | 'image' | 'inputs' | 'jelly' | 'layout' | 'loading' | 'message-actions' | 'messages' | 'metal' | 'navigation' | 'orbs' | 'panels' | 'select' | 'sliders' | 'theme' | 'toast-stack' | 'tooltip'
    accent: string
  }
  demo: () => Promise<{ default: Component }>
}
