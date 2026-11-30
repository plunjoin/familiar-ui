/* Built-in vector icon presets, drawn in the overlay ink colour. */

export const PRESET_ICON_SVGS = {
  mi: '<svg viewBox="0 0 1024 1024" width="100%" height="100%" fill="currentColor"><path d="M230 689V363c0-15.5 12.5-28 28-28h267c60.8 0 110 49.2 110 110v244h-95V460c0-21.5-17.5-39-39-39H325v268h-95zm160-196h92v196h-92V493zm310-158h94v354h-94V335z"/></svg>',
  nike: '<svg viewBox="0 0 1024 1024" width="100%" height="100%" fill="currentColor"><text x="515" y="470" text-anchor="middle" font-family="\'Arial Black\', Impact, sans-serif" font-weight="900" font-style="italic" font-size="185" letter-spacing="-6">NIKE</text><path d="M310 488c-60 80-88 162-38 204 50 40 156 4 263-46l330-154c-307 86-460 123-517 96-38-18-50-58-38-100z"/></svg>',
  music: '<svg viewBox="0 0 1024 1024" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="68" stroke-linecap="round" stroke-linejoin="round"><path d="M 713 642 A 225 225 0 1 1 425 332" /><path d="M 612 572 A 105 105 0 1 1 595 475" /><path d="M 582 468 Q 505 315 585 255 Q 648 215 682 275" /></svg>',
  wechat: '<svg viewBox="0 0 1024 1024" width="100%" height="100%"><g fill="currentColor"><ellipse cx="435" cy="455" rx="215" ry="178"/><polygon points="295,575 248,660 360,605"/></g><circle cx="365" cy="420" r="26" fill="var(--jb-eye-color, #18c84b)"/><circle cx="498" cy="420" r="26" fill="var(--jb-eye-color, #18c84b)"/><g fill="currentColor"><ellipse cx="625" cy="590" rx="178" ry="148"/><polygon points="735,685 782,755 680,712"/></g><circle cx="568" cy="560" r="22" fill="var(--jb-eye-color, #18c84b)"/><circle cx="682" cy="560" r="22" fill="var(--jb-eye-color, #18c84b)"/></svg>',
  ins: '<svg viewBox="0 0 1024 1024" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="58" stroke-linecap="round" stroke-linejoin="round"><path d="M355 355l55-65h204l55 65h61c33 0 60 27 60 60v270c0 33-27 60-60 60H294c-33 0-60-27-60-60V415c0-33 27-60 60-60h61z"/><circle cx="512" cy="548" r="122"/><circle cx="695" cy="438" r="28" fill="currentColor" stroke="none"/></svg>',
  fb: '<svg viewBox="0 0 1024 1024" width="100%" height="100%" fill="currentColor"><path d="M455 835V545h-83V435h83v-85c0-88 52-135 137-135h90v107h-67c-31 0-47 16-47 50v63h108l-16 110h-92v290H455z"/></svg>',
  play: '<svg viewBox="0 0 24 24" width="100%" height="100%" fill="currentColor"><polygon points="6,4 20,12 6,20"/></svg>',
  heart: '<svg viewBox="0 0 24 24" width="100%" height="100%" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" width="100%" height="100%" fill="currentColor"><polygon points="13,2 3,14 12,14 11,22 21,10 12,10"/></svg>',
  sparkles: '<svg viewBox="0 0 24 24" width="100%" height="100%" fill="currentColor"><path d="M12 2L14.4 8.6L21 11L14.4 13.4L12 20L9.6 13.4L3 11L9.6 8.6L12 2Z"/><path d="M19 15L20 18L23 19L20 20L19 23L18 20L15 19L18 18L19 15Z"/></svg>',
  bell: '<svg viewBox="0 0 24 24" width="100%" height="100%" fill="currentColor"><path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/></svg>',
} as const

export type JellyIconName = keyof typeof PRESET_ICON_SVGS

/** SVG markup for a preset name, or an empty string for unknown/none. */
export function getPresetIconSvg(name: string): string {
  return (PRESET_ICON_SVGS as Record<string, string>)[name] ?? ''
}
