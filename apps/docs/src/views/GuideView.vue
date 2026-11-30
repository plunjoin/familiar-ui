<script setup lang="ts">
import { RouterLink } from '../router-shim'
</script>

<template>
  <main id="main" class="guide-page wrap" tabindex="-1">
    <p class="kicker">Guide</p>
    <h1>Install the library, then import only what you need.</h1>
    <p class="lede">
      Familiar Vue ships as one package with explicit subpath exports. Familiar is a peer dependency;
      the heavier shader engines stay in their own runtime families.
    </p>

    <section aria-labelledby="install-title">
      <h2 id="install-title">Install</h2>
      <pre><code>npm install familiar-vue</code></pre>
      <p>Your project needs Vue 3.5 or newer. The image family needs <code>three</code> and the metal family needs <code>@paper-design/shaders</code>; both are optional peers, so install one only when you import that family.</p>
    </section>

    <section aria-labelledby="import-title">
      <h2 id="import-title">Import</h2>
      <pre><code>import { BotAvatar } from 'familiar-vue/bots'
import { ThinkingOrb } from 'familiar-vue/orbs'</code></pre>
      <p>Subpaths keep engine code out of builds that do not use it. The root entry re-exports every family for convenience, which also pulls in every engine, so prefer the subpath imports in application code.</p>
    </section>

    <section aria-labelledby="contribute-title">
      <h2 id="contribute-title">Add a component</h2>
      <ol>
        <li>Create a family under <code>packages/library/src/blocks/&lt;name&gt;/</code> with an <code>index.ts</code> barrel.</li>
        <li>Add its entry to <code>vite.lib.config.ts</code> and the package's <code>exports</code> map.</li>
        <li>Create a demo in <code>apps/docs/src/demos/</code>.</li>
        <li>Create one metadata file in <code>apps/docs/src/registry/catalog/</code> and add it to the registry array.</li>
      </ol>
      <p>The catalog, filters, detail pages, navigation counts and install cards all derive from that one metadata entry.</p>
    </section>

    <section aria-labelledby="license-title">
      <h2 id="license-title">Licensing</h2>
      <p>The Familiar components are MIT. The Liquid Metal family imports an Apache-2.0 shader from <code>@paper-design/shaders</code>. Keep the package <code>LICENSE</code> and <code>NOTICE</code> when redistributing.</p>
    </section>

    <RouterLink class="button primary" to="/">Browse components</RouterLink>
  </main>
</template>
