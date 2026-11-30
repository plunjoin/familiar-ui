<script setup lang="ts">
defineProps<{
  id: string;
  index: string;
  title: string;
  packageName: string;
  description: string;
  sourceUrl: string;
  license?: string;
}>();
</script>

<template>
  <section :id="id" class="lab" :aria-labelledby="`${id}-title`">
    <div class="wrap">
      <header class="lab-head">
        <span class="lab-index">{{ index }} / {{ packageName }}</span>
        <div>
          <h2 :id="`${id}-title`" class="lab-title">{{ title }}</h2>
          <p class="lab-package">{{ packageName }}</p>
          <p class="lab-desc">{{ description }}</p>
        </div>
      </header>
      <div class="lab-body">
        <div class="lab-stage">
          <slot name="stage" />
        </div>
        <aside class="lab-panel" :aria-label="`${title} controls`">
          <slot name="controls" />
        </aside>
      </div>
    </div>
  </section>
</template>
