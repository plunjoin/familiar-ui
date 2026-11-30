import type { ComponentMeta } from '../types'

export const resizablePanels: ComponentMeta = {
  slug: 'resizable-panels',
  name: 'Resizable Panels',
  packageName: 'resizable-panels',
  importPath: 'familiar-vue/panels',
  importNames: ['ResizablePanels'],
  internal: true,
  description:
    'Two or three panes on one slab. Named pane slots receive live widths, so a BotList sidebar can fold to avatars while the conversation and its Details settings keep their layout.',
  longDescription:
    'A split layout you can push around. Each pair of panes shares one hairline divider with a 16px grab strip: drag it and the two trade width, the pane under the pointer stiffens at 72px, and past that it folds away entirely. Releasing snaps back to the minimum. Set minSidebarWidth to give the Sidebar a hard floor instead — the divider stops there and cannot be pushed further. The three-pane layout adds a Details column, arrow keys nudge the focused divider, and panes clip rather than reflow. Each pane takes a named slot — sidebar, content and details — with its live width and index as slot props, so real content can collapse or reflow while the divider moves. The live example is an assistant workspace: a BotList in the Sidebar, the conversation in Content and its settings in Details. The 88px floor folds the list to avatars alone (unread dots kept), Details folds to an icon rail under 150px, and a button in the Content header folds Details away and restores its last width. When the slab itself is narrower than 620px it switches to two panes and opens Details as a sheet over it.',
  category: 'Interface',
  tags: ['panels', 'layout', 'split', 'drag', 'divider', 'resize', 'sidebar'],
  status: 'stable',
  sourceUrl: 'https://github.com',
  runtime: 'DOM',
  featured: false,
  props: [
    { name: 'panels', type: "'2' | '3'", defaultValue: "'2'", description: 'Two panes, or three with a Details pane.' },
    { name: 'corner', type: 'number', defaultValue: '20', description: 'Slab corner radius in px.' },
    { name: 'width', type: 'number', defaultValue: '300', description: 'Natural slab width in px; pane widths are kept in proportion when it changes.' },
    { name: 'height', type: 'number', defaultValue: '180', description: 'Slab height in px.' },
    { name: 'minSidebarWidth', type: 'number', description: 'Hard floor for the Sidebar pane in px; the divider stops there instead of resisting and folding. Omit for the default 72px behaviour.' },
    { name: 'palette', type: 'ResizablePanelsPalette', description: 'Ink, slab and accent colors.' },
  ],
  usage: `<script setup lang="ts">
import { ref, useTemplateRef } from "vue";
import { BotList } from "familiar-vue/bots";
import type { BotListItem } from "familiar-vue/bots";
import { ResizablePanels } from "familiar-vue/panels";
import type { ResizablePanelsHandle } from "familiar-vue/panels";

const assistants: BotListItem[] = [
  {
    id: "nova",
    name: "Nova",
    preview: "Release notes are ready.",
    avatar: { type: "droid", shading: "neon", state: "working" },
  },
];
const selected = ref("nova");
const detailsShown = ref(true);
const panelsEl = useTemplateRef<ResizablePanelsHandle>("panelsEl");

function toggleDetails() {
  panelsEl.value?.setPaneWidth(2, detailsShown.value ? 0 : 217);
  detailsShown.value = !detailsShown.value;
}
</script>

<template>
  <ResizablePanels
    ref="panelsEl"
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
      <!-- your conversation view, with a corner button for Details -->
      <Conversation :bot="selected" @toggle-details="toggleDetails" />
    </template>
    <template #details="{ width }">
      <!-- live width: fold the settings to an icon rail when it is tight -->
      <ConversationSettings :bot="selected" :width="width" />
    </template>
  </ResizablePanels>
</template>`,
  preview: { kind: 'panels', accent: '#9db4ff' },
  demo: () => import('../../demos/PanelsDemo.vue'),
}
