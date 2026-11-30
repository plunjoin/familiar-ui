# ResizablePanels (Vue 3)

Two or three panes on one slab, split by a hairline you can drag. Each divider owns one pair: the pair keeps its combined width and only the split moves. A pane stiffens at 72px, folds away past it, and snaps back on release. Set `minSidebarWidth` for a hard floor instead.

Panes take named slots — `sidebar`, `content`, `details` — and pass their live `width` and `index` to the slot. Without a slot, the pane renders the library's own skeleton.

## Usage

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { BotList } from 'familiar-vue/bots'
import { ResizablePanels } from 'familiar-vue/panels'

const selected = ref('nova')
</script>

<template>
  <ResizablePanels
    panels="3"
    :width="760"
    :height="560"
    :min-sidebar-width="88"
    :palette="{ ink: '#f2f2ef', slab: '#202024', accent: '#b8e986' }"
  >
    <template #sidebar="{ width }">
      <BotList
        v-model="selected"
        :items="assistants"
        surface="plain"
        :avatar-size="44"
        :compact-at="170"
      />
    </template>
    <template #content>
      <Conversation :bot="selected" />
    </template>
    <template #details="{ width }">
      <ConversationSettings :bot="selected" :width="width" />
    </template>
  </ResizablePanels>
</template>
```

## Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `panels` | `'2' \| '3'` | `'2'` | Three adds a Details pane. |
| `corner` | `number` | `20` | Slab corner radius in px. |
| `width` | `number` | `300` | Natural slab width in px; pane widths keep their proportions when it changes. |
| `height` | `number` | `180` | Slab height in px. |
| `minSidebarWidth` | `number` | — | Hard floor for the Sidebar. The divider stops exactly there, with no resistance or fold-away. |
| `palette` | `{ ink?, slab?, accent? }` | library tokens | Any CSS colour; `var()` is welcome. |

## Slots

| Slot | Scope | Notes |
| --- | --- | --- |
| `sidebar` | `{ width, index }` | The first pane. |
| `content` | `{ width, index }` | The middle (or only right) pane. |
| `details` | `{ width, index }` | The third pane when `panels="3"`. |

`width` updates live during a drag and a keyboard step, so slot content can collapse, truncate or reflow with the divider. Panes themselves clip rather than reflow; an inner element should own its own scroll.

## Events and handle

- `change` — `{ panels, widths }`, emitted on every committed drag, keyboard step and programmatic width change. Widths are rounded px, pane order left to right.
- Exposed `reset()` — restore the natural widths for the current pane count.
- Exposed `getWidths()` — the current pane widths in rounded px, left to right.
- Exposed `setPaneWidth(index, width)` — set one pane and take the difference from its neighbour (the next pane, or the previous one for the last pane). `0` folds it away; the change is committed and emits `change`. Use it for a header button that hides and restores the Details pane.

## Keyboard

Focus a divider and use `←` / `→` to move it by 8px. The pair's combined width never changes, and the panes after it share the remainder.

## Files

- `ResizablePanels.vue` — the component.
- `types.ts` — public props, change payload and handle.
- `styles.ts` — one-time stylesheet injection.
