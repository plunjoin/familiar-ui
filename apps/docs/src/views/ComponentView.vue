<script setup lang="ts">
import { computed, defineAsyncComponent, ref, watch } from 'vue'
import { RouterLink, useRoute } from '../router-shim'
import { getComponent, registry } from '../registry'
import { theme } from '../composables/theme'
import type { ComponentMeta } from '../registry'

const route = useRoute()
const entry = computed<ComponentMeta | undefined>(() => getComponent(String(route.params.slug)))
const tab = ref<'demo' | 'api' | 'usage'>('demo')
const copied = ref(false)
const Demo = computed(() => entry.value ? defineAsyncComponent(entry.value.demo) : null)
const index = computed(() => registry.findIndex((item) => item.slug === entry.value?.slug))
const previous = computed(() => index.value > 0 ? registry[index.value - 1] : null)
const next = computed(() => index.value >= 0 && index.value < registry.length - 1 ? registry[index.value + 1] : null)

watch(() => route.params.slug, (slug) => {
  document.title = `${getComponent(String(slug))?.name ?? 'Component'} · Familiar Vue`
  tab.value = 'demo'
})

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    copied.value = true
    window.setTimeout(() => (copied.value = false), 1600)
  } catch {
    copied.value = false
  }
}
</script>

<template>
  <main v-if="entry" id="main" class="component-page" tabindex="-1">
    <nav class="breadcrumb wrap" aria-label="Breadcrumb">
      <RouterLink to="/">Components</RouterLink><span aria-hidden="true">/</span><span>{{ entry.name }}</span>
    </nav>

    <header class="component-hero wrap">
      <div>
        <p class="kicker">{{ entry.category }} · {{ entry.runtime }}</p>
        <h1>{{ entry.name }}</h1>
        <p class="lede">{{ entry.longDescription }}</p>
        <div class="component-meta">
          <span>{{ entry.status }}</span><span>{{ entry.license }}</span>
        </div>
      </div>
      <div v-if="entry.internal" class="install-card">
        <p>Internal</p>
        <code>Not part of the published package</code>
        <p>Preview</p>
        <code>Shown in this gallery and in the source tree only.</code>
      </div>
      <div v-else class="install-card">
        <p>Install</p>
        <code>npm i familiar-vue</code>
        <p>Import</p>
        <code>import { {{ entry.importNames.join(', ') }} } from '<span class="import-path">{{ entry.importPath }}</span>'</code>
        <button type="button" class="button primary" @click="copy(`import { ${entry.importNames.join(', ')} } from '${entry.importPath}'`)">
          {{ copied ? 'Copied' : 'Copy import' }}
        </button>
      </div>
    </header>

    <section class="detail wrap" aria-label="Component documentation">
      <div class="tabs" role="tablist" aria-label="Component sections">
        <button v-for="item in (['demo', 'api', 'usage'] as const)" :key="item" type="button" role="tab" :aria-selected="tab === item" @click="tab = item">
          {{ item === 'api' ? 'Props' : item[0].toUpperCase() + item.slice(1) }}
        </button>
      </div>

      <div v-if="tab === 'demo'" class="demo-shell" role="tabpanel">
        <Suspense>
          <component :is="Demo" :theme="theme" :key="entry.slug" />
          <template #fallback><p class="panel-message">Loading the live example…</p></template>
        </Suspense>
      </div>

      <div v-else-if="tab === 'api'" class="api-panel" role="tabpanel">
        <table>
          <thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead>
          <tbody>
            <tr v-for="prop in entry.props" :key="prop.name">
              <td><code>{{ prop.name }}</code></td><td><code>{{ prop.type }}</code></td><td>{{ prop.defaultValue ?? '—' }}</td><td>{{ prop.description }}</td>
            </tr>
          </tbody>
        </table>
        <p class="panel-note">More engine exports and power-user types are available from each subpath. See the package declarations for the full public surface.</p>
      </div>

      <div v-else class="usage-panel" role="tabpanel">
        <div class="code-head"><span>Example.vue</span><button type="button" @click="copy(entry.usage)">{{ copied ? 'Copied' : 'Copy code' }}</button></div>
        <pre><code>{{ entry.usage }}</code></pre>
      </div>
    </section>

    <nav class="pager wrap" aria-label="Component pagination">
      <RouterLink v-if="previous" :to="`/components/${previous.slug}`">← {{ previous.name }}</RouterLink>
      <span v-else></span>
      <RouterLink v-if="next" :to="`/components/${next.slug}`">{{ next.name }} →</RouterLink>
      <span v-else></span>
    </nav>
  </main>

  <main v-else id="main" class="not-found wrap" tabindex="-1">
    <p class="kicker">404</p>
    <h1>That component is not in the catalog</h1>
    <RouterLink class="button primary" to="/">Back to components</RouterLink>
  </main>
</template>
