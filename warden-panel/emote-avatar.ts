// ASCII avatar frames adapted from pi-emote's emotes/ascii/fallback.yaml.
// Image avatar metadata mirrors pi-emote's emotes/default/emotes.json.
// Source: https://github.com/cgxeiji/pi-emote
// License: MIT, Copyright (c) 2026 Eiji Onchi.

import { renderKittyImageLine } from "./emote-image-renderer.ts";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export type AsciiEmoteState =
  | "hi"
  | "idle"
  | "think"
  | "talk"
  | "read"
  | "write"
  | "tool"
  | "failure"
  | "compact";

export type AsciiEmoteEntry =
  | string
  | ReadonlyArray<string>
  | Readonly<Record<string, string>>;

export type EmoteActivityState = AsciiEmoteState;

export type AsciiEmoteCatalogue = Readonly<Record<AsciiEmoteState, AsciiEmoteEntry>>;

export interface AsciiEmoteFrameSelection {
  sequenceIndex?: number;
  variant?: string;
  random?: () => number;
}

export type EmoteAvatarRendererKind = "ascii" | "image";

export interface EmoteAvatarRenderCapabilities {
  ascii?: boolean;
  image?: boolean;
}

export interface EmoteAvatarRenderOptions extends AsciiEmoteFrameSelection {
  capabilities?: EmoteAvatarRenderCapabilities;
  preferredRenderer?: EmoteAvatarRendererKind;
  widthCells?: number;
}

export interface AsciiEmoteAvatarRenderOutput {
  kind: "ascii";
  state: EmoteActivityState;
  lines: string[];
}

export interface ImageEmoteAvatarRenderOutput {
  kind: "image";
  state: EmoteActivityState;
  imagePath: string;
  lines: string[];
  fallbackLines: string[];
}

export type EmoteAvatarRenderOutput = AsciiEmoteAvatarRenderOutput | ImageEmoteAvatarRenderOutput;

const PI_EMOTE_ASCII_CATALOGUE: AsciiEmoteCatalogue = {
  hi: { default: "(^ ◡ ^)/" },
  idle: { default: "(• ◡ •)", blink: "(- ◡ -)" },
  think: { default: "(• _ •)?", hard: "(-᷅ _ -᷄)๑" },
  talk: {
    close: "(• _ •)",
    open_small: "(• . •)",
    open_medium: "(• o •)",
    open_wide: "(• O •)",
  },
  read: ["( ╭ರᴥ•́)", "( ╭ರᴥ•)"],
  write: ["( ｡ ｡).φ", "( ｡ ｡)φ."],
  tool: ["( • ω•)n", "( • ω•)m"],
  failure: "( ° Д°)#",
  compact: "(-᷅ _ -᷄;)",
} as const;

const PI_EMOTE_IMAGE_CATALOGUE: AsciiEmoteCatalogue = {
  hi: ["emotes/pi-emote/default/hi/hi1.png", "emotes/pi-emote/default/hi/hi2.png"],
  idle: {
    default: "emotes/pi-emote/default/idle/idle.png",
    blink: "emotes/pi-emote/default/idle/idle_blink.png",
  },
  think: {
    default: "emotes/pi-emote/default/think/think.png",
    hard: "emotes/pi-emote/default/think/think_hard.png",
  },
  talk: {
    close: "emotes/pi-emote/default/talk/talk_close.png",
    open_small: "emotes/pi-emote/default/talk/talk_small.png",
    open_medium: "emotes/pi-emote/default/talk/talk_mid.png",
    open_wide: "emotes/pi-emote/default/talk/talk_wide.png",
  },
  read: ["emotes/pi-emote/default/read/read1.png", "emotes/pi-emote/default/read/read2.png"],
  write: ["emotes/pi-emote/default/write/write1.png", "emotes/pi-emote/default/write/write2.png"],
  tool: ["emotes/pi-emote/default/tool/tool1.png", "emotes/pi-emote/default/tool/tool2.png"],
  failure: ["emotes/pi-emote/default/failure/failure1.png", "emotes/pi-emote/default/failure/failure2.png"],
  compact: "emotes/pi-emote/default/compact/compact1.png",
} as const;

const MODULE_DIR = dirname(fileURLToPath(import.meta.url));
const PACKAGE_ROOT = resolve(MODULE_DIR, "..");

const TALK_FRAME_WEIGHTS = [
  { variant: "close", weight: 0.15 },
  { variant: "open_small", weight: 0.30 },
  { variant: "open_medium", weight: 0.35 },
  { variant: "open_wide", weight: 0.20 },
] as const;

function isFrameList(entry: AsciiEmoteEntry): entry is ReadonlyArray<string> {
  return Array.isArray(entry);
}

function defaultFrameForEntry(entry: AsciiEmoteEntry): string {
  if (typeof entry === "string") return entry;
  if (isFrameList(entry)) return entry[0] ?? defaultFrameForEntry(PI_EMOTE_ASCII_CATALOGUE.idle);
  return entry.default ?? Object.values(entry)[0] ?? defaultFrameForEntry(PI_EMOTE_ASCII_CATALOGUE.idle);
}

