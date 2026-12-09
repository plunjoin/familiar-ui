<script setup lang="ts">
import { useId } from 'vue'

defineProps<{ kind: string; accent?: string }>()
const gradientId = `mark-${useId()}`
const clipId = `mark-clip-${useId()}`
</script>

<template>
  <svg class="component-mark" viewBox="0 0 240 160" role="img" aria-label="Component preview illustration">
    <defs>
      <linearGradient :id="gradientId" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#1b1d22" />
        <stop offset="1" stop-color="#0d0e11" />
      </linearGradient>
      <clipPath :id="clipId"><rect x="44" y="40" width="152" height="80" rx="12" /></clipPath>
    </defs>
    <rect width="240" height="160" rx="10" :fill="`url(#${gradientId})`" />
    <g stroke="#303238" stroke-width="1">
      <path v-for="n in 5" :key="`x${n}`" :d="`M${n * 40} 0V160`" />
      <path v-for="n in 3" :key="`y${n}`" :d="`M0 ${n * 40}H240`" />
    </g>

    <g v-if="kind === 'orbs'" fill="none" :stroke="accent" stroke-width="2">
      <circle cx="120" cy="80" r="34" opacity=".95" />
      <circle cx="120" cy="80" r="20" opacity=".55" />
      <circle cx="120" cy="46" r="3" :fill="accent" stroke="none" />
      <circle cx="149" cy="80" r="3" :fill="accent" stroke="none" />
      <circle cx="120" cy="114" r="3" :fill="accent" stroke="none" />
      <circle cx="91" cy="80" r="3" :fill="accent" stroke="none" />
    </g>
    <g v-else-if="kind === 'gooey'" :fill="accent">
      <circle cx="93" cy="80" r="27" />
      <circle cx="132" cy="80" r="27" />
      <rect x="93" y="53" width="39" height="54" />
      <circle cx="170" cy="80" r="13" opacity=".7" />
    </g>
    <g v-else-if="kind === 'cards'">
      <g fill="#1c1e24" :stroke="accent" stroke-width="1.5">
        <rect x="96" y="30" width="62" height="84" rx="8" transform="rotate(9 127 72)" opacity=".7" />
        <rect x="86" y="34" width="62" height="84" rx="8" transform="rotate(-6 117 76)" opacity=".85" />
        <rect x="78" y="40" width="62" height="84" rx="8" :fill="accent" fill-opacity=".9" stroke="none" />
      </g>
    </g>
    <g v-else-if="kind === 'bots'">
      <rect x="78" y="43" width="84" height="78" rx="30" :fill="accent" />
      <circle cx="104" cy="76" r="5" fill="#151417" />
      <circle cx="136" cy="76" r="5" fill="#151417" />
      <path d="M109 98Q120 106 131 98" fill="none" stroke="#151417" stroke-width="3" stroke-linecap="round" />
      <path d="M88 47L80 27M152 47L160 27" stroke="#151417" stroke-width="3" stroke-linecap="round" />
    </g>
    <g v-else-if="kind === 'sliders'">
      <rect x="34" y="66" width="172" height="28" rx="14" fill="#24262c" :stroke="accent" stroke-opacity=".35" />
      <rect x="34" y="66" width="104" height="28" rx="14" :fill="accent" fill-opacity=".92" />
      <circle cx="138" cy="80" r="17" :fill="accent" />
      <circle cx="138" cy="80" r="9" fill="#15171a" opacity=".55" />
      <g :stroke="accent" stroke-width="3" stroke-linecap="round" opacity=".65">
        <path v-for="n in 7" :key="n" :d="`M${30 + n * 8} 116v${(n % 3 + 1) * 7}`" />
      </g>
    </g>
    <g v-else-if="kind === 'inputs'">
      <rect x="48" y="60" width="144" height="38" rx="19" fill="#24262c" :stroke="accent" stroke-opacity=".55" />
      <rect x="62" y="74" width="2" height="10" :fill="accent" />
      <g :fill="accent" opacity=".55">
        <rect x="70" y="77" width="46" height="4" rx="2" />
        <rect x="120" y="77" width="28" height="4" rx="2" opacity=".6" />
      </g>
      <circle cx="168" cy="79" r="9" :fill="accent" />
      <path d="M164 79h8M169 75l4 4-4 4" fill="none" stroke="#15171a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
    </g>
    <g v-else-if="kind === 'metal'">
      <rect x="44" y="58" width="152" height="44" rx="22" fill="none" :stroke="accent" stroke-width="8" opacity=".9" />
      <rect x="60" y="66" width="120" height="28" rx="14" fill="#1d1f24" />
      <text x="120" y="85" text-anchor="middle" fill="#f2f2ef" font-family="system-ui" font-size="12">METAL</text>
    </g>
    <g v-else-if="kind === 'navigation'">
      <rect x="36" y="58" width="168" height="44" rx="22" fill="#1d1f24" :stroke="accent" stroke-opacity=".55" />
      <rect x="44" y="64" width="34" height="32" rx="16" :fill="accent" fill-opacity=".85" />
      <g :fill="accent" opacity=".8">
        <circle v-for="n in 4" :key="n" :cx="94 + (n - 1) * 26" cy="80" :r="n === 2 ? 7 : 5" :opacity="n === 2 ? 1 : 0.55" />
      </g>
    </g>
    <g v-else-if="kind === 'message-actions'">
      <rect x="50" y="36" width="140" height="32" rx="16" fill="#24262c" :stroke="accent" stroke-opacity=".55" />
      <g :fill="accent" opacity=".62">
        <rect x="66" y="49" width="62" height="5" rx="2.5" />
        <rect x="134" y="49" width="28" height="5" rx="2.5" opacity=".5" />
      </g>
      <g>
        <rect x="50" y="86" width="58" height="28" rx="14" fill="#24262c" :stroke="accent" stroke-opacity=".62" />
        <circle cx="68" cy="100" r="6" :fill="accent" opacity=".9" />
        <rect x="80" y="97" width="14" height="6" rx="3" :fill="accent" opacity=".6" />
        <rect x="116" y="86" width="56" height="28" rx="14" fill="#24262c" :stroke="accent" stroke-opacity=".32" />
        <circle cx="134" cy="100" r="6" :fill="accent" opacity=".55" />
        <rect x="146" y="97" width="14" height="6" rx="3" :fill="accent" opacity=".35" />
      </g>
      <circle cx="168" cy="60" r="5" :fill="accent" opacity=".95" />
      <path d="M110 74Q150 64 166 82" fill="none" :stroke="accent" stroke-opacity=".4" stroke-width="1.5" stroke-dasharray="2 3" />
    </g>
    <g v-else-if="kind === 'messages'">
      <rect x="48" y="40" width="86" height="22" rx="11" fill="#24262c" :stroke="accent" stroke-opacity=".4" />
      <rect x="60" y="49" width="52" height="4" rx="2" :fill="accent" opacity=".5" />
      <rect x="106" y="72" width="86" height="22" rx="11" :fill="accent" fill-opacity=".85" />
      <rect x="118" y="81" width="52" height="4" rx="2" fill="#15171a" opacity=".55" />
      <rect x="48" y="104" width="144" height="26" rx="13" fill="#1c1e24" :stroke="accent" stroke-opacity=".45" />
      <rect x="60" y="115" width="70" height="4" rx="2" :fill="accent" opacity=".35" />
      <circle cx="176" cy="117" r="7" :fill="accent" opacity=".9" />
    </g>
    <g v-else-if="kind === 'panels'">
      <rect x="44" y="42" width="152" height="76" rx="10" fill="#14161b" :stroke="accent" stroke-opacity=".5" />
      <g :fill="accent">
        <rect x="56" y="54" width="38" height="4" rx="2" opacity=".95" />
        <rect x="56" y="64" width="26" height="4" rx="2" opacity=".4" />
        <rect x="56" y="78" width="32" height="4" rx="2" opacity=".24" />
        <rect x="56" y="90" width="20" height="4" rx="2" opacity=".16" />
      </g>
      <path d="M104 48V112" :stroke="accent" stroke-opacity=".45" />
      <g :fill="accent" opacity=".6">
        <rect x="116" y="54" width="64" height="4" rx="2" />
        <rect x="116" y="64" width="50" height="4" rx="2" />
        <rect x="116" y="78" width="60" height="4" rx="2" />
        <rect x="116" y="90" width="42" height="4" rx="2" />
      </g>
      <rect x="101" y="66" width="6" height="28" rx="3" :fill="accent" />
    </g>
    <g v-else-if="kind === 'toast-stack'">
      <g :stroke="accent" stroke-width="1">
        <rect x="80" y="38" width="100" height="24" rx="9" fill="#1a1c21" stroke-opacity=".42" />
        <rect x="71" y="52" width="112" height="28" rx="11" fill="#1e2026" stroke-opacity=".55" />
      </g>
      <rect x="62" y="72" width="124" height="42" rx="14" fill="#24262c" :stroke="accent" stroke-opacity=".72" />
      <circle cx="80" cy="93" r="7" :fill="accent" />
      <path d="M76.5 93l2.5 2.5 4.5-5" fill="none" stroke="#15171a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
      <g :fill="accent" opacity=".62">
        <rect x="94" y="86" width="48" height="5" rx="2.5" />
        <rect x="94" y="96" width="34" height="4" rx="2" opacity=".55" />
      </g>
      <g :stroke="accent" stroke-opacity=".45" stroke-width="1.8" stroke-linecap="round">
        <path d="M166 90l6 6M172 90l-6 6" />
      </g>
    </g>
    <g v-else-if="kind === 'copy-field'">
      <rect x="52" y="40" width="136" height="80" rx="12" fill="#1c1e24" :stroke="accent" stroke-opacity=".4" />
      <path d="M52 62h136" :stroke="accent" stroke-opacity=".35" />
      <g :stroke="accent" stroke-width="2.4" stroke-linecap="round" opacity=".85">
        <path d="M64 74h34" opacity=".9" />
        <path d="M64 86h58" opacity=".55" />
        <path d="M64 98h44" opacity=".55" />
      </g>
      <g :stroke="accent" stroke-opacity=".8" stroke-width="1.6" fill="none">
        <rect x="158" y="72" width="13" height="13" rx="3" />
        <path d="M166 69.5v-1a3 3 0 0 0-3-3h-7a3 3 0 0 0-3 3v7a3 3 0 0 0 3 3h1" stroke-linecap="round" />
      </g>
      <path d="m159 87 3 3 6-7" fill="none" :stroke="accent" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
    </g>
    <g v-else-if="kind === 'theme'">
      <g :clip-path="`url(#${clipId})`">
        <rect x="44" y="40" width="152" height="80" fill="#14161b" />
        <circle cx="172" cy="58" r="44" fill="#f7f7f4" />
        <g fill="#5d626c">
          <rect x="58" y="56" width="46" height="5" rx="2.5" />
          <rect x="58" y="68" width="30" height="5" rx="2.5" opacity=".55" />
          <rect x="58" y="96" width="58" height="5" rx="2.5" opacity=".55" />
        </g>
        <g :stroke="accent" stroke-width="1.6" stroke-linecap="round" opacity=".9">
          <circle cx="172" cy="58" r="8" :fill="accent" stroke="none" />
          <path d="M172 44v-4M172 76v-4M158 58h-4M190 58h-4M162 48l-3-3M182 68l3 3M182 48l3-3M162 68l-3 3" />
        </g>
      </g>
      <rect x="44" y="40" width="152" height="80" rx="12" fill="none" stroke="#3a3d44" />
    </g>
    <g v-else-if="kind === 'jelly'">
      <ellipse cx="120" cy="118" rx="60" ry="9" :fill="accent" opacity=".22" />
      <rect x="48" y="48" width="144" height="56" rx="28" :fill="accent" />
      <rect x="48" y="48" width="144" height="28" rx="28" fill="#ffffff" opacity=".16" />
      <rect x="51" y="51" width="138" height="50" rx="25" fill="none" stroke="#ffffff" stroke-opacity=".62" stroke-width="1.6" />
      <path d="M66 62h62" stroke="#ffffff" stroke-opacity=".45" stroke-width="4.5" stroke-linecap="round" />
      <circle cx="173" cy="76" r="8" fill="#ffffff" opacity=".22" />
      <path d="M60 92c14 5 30 7 52 6" fill="none" stroke="#ffffff" stroke-opacity=".22" stroke-width="2" stroke-linecap="round" />
    </g>
    <g v-else-if="kind === 'loading'">
      <g :fill="accent" opacity=".5">
        <circle cx="70" cy="58" r="22" opacity=".45" />
        <circle cx="104" cy="44" r="18" opacity=".6" />
        <circle cx="146" cy="60" r="26" opacity=".5" />
        <circle cx="182" cy="48" r="20" opacity=".65" />
        <circle cx="94" cy="76" r="20" opacity=".4" />
        <circle cx="160" cy="88" r="22" opacity=".45" />
      </g>
      <circle cx="120" cy="72" r="17" fill="none" stroke="#303238" stroke-width="3.5" />
      <circle cx="120" cy="72" r="17" fill="none" :stroke="accent" stroke-width="3.5"
        stroke-linecap="round" stroke-dasharray="34 73" />
    </g>
    <g v-else-if="kind === 'dialog'">
      <rect x="58" y="34" width="124" height="92" rx="12" fill="#14161b" :stroke="accent" stroke-opacity=".55" />
      <rect x="70" y="48" width="62" height="6" rx="3" :fill="accent" />
      <g :fill="accent" opacity=".4">
        <rect x="70" y="64" width="96" height="4" rx="2" />
        <rect x="70" y="74" width="78" height="4" rx="2" />
        <rect x="70" y="84" width="88" height="4" rx="2" />
      </g>
      <rect x="122" y="100" width="44" height="14" rx="7" :fill="accent" />
    </g>
    <g v-else-if="kind === 'form'">
      <rect x="56" y="32" width="128" height="26" rx="9" fill="#1c1e24" :stroke="accent" stroke-opacity=".6" />
      <circle cx="72" cy="45" r="5" fill="none" :stroke="accent" stroke-width="1.8" />
      <path d="M76 49l4 4" :stroke="accent" stroke-width="1.8" stroke-linecap="round" />
      <rect x="86" y="43" width="52" height="4" rx="2" :fill="accent" opacity=".55" />
      <g :fill="accent">
        <rect x="58" y="74" width="12" height="12" rx="3" />
        <rect x="58" y="98" width="12" height="12" rx="3" />
        <rect x="132" y="74" width="12" height="12" rx="3" opacity=".35" />
        <rect x="132" y="98" width="12" height="12" rx="3" />
      </g>
      <g :fill="accent" opacity=".65">
        <rect x="78" y="77" width="42" height="5" rx="2.5" />
        <rect x="78" y="101" width="34" height="5" rx="2.5" />
        <rect x="152" y="77" width="32" height="5" rx="2.5" />
        <rect x="152" y="101" width="26" height="5" rx="2.5" />
      </g>
    </g>
    <g v-else-if="kind === 'select'">
      <rect x="62" y="30" width="116" height="26" rx="8" fill="#1c1e24" :stroke="accent" stroke-opacity=".6" />
      <rect x="74" y="41" width="52" height="4" rx="2" :fill="accent" opacity=".8" />
      <path d="M160 40l5 5 5-5" fill="none" :stroke="accent" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
      <g fill="#1c1e24" :stroke="accent" stroke-opacity=".35">
        <rect x="62" y="64" width="116" height="62" rx="10" />
      </g>
      <rect x="70" y="72" width="100" height="16" rx="6" :fill="accent" fill-opacity=".18" />
      <g :fill="accent" opacity=".6">
        <rect x="78" y="78" width="40" height="4" rx="2" />
        <rect x="78" y="96" width="34" height="4" rx="2" opacity=".6" />
        <rect x="78" y="112" width="46" height="4" rx="2" opacity=".4" />
      </g>
    </g>
    <g v-else-if="kind === 'tooltip'">
      <rect x="78" y="86" width="84" height="28" rx="8" fill="#1c1e24" :stroke="accent" stroke-opacity=".5" />
      <rect x="96" y="52" width="72" height="22" rx="8" :fill="accent" />
      <path d="M124 74l8 8h-16z" :fill="accent" />
      <rect x="108" y="61" width="48" height="4" rx="2" fill="#15171a" opacity=".7" />
    </g>
    <g v-else-if="kind === 'gallery'">
      <g fill="#1a1c22" :stroke="accent" stroke-opacity=".4">
        <rect x="48" y="38" width="44" height="34" rx="7" />
        <rect x="48" y="80" width="44" height="42" rx="7" />
        <rect x="98" y="38" width="40" height="52" rx="7" />
      </g>
      <g :fill="accent">
        <rect x="56" y="46" width="28" height="3.5" rx="1.75" opacity=".72" />
        <rect x="56" y="88" width="28" height="3.5" rx="1.75" opacity=".5" />
        <rect x="106" y="46" width="24" height="3.5" rx="1.75" opacity=".62" />
      </g>
      <rect x="140" y="46" width="56" height="72" rx="9" :fill="accent" fill-opacity=".16" :stroke="accent" stroke-opacity=".8" stroke-width="1.4" />
      <rect x="148" y="54" width="40" height="32" rx="5" :fill="accent" fill-opacity=".78" />
      <path d="M148 98h28M148 106h18" :stroke="accent" stroke-width="2.4" stroke-linecap="round" opacity=".75" />
      <path d="M130 68l10-10M133 58h7v7" fill="none" :stroke="accent" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity=".65" />
    </g>
    <g v-else-if="kind === 'layout'">
      <g fill="#1a1c22" :stroke="accent" stroke-opacity=".4">
        <rect x="44" y="34" width="38" height="48" rx="7" />
        <rect x="44" y="88" width="38" height="34" rx="7" />
        <rect x="90" y="34" width="38" height="34" rx="7" />
        <rect x="90" y="74" width="38" height="48" rx="7" />
      </g>
      <g :fill="accent">
        <rect x="51" y="42" width="24" height="3.5" rx="1.75" opacity=".72" />
        <rect x="51" y="96" width="24" height="3.5" rx="1.75" opacity=".5" />
        <rect x="97" y="42" width="24" height="3.5" rx="1.75" opacity=".62" />
        <rect x="97" y="82" width="24" height="3.5" rx="1.75" opacity=".44" />
      </g>
      <rect x="138" y="34" width="56" height="44" rx="9" fill="#1a1c22" :stroke="accent" stroke-opacity=".7" stroke-width="1.4" />
      <g :fill="accent" opacity=".85">
        <rect x="146" y="42" width="16" height="12" rx="4" />
        <rect x="168" y="42" width="18" height="12" rx="4" opacity=".55" />
      </g>
      <path d="M146 64h40" :stroke="accent" stroke-width="2.4" stroke-linecap="round" opacity=".7" />
      <rect x="138" y="86" width="56" height="36" rx="9" fill="#1a1c22" :stroke="accent" stroke-opacity=".7" stroke-width="1.4" />
      <rect x="146" y="94" width="22" height="8" rx="4" :fill="accent" opacity=".78" />
      <rect x="174" y="94" width="12" height="8" rx="4" :fill="accent" opacity=".35" />
      <path d="M138 100h-6M200 100h6" :stroke="accent" stroke-width="2.2" stroke-linecap="round" opacity=".55" />
    </g>
    <g v-else>
      <rect x="62" y="35" width="116" height="90" rx="8" fill="#101216" :stroke="accent" stroke-opacity=".55" />
      <g :fill="accent" opacity=".9">
        <rect v-for="n in 20" :key="n" :x="70 + ((n - 1) % 5) * 20" :y="43 + Math.floor((n - 1) / 5) * 20" width="16" height="16" :opacity="0.25 + (n % 4) * 0.18" />
      </g>
    </g>
  </svg>
</template>

<style scoped>
.component-mark { display: block; width: 100%; height: auto; }
</style>
