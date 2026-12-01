<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from '../router-shim'
import ComponentMark from '../components/ComponentMark.vue'
import HeroField from '../hero/HeroField.vue'
import { MOTIFS } from '../hero/motifs'
import { categories, registry, searchComponents } from '../registry'

const route = useRoute()
const router = useRouter()
const query = ref(String(route.query.q ?? ''))
const category = ref(String(route.query.category ?? 'All'))
const runtime = ref(String(route.query.runtime ?? 'All'))
const searchInput = ref<HTMLInputElement | null>(null)

const results = computed(() => searchComponents(query.value, category.value, runtime.value))
const counts = computed(() => ({
  all: registry.length,
  canvas: registry.filter((entry) => entry.runtime === 'Canvas').length,
  svg: registry.filter((entry) => entry.runtime === 'SVG').length,
  webgl: registry.filter((entry) => entry.runtime === 'WebGL').length,
  dom: registry.filter((entry) => entry.runtime === 'DOM').length,
}))
const runtimes = ['All', 'Canvas', 'SVG', 'WebGL', 'DOM'] as const

/** Which motif the hero showreel is currently showing. */
const heroIndex = ref(0)

/** The featured entries that the hero showreel has a motif for, in order. */
const heroRail = computed(() =>
  MOTIFS.map((motif, index) => ({
    motif,
    index,
    entry: registry.find((item) => item.slug === motif.slug),
  })),
)

watch([query, category, runtime], () => {
  router.replace({
    query: {
      ...(query.value ? { q: query.value } : {}),
      ...(category.value !== 'All' ? { category: category.value } : {}),
      ...(runtime.value !== 'All' ? { runtime: runtime.value } : {}),
    },
  })
})

watch(() => route.query, (next) => {
  query.value = String(next.q ?? '')
  category.value = String(next.category ?? 'All')
  runtime.value = String(next.runtime ?? 'All')
})

function onGlobalKey(event: KeyboardEvent) {
  const target = event.target as HTMLElement
  if (event.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) {
    event.preventDefault()
    searchInput.value?.focus()
  }
}
onMounted(() => window.addEventListener('keydown', onGlobalKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onGlobalKey))

function scrollToCatalog() {
  document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  searchInput.value?.focus({ preventScroll: true })
}
</script>

<template>
  <main id="main" class="catalog-page" tabindex="-1">
    <section class="hero" aria-labelledby="hero-title">
      <div class="hero-ambient" aria-hidden="true"></div>

      <div class="hero-inner wrap">
        <div class="hero-copy">
          <p class="kicker hero-kicker">
            <span class="hero-kicker-dot" aria-hidden="true"></span>
            Familiar component library
          </p>
          <h1 id="hero-title">Expressive interface pieces, ready to use.</h1>
          <p class="lede">
            Canvas, SVG and WebGL components. Browse a live example,
            copy the import, and ship it in your Vue app.
          </p>
          <div class="hero-actions">
            <button type="button" class="button primary" @click="scrollToCatalog">Browse components</button>
            <RouterLink class="button secondary" to="/guide">Read the guide</RouterLink>
          </div>
          <dl class="hero-facts">
            <div><dt>Components</dt><dd>{{ counts.all }}</dd></div>
            <div><dt>Frameworks</dt><dd>Familiar</dd></div>
          </dl>
        </div>

        <div class="hero-side">
          <div class="hero-stage">
            <HeroField @change="(i) => (heroIndex = i)" />
          </div>

          <nav class="hero-rail" aria-label="Featured component previews">
            <RouterLink
              v-for="item in heroRail"
              :key="item.motif.slug"
              class="rail-item"
              :class="{ active: item.index === heroIndex }"
              :to="`/components/${item.motif.slug}`"
              :aria-current="item.index === heroIndex ? 'true' : undefined"
            >
              <span class="rail-mark">
                <ComponentMark v-if="item.entry" :kind="item.entry.preview.kind" :accent="item.entry.preview.accent" />
              </span>
              <span class="rail-text">
                <span class="rail-name">{{ item.motif.label }}</span>
                <span class="rail-detail">{{ item.motif.detail }}</span>
              </span>
              <span class="rail-index">{{ String(item.index + 1).padStart(2, '0') }}</span>
            </RouterLink>
          </nav>
        </div>
      </div>

      <div class="hero-scroll" aria-hidden="true">
        <span class="hero-scroll-track"><span class="hero-scroll-thumb"></span></span>
      </div>
    </section>

    <section id="catalog" class="catalog wrap" aria-labelledby="catalog-title">
      <div class="section-head">
        <div>
          <p class="kicker">Catalog</p>
          <h2 id="catalog-title">Components</h2>
        </div>
        <p class="result-count" aria-live="polite">{{ results.length }} of {{ registry.length }} shown</p>
      </div>

      <div class="filters">
        <label class="search-field">
          <span class="sr-only">Search components</span>
          <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" /><path d="m13 13 4 4" /></svg>
          <input ref="searchInput" v-model="query" type="search" aria-label="Search components" placeholder="Search name, tag, or runtime" />
          <kbd aria-hidden="true">/</kbd>
        </label>
        <label class="select-field">
          <span class="sr-only">Filter by category</span>
          <select v-model="category">
            <option>All</option>
            <option v-for="item in categories" :key="item">{{ item }}</option>
          </select>
        </label>
        <div class="runtime-filters" role="group" aria-label="Filter by runtime">
          <button v-for="item in runtimes" :key="item" type="button" :aria-pressed="runtime === item" @click="runtime = item">
            {{ item }}
          </button>
        </div>
      </div>

      <div v-if="results.length" class="card-grid">
        <RouterLink v-for="entry in results" :key="entry.slug" class="component-card" :to="`/components/${entry.slug}`">
          <div class="card-visual"><ComponentMark :kind="entry.preview.kind" :accent="entry.preview.accent" /></div>
          <div class="card-body">
            <div class="card-heading">
              <h3>{{ entry.name }}</h3>
              <span class="runtime-tag">{{ entry.runtime }}</span>
            </div>
            <p>{{ entry.description }}</p>
            <div class="card-tags">
              <span v-for="tag in entry.tags.slice(0, 3)" :key="tag">{{ tag }}</span>
            </div>
          </div>
          <span class="card-import">{{ entry.internal ? 'internal' : entry.importPath }}</span>
        </RouterLink>
      </div>
      <div v-else class="empty-state">
        <h3>No components match those filters</h3>
        <p>Try a broader search, or clear the category and runtime filters.</p>
        <button type="button" class="button secondary" @click="query = ''; category = 'All'; runtime = 'All'">Clear filters</button>
      </div>
    </section>
  </main>
</template>
