/**
 * Emits TypeScript declarations for the publishable package.
 *
 * vue-tsc reads packages/library/tsconfig.build.json, which writes every
 * declaration into dist/ (declarationDir). After that we add the flat
 * entry files the package exports map points at.
 */
import { existsSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'

const packageRoot = dirname(fileURLToPath(import.meta.url))
const root = resolve(packageRoot, '../..')
const output = join(packageRoot, 'dist')
const vueTsc = resolve(root, 'node_modules/vue-tsc/bin/vue-tsc.js')
const tscConfig = join(packageRoot, 'tsconfig.build.json')

if (!existsSync(vueTsc)) {
  throw new Error(`vue-tsc is not installed at ${vueTsc}`)
}

execFileSync(process.execPath, [vueTsc, '-p', tscConfig], { cwd: root, stdio: 'inherit' })

// Flat entry declarations for the public subpaths. The two families
// with a default export also re-export it so `import X from` type-checks.
const entries = [
  { flat: 'index.d.ts', source: 'index.d.ts', default: false },
  { flat: 'text-stream.d.ts', source: 'blocks/text-stream/index.d.ts', default: false },
  { flat: 'bots.d.ts', source: 'blocks/bots/index.d.ts', default: true },
  { flat: 'cards.d.ts', source: 'blocks/cards/index.d.ts', default: false },
  { flat: 'copy-field.d.ts', source: 'blocks/copy-field/index.d.ts', default: false },
  { flat: 'gallery.d.ts', source: 'blocks/gallery/index.d.ts', default: false },
  { flat: 'forms.d.ts', source: 'blocks/forms/index.d.ts', default: false },
  { flat: 'layout.d.ts', source: 'blocks/layout/index.d.ts', default: false },
  { flat: 'gooey.d.ts', source: 'blocks/gooey/index.d.ts', default: false },
  { flat: 'image.d.ts', source: 'blocks/image/index.d.ts', default: false },
  { flat: 'inputs.d.ts', source: 'blocks/inputs/index.d.ts', default: false },
  { flat: 'jelly.d.ts', source: 'blocks/jelly/index.d.ts', default: true },
  { flat: 'message-actions.d.ts', source: 'blocks/message-actions/index.d.ts', default: false },
  { flat: 'messages.d.ts', source: 'blocks/messages/index.d.ts', default: false },
  { flat: 'metal.d.ts', source: 'blocks/metal/index.d.ts', default: false },
  { flat: 'navigation.d.ts', source: 'blocks/navigation/index.d.ts', default: false },
  { flat: 'orbs.d.ts', source: 'blocks/orbs/index.d.ts', default: false },
  { flat: 'panels.d.ts', source: 'blocks/panels/index.d.ts', default: false },
  { flat: 'sliders.d.ts', source: 'blocks/sliders/index.d.ts', default: false },
  { flat: 'theme-reveal.d.ts', source: 'blocks/theme-reveal/index.d.ts', default: false },
  { flat: 'toast-stack.d.ts', source: 'blocks/toast-stack/index.d.ts', default: false },
  { flat: 'loading.d.ts', source: 'blocks/loading/index.d.ts', default: false },
  { flat: 'dialog.d.ts', source: 'blocks/dialog/index.d.ts', default: false },
  { flat: 'drawer.d.ts', source: 'blocks/drawer/index.d.ts', default: false },
  { flat: 'progress-ring.d.ts', source: 'blocks/progress-ring/index.d.ts', default: false },
  { flat: 'select.d.ts', source: 'blocks/select/index.d.ts', default: false },
  { flat: 'tooltip.d.ts', source: 'blocks/tooltip/index.d.ts', default: false },
]

for (const entry of entries) {
  const sourceFile = join(output, entry.source)
  if (!existsSync(sourceFile)) {
    throw new Error(`Missing generated declaration: ${sourceFile}`)
  }
  if (entry.flat === entry.source) continue
  const specifier = `./${entry.source.replace(/\.d\.ts$/, '.js')}`
  const lines = [`export * from '${specifier}'`]
  if (entry.default) lines.push(`export { default } from '${specifier}'`)
  writeFileSync(join(output, entry.flat), `${lines.join('\n')}\n`)
}

// A stale declaration tree would mask a failed emit, so make sure the
// emit really happened for every family.
for (const entry of entries) {
  if (!existsSync(join(output, entry.source))) throw new Error(`Emit incomplete: ${entry.source}`)
}

console.log('Declarations emitted for index, text-stream, bots, cards, copy-field, gallery, forms, layout, gooey, image, inputs, jelly, message-actions, messages, metal, navigation, orbs, panels, sliders, theme-reveal, toast-stack, loading, dialog, drawer, progress-ring, select and tooltip.')
