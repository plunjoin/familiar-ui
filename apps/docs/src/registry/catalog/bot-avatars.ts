import type { ComponentMeta } from '../types'

export const botAvatars: ComponentMeta = {
  slug: "bot-avatars",
  name: 'Bot Avatars',
  packageName: "bot-avatars",
  importPath: "familiar-vue/bots",
  importNames: ["BotAvatar", "BotList"],
  description: 'Eighteen living canvas characters with nine shading styles, expressions, accessories and three agent states, plus a ready-made bot list.',
  longDescription:
    'Nine shading styles for plush, glossy, rim-lit, soft, unlit, liquid-metal, refractive glass, acrylic jelly and cyberpunk neon 3D bodies drawn on a 2D canvas, with blink-and-glance faces, hats, glasses, headphones and idle, working and sleeping animations. BotList wraps those characters in a roster with names, previews, timestamps, unread badges, single selection and dark mode. No WebGL or runtime framework beyond Vue.',
  category: 'Avatar',
  tags: ['avatar', 'canvas', 'character', 'agent'],
  status: 'stable',
  sourceUrl: 'https://github.com',
  runtime: 'Canvas',
  props: [
    { name: 'type', type: 'BotAvatarType', defaultValue: 'clover', description: 'One of eighteen body shapes.' },
    { name: 'state', type: 'default | working | sleeping | happy | sleepy | questioning | loving | surprised | playful', defaultValue: 'default', description: 'Agent activity state.' },
    { name: 'size', type: 'number | string', defaultValue: '64', description: 'Canvas layout size.' },
    { name: "shading", type: "fabric | plastic | crisp | smooth | flat | metal | glass | jelly | neon", defaultValue: "fabric", description: "Material renderer: plush, glossy, rim-lit, soft, unlit, liquid-metal, refractive glass, acrylic jelly, or cyberpunk neon." },
    { name: "interactive", type: "boolean", defaultValue: "true", description: "Pointer following and click hop." },
    { name: "items", type: "BotListItem[]", defaultValue: "—", description: "BotList rows: name, preview, avatar look, meta, unread and an optional href." },
    { name: "modelValue", type: "string", defaultValue: "—", description: "BotList selected row id; leave unset for uncontrolled selection." },
    { name: "avatarSize", type: "number | string", defaultValue: "48", description: "BotList avatar layout size." },
    { name: "surface", type: "card | plain", defaultValue: "card", description: "BotList rounded panel, or transparent for embedding." },
    { name: "gap", type: "number", defaultValue: "6", description: "BotList space between rows, in px." },
    { name: "divided", type: "boolean", defaultValue: "false", description: "BotList rule between rows." },
    { name: "compactAt", type: "number", defaultValue: "190", description: "BotList width at which rows fold to avatars alone, for a narrow rail." },
  ],
  usage: `<script setup lang="ts">
import { BotAvatar, BotList } from "familiar-vue/bots";
import type { BotListItem } from "familiar-vue/bots";

const threads: BotListItem[] = [
  {
    id: "design",
    name: "Design bot",
    preview: "Picked three type scales.",
    meta: "09:41",
    unread: 2,
    avatar: { type: "pill", shading: "neon", state: "working", color: "#ff3355" },
  },
];
</script>

<template>
  <BotAvatar type="clover" state="working" :size="64" />
  <BotList v-model="selected" :items="threads" />
</template>`,
  preview: { kind: "bots", accent: "#e8b86d" },
  demo: () => import("../../demos/BotsDemo.vue"),
};
