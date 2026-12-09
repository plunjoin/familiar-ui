# familiar-vue

Vue 3 ports of expressive canvas, SVG and WebGL interface components. Each family is available from its own subpath so consumers only pull the engines they use.

```bash
npm install familiar-vue
```

```ts
import { BotAvatar, BotList } from 'familiar-vue/bots'
import { ThinkingOrb } from 'familiar-vue/orbs'
```

The `image` and `jelly` families render with three.js, and `metal` uses a shader package. Install the one you import:

```bash
npm install three                  # familiar-vue/image, familiar-vue/jelly
npm install @paper-design/shaders  # familiar-vue/metal
```

`JellySurface` shares one WebGL renderer across every instance on the page. It has two finishes: `clear` (default) is real `MeshPhysicalMaterial` transmission — bevel geometry, a PMREM studio environment, an aspect-correct refracted backing and a rim highlight — while `finish="frosted"` is the analytic SDF material with a soft-diffused pigment body, Snell dispersion, bevel caustic and studio rim tubes. The default slot or `label`/`icon` overlay stays real DOM inside a native button in both.

The `cards`, `text-stream` and `loading` families ship their styles as a stylesheet; import it once in your app entry. The other families inject their own styles at runtime.

```ts
import 'familiar-vue/style.css'
```

```vue
<script setup lang="ts">
import { BotAvatar } from 'familiar-vue/bots'
</script>

<template>
  <BotAvatar type="clover" state="working" :size="64" />
</template>
```

## Available subpaths

| Subpath | Components |
| --- | --- |
| `familiar-vue/bots` | `BotAvatar`, `BotList` |
| `familiar-vue/cards` | `CardDeck` |
| `familiar-vue/dialog` | `Dialog` |
| `familiar-vue/gallery` | `GalleryGrid`, `MusicPlayer`, `VideoPlayer` |
| `familiar-vue/forms` | `SearchField`, `CheckboxGroup`, `ButtonGroup` |
| `familiar-vue/gooey` | `Liquid`, `LiquidItem` |
| `familiar-vue/image` | `ImageStudio` |
| `familiar-vue/drawer` | `Drawer` |
| `familiar-vue/inputs` | `InputField` |
| `familiar-vue/jelly` | `JellySurface` |
| `familiar-vue/loading` | `Loading`, `BreathingRing`, `CloudLoading` |
| `familiar-vue/message-actions` | `MessageActions` |
| `familiar-vue/messages` | `MessageThread`, `MessageComposer`, `MessageInbox`, `MessageSettings` |
| `familiar-vue/metal` | `MetalFx`, `MetalText`, `MetalBadge` |
| `familiar-vue/navigation` | `NavigationBar` |
| `familiar-vue/orbs` | `ThinkingOrb` |
| `familiar-vue/panels` | `ResizablePanels` |
| `familiar-vue/progress-ring` | `ProgressRing` |
| `familiar-vue/select` | `Select` |
| `familiar-vue/sliders` | `ExpressiveSlider` |
| `familiar-vue/theme-reveal` | `ThemeReveal` |
| `familiar-vue/toast-stack` | `ToastStack` |
| `familiar-vue/tooltip` | `Tooltip` |

```vue
<script setup lang="ts">
import { NavigationBar } from 'familiar-vue/navigation'
</script>

<template>
  <NavigationBar mode="dock" :magnify="1.35" :spread="2" />
</template>
```

`NavigationBar` combines four navigation behaviours behind one `mode` prop: `stretch` (icon bar), `jelly` (jelly tabs), `expand` (tab bar) and `dock` (magnifying dock). Use `items` for the tabs, `v-model` for controlled selection, and the `icon` slot for custom glyphs.

```vue
<script setup lang="ts">
import { BotList } from 'familiar-vue/bots'
import { ResizablePanels } from 'familiar-vue/panels'
</script>

<template>
  <ResizablePanels panels="3" :min-sidebar-width="88">
    <template #sidebar="{ width }">
      <BotList :items="assistants" surface="plain" :compact-at="170" />
    </template>
    <template #content>
      <Conversation />
    </template>
    <template #details="{ width }">
      <ConversationSettings :width="width" />
    </template>
  </ResizablePanels>
</template>
```

`ResizablePanels` splits two or three panes on one slab. Give a pane a named slot (`sidebar`, `content`, `details`) and it receives its live `width` and `index`; without one it shows the library's skeleton. Use `minSidebarWidth` for a hard floor, `palette` for colours, and `@change` for the committed split. The exposed handle can `reset()` the natural widths, read `getWidths()`, or `setPaneWidth(index, width)` to fold a pane away and bring it back from a header button.

```vue
<script setup lang="ts">
import { ToastStack } from 'familiar-vue/toast-stack'
</script>

<template>
  <ToastStack :peek="14" :gap="10" :corner="20" />
</template>
```

`ToastStack` keeps three notifications gathered at an edge: the newest in front, the two before it peeking out above it. Pointing at the stack fans it into a list on one spring, and dismissing a toast slides it away while the next one rises in at the front. Pass `toasts` for the starting three, `pool` for the replacements, `palette` for colours, and listen to `@dismiss` and `@action`; an item's `resolve` describes what an action turns it into in place.

```vue
<script setup lang="ts">
import { ThemeReveal } from 'familiar-vue/theme-reveal'
</script>

<template>
  <ThemeReveal v-model:theme="theme" :duration="480" origin="pointer">
    <template #default="{ theme, toggle }">
      <section class="panel" @click="toggle($event)">
        <button type="button" @click.stop="toggle($event)">
          {{ theme === 'dark' ? 'Light mode' : 'Dark mode' }}
        </button>
      </section>
    </template>
  </ThemeReveal>
</template>
```

`ThemeReveal` swaps a surface's palette inside a circle clipped to the surface's own snapshot, so the page around it never repaints. `origin` picks the pointer, centre or a corner; `direction` grows the incoming theme in or pulls the outgoing one out; `duration` and `easing` shape the circle. Bind `v-model:theme` to the current theme and write your palettes with `[data-theme]`; with reduced motion or no View Transitions, the swap is instant.

`vue` is a required peer dependency. `three` and `@paper-design/shaders` are optional peers: install them only if you import the image, jelly or metal family. The bots, cards, gallery, gooey, inputs, message-actions, messages, navigation, orbs, panels, sliders, theme-reveal and toast-stack families have no runtime dependency beyond Vue.

## License and attribution

MIT for the Vue ports and upstream MIT engines. See [LICENSE](./LICENSE) and [NOTICE](./NOTICE). The Liquid Metal family uses an Apache-2.0 shader from `@paper-design/shaders`.
