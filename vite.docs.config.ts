import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

const projectRoot = dirname(fileURLToPath(import.meta.url))
const docsRoot = resolve(projectRoot, 'apps/docs')
const libraryRoot = resolve(projectRoot, 'packages/library')

export default defineConfig({
  base: './',
  root: docsRoot,
  plugins: [vue()],
  resolve: {
    alias: [
      { find: /^familiar-vue$/, replacement: resolve(libraryRoot, 'src/index.ts') },
      { find: /^familiar-vue\/(text-stream|bots|cards|copy-field|gallery|forms|gooey|image|inputs|jelly|layout|message-actions|messages|metal|navigation|orbs|panels|sliders|theme-reveal|toast-stack|loading|dialog|drawer|progress-ring|select|tooltip)$/, replacement: resolve(libraryRoot, 'src/blocks/$1/index.ts') },
    ],
  },
  build: {
    outDir: resolve(projectRoot, 'dist'),
    emptyOutDir: true,
  },
  server: {
    host: '127.0.0.1',
    port: 5182,
  },
})