function normalizeSequenceIndex(sequenceIndex: number | undefined, frameCount: number): number {
  if (frameCount <= 0) return 0;
  const integerIndex = Math.trunc(sequenceIndex ?? 0);
  return ((integerIndex % frameCount) + frameCount) % frameCount;
}

function normalizedRandom(random: (() => number) | undefined): number {
  const value = random?.() ?? 0;
  if (!Number.isFinite(value)) return 0;
  return Math.min(Math.max(value, 0), Number.EPSILON + 1) % 1;
}

function selectWeightedTalkVariant(random: (() => number) | undefined): string {
  const roll = normalizedRandom(random);
  let threshold = 0;
  for (const frame of TALK_FRAME_WEIGHTS) {
    threshold += frame.weight;
    if (roll < threshold) return frame.variant;
  }
  return TALK_FRAME_WEIGHTS[TALK_FRAME_WEIGHTS.length - 1].variant;
}

export function selectAsciiEmoteFrame(
  state: AsciiEmoteState,
  selection: AsciiEmoteFrameSelection = {},
): string {
  const entry = PI_EMOTE_ASCII_CATALOGUE[state] ?? PI_EMOTE_ASCII_CATALOGUE.idle;
  if (typeof entry === "string") return entry;
  if (isFrameList(entry)) {
    return entry[normalizeSequenceIndex(selection.sequenceIndex, entry.length)] ?? defaultFrameForEntry(PI_EMOTE_ASCII_CATALOGUE.idle);
  }
  const variant = selection.random && state === "talk"
    ? selectWeightedTalkVariant(selection.random)
    : selection.variant;
  if (variant && entry[variant]) return entry[variant];
  return defaultFrameForEntry(entry);
}

export function getAsciiEmoteCatalogue(): AsciiEmoteCatalogue {
  return PI_EMOTE_ASCII_CATALOGUE;
}

export function getDefaultEmoteAvatarLines(): string[] {
  return [selectAsciiEmoteFrame("idle")];
}

export function classifyEmoteActivity(activity: string | undefined): EmoteActivityState {
  const normalized = activity?.trim().toLowerCase() ?? "";
  if (!normalized) return "idle";

  if (/\b(read|reading)\b/.test(normalized)) return "read";
  if (/\b(writ(e|ing)|edit(ing)?)\b/.test(normalized)) return "write";
  if (/\b(fail(?:ed|ure)?|error|exception|crash|broken)\b/.test(normalized)) return "failure";
  if (/\b(tool|terminal|bash|command|running)\b/.test(normalized)) return "tool";
  if (/\b(think|thinking|reason|reasoning|channeling)\b/.test(normalized)) return "think";
  if (/\b(compact|compacting|context)\b/.test(normalized)) return "compact";
  if (/\b(hi|hello|hey|greet(?:ing)?)\b/.test(normalized)) return "hi";
  if (/\b(talk|talking|answer(?:ing)?|respond(?:ing)?|reply(?:ing)?|conversation(?:al)?)\b/.test(normalized)) return "talk";

  return "idle";
}

function selectImageEmotePath(
  state: AsciiEmoteState,
  selection: AsciiEmoteFrameSelection = {},
): string {
  const entry = PI_EMOTE_IMAGE_CATALOGUE[state] ?? PI_EMOTE_IMAGE_CATALOGUE.idle;
  if (typeof entry === "string") return entry;
  if (isFrameList(entry)) {
    return entry[normalizeSequenceIndex(selection.sequenceIndex, entry.length)] ?? defaultFrameForEntry(PI_EMOTE_IMAGE_CATALOGUE.idle);
  }
  const variant = selection.random && state === "talk"
    ? selectWeightedTalkVariant(selection.random)
    : selection.variant;
  if (variant && entry[variant]) return entry[variant];
  return defaultFrameForEntry(entry);
}

function resolveImageEmotePath(imagePath: string): string {
  return resolve(PACKAGE_ROOT, imagePath);
}

export function renderEmoteAvatarForActivity(
  activity: string | undefined,
  options: EmoteAvatarRenderOptions = {},
): EmoteAvatarRenderOutput {
  const state = classifyEmoteActivity(activity);
  const fallbackLines = [selectAsciiEmoteFrame(state, options)];
  if (options.preferredRenderer === "image" && options.capabilities?.image === true) {
    const imagePath = resolveImageEmotePath(selectImageEmotePath(state, options));
    return {
      kind: "image",
      state,
      imagePath,
      lines: [renderKittyImageLine(imagePath, { widthCells: options.widthCells })],
      fallbackLines,
    };
  }
  return {
    kind: "ascii",
    state,
    lines: fallbackLines,
  };
}

export function getEmoteAvatarForActivity(activity: string | undefined): string[] {
  return renderEmoteAvatarForActivity(activity).lines;
}
