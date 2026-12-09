import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

const projectRoot = dirname(fileURLToPath(import.meta.url))
const libRoot = resolve(projectRoot, 'packages/library')
const src = resolve(libRoot, 'src')

export default defineConfig({
  plugins: [vue()],
  build: {
    outDir: resolve(libRoot, 'dist'),
    emptyOutDir: true,
    sourcemap: true,
    cssCodeSplit: false,
    lib: {
      entry: {
        index: resolve(src, 'index.ts'),
        'text-stream': resolve(src, 'blocks/text-stream/index.ts'),
        bots: resolve(src, 'blocks/bots/index.ts'),
        cards: resolve(src, 'blocks/cards/index.ts'),
        'copy-field': resolve(src, 'blocks/copy-field/index.ts'),
        gallery: resolve(src, 'blocks/gallery/index.ts'),
        forms: resolve(src, 'blocks/forms/index.ts'),
        layout: resolve(src, 'blocks/layout/index.ts'),
        gooey: resolve(src, 'blocks/gooey/index.ts'),
        image: resolve(src, 'blocks/image/index.ts'),
        inputs: resolve(src, 'blocks/inputs/index.ts'),
        jelly: resolve(src, 'blocks/jelly/index.ts'),
        metal: resolve(src, 'blocks/metal/index.ts'),
        'message-actions': resolve(src, 'blocks/message-actions/index.ts'),
        messages: resolve(src, 'blocks/messages/index.ts'),
        navigation: resolve(src, 'blocks/navigation/index.ts'),
        'toast-stack': resolve(src, 'blocks/toast-stack/index.ts'),
        orbs: resolve(src, 'blocks/orbs/index.ts'),
        panels: resolve(src, 'blocks/panels/index.ts'),
        sliders: resolve(src, 'blocks/sliders/index.ts'),
        'theme-reveal': resolve(src, 'blocks/theme-reveal/index.ts'),
        loading: resolve(src, 'blocks/loading/index.ts'),
        dialog: resolve(src, 'blocks/dialog/index.ts'),
        drawer: resolve(src, 'blocks/drawer/index.ts'),
        'progress-ring': resolve(src, 'blocks/progress-ring/index.ts'),
        select: resolve(src, 'blocks/select/index.ts'),
        tooltip: resolve(src, 'blocks/tooltip/index.ts'),
      },
      formats: ['es', 'cjs'],
      fileName: (format, name) => `${name}.${format === 'es' ? 'js' : 'cjs'}`,
      cssFileName: 'familiar-vue',
    },
    rollupOptions: {
      external: ['vue', 'three', '@paper-design/shaders'],
      output: {
        assetFileNames: 'familiar-vue[extname]',
        exports: 'named',
      },
    },
  },
})
