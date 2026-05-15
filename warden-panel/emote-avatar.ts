// ASCII avatar frames adapted from pi-emote's emotes/ascii/fallback.yaml.
// Source: https://github.com/cgxeiji/pi-emote
// License: MIT, Copyright (c) 2026 Eiji Onchi.

const PI_EMOTE_ASCII_FRAMES = {
  idle: ["(• ◡ •)"],
  read: ["( ╭ರᴥ•́)", "( ╭ರᴥ•)"],
  write: ["( ｡ ｡).φ", "( ｡ ｡)φ."],
  tool: ["( • ω•)n", "( • ω•)m"],
  think: ["(• _ •)?"],
} as const;

export function getDefaultEmoteAvatarLines(): string[] {
  return [...PI_EMOTE_ASCII_FRAMES.idle];
}

export function getEmoteAvatarForActivity(activity: string | undefined): string[] {
  if (!activity) return getDefaultEmoteAvatarLines();

  const normalized = activity.toLowerCase();
  if (/\bread(ing)?\b/.test(normalized)) return [PI_EMOTE_ASCII_FRAMES.read[0]];
  if (/\b(writ(e|ing)|edit(ing)?)\b/.test(normalized)) return [PI_EMOTE_ASCII_FRAMES.write[0]];
  if (/\b(tool|terminal|bash|command|running)\b/.test(normalized)) return [PI_EMOTE_ASCII_FRAMES.tool[0]];
  if (/\b(think|reason|channeling)\b/.test(normalized)) return [PI_EMOTE_ASCII_FRAMES.think[0]];

  return getDefaultEmoteAvatarLines();
}
