import { adaptPowerlineSegmentsToWardenStatus, type RenderedPowerlineSegment } from "./powerline-adapter.ts";
import { renderEmoteAvatarForActivity, type EmoteAvatarRenderOptions } from "./emote-avatar.ts";
import { renderWardenPanelLayout } from "./layout.ts";
import { renderWardenStatusCard } from "./status-card.ts";

export type WardenDisplayMode = "powerline" | "warden";
export type WardenImageEmoteProfile = "default" | "blue";
export type WardenEmoteMode = WardenImageEmoteProfile | "ascii";

export interface WardenDisplayInput {
  mode?: WardenDisplayMode;
  width: number;
  avatarWidth?: number;
  avatarLines?: string[];
  legacyTopLines: string[];
  legacySecondaryLines: string[];
  renderedSegments: RenderedPowerlineSegment[];
  activity?: string;
  statusActivity?: string;
  emoteMode?: WardenEmoteMode;
  imageCapable?: boolean;
  avatarRenderOptions?: EmoteAvatarRenderOptions;
  idleEmoteVariant?: string;
  idlePulseFrameIndex?: number | null;
}

export interface WardenDisplayLines {
  topLines: string[];
  secondaryLines: string[];
}

const DEFAULT_AVATAR_WIDTH = 8;
const ANSI_PATTERN = /\x1b\[[0-9;]*m/g;
const IDLE_PULSE_GLYPHS = ["", "", "", "", "", ""] as const;
const IDLE_PULSE_FRAME_MS = 120;
const IDLE_PULSE_SPIN_MS = [4_000, 12_000] as const;
const IDLE_PULSE_REST_MS = [10_000, 25_000] as const;

export type IdlePulseAnimationPhase = "spinning" | "resting";

export interface IdlePulseAnimationState {
  phase: IdlePulseAnimationPhase;
  phaseEndsAtMs: number;
  frameIndex: number;
}

export interface IdlePulseAnimationOptions {
  nowMs?: number;
  random?: () => number;
}

export interface IdlePulseAnimationStep {
  state: IdlePulseAnimationState;
  activity: string;
  nextDelayMs: number;
}

function present(value: string | undefined): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.replace(ANSI_PATTERN, "").trim();
  return trimmed ? value.trim() : undefined;
}

function spinnerTokenFromStatus(status: string): string | undefined {
  const spinnerMatch = status.match(/^(\S+)/);
  const spinner = spinnerMatch?.[1];
  if (!spinner) return undefined;
  if (ANSI_PATTERN.test(spinner) && !spinner.endsWith("\x1b[0m")) {
    ANSI_PATTERN.lastIndex = 0;
    return `${spinner}\x1b[0m`;
  }
  ANSI_PATTERN.lastIndex = 0;
  return spinner;
}

export function composeWardenActivity(statusActivity?: string, vibeActivity?: string): string | undefined {
  const status = present(statusActivity);
  const vibe = present(vibeActivity);
  if (!status) return vibe;
  if (!vibe) return status;

  const spinner = spinnerTokenFromStatus(status);
  return spinner ? `${spinner} ${vibe}` : vibe;
}

export function renderIdlePulseActivity(frameIndex: number | null | undefined = null): string {
  if (frameIndex === null || frameIndex === undefined) return "Idle";
  const integerIndex = Math.trunc(Number.isFinite(frameIndex) ? frameIndex : 0);
  const normalizedIndex = ((integerIndex % IDLE_PULSE_GLYPHS.length) + IDLE_PULSE_GLYPHS.length) % IDLE_PULSE_GLYPHS.length;
  return `Idle ${IDLE_PULSE_GLYPHS[normalizedIndex]}`;
}

function normalizedRandom(random: (() => number) | undefined): number {
  const value = random?.() ?? 0;
  if (!Number.isFinite(value)) return 0;
  return Math.min(Math.max(value, 0), Number.EPSILON + 1) % 1;
}

function randomInRange(random: (() => number) | undefined, range: readonly [number, number]): number {
  const [min, max] = range;
  return min + normalizedRandom(random) * (max - min);
}

function clampDelayMs(delayMs: number): number {
  if (!Number.isFinite(delayMs)) return 0;
  return Math.max(0, Math.ceil(delayMs));
}

export function createIdlePulseAnimationState(options: IdlePulseAnimationOptions = {}): IdlePulseAnimationState {
  const nowMs = options.nowMs ?? Date.now();
  return {
    phase: "spinning",
    phaseEndsAtMs: nowMs + randomInRange(options.random, IDLE_PULSE_SPIN_MS),
    frameIndex: 0,
  };
}

export function advanceIdlePulseAnimation(
  state: IdlePulseAnimationState,
  options: IdlePulseAnimationOptions = {},
): IdlePulseAnimationStep {
  const nowMs = options.nowMs ?? Date.now();

  if (state.phase === "spinning") {
    if (nowMs >= state.phaseEndsAtMs) {
      const restMs = randomInRange(options.random, IDLE_PULSE_REST_MS);
      return {
        state: {
          phase: "resting",
          phaseEndsAtMs: nowMs + restMs,
          frameIndex: 0,
        },
        activity: renderIdlePulseActivity(null),
        nextDelayMs: clampDelayMs(restMs),
      };
    }

    return {
      state: {
        ...state,
        frameIndex: state.frameIndex + 1,
      },
      activity: renderIdlePulseActivity(state.frameIndex),
      nextDelayMs: clampDelayMs(Math.min(IDLE_PULSE_FRAME_MS, state.phaseEndsAtMs - nowMs)),
    };
  }

  if (nowMs >= state.phaseEndsAtMs) {
    const spinMs = randomInRange(options.random, IDLE_PULSE_SPIN_MS);
    return {
      state: {
        phase: "spinning",
        phaseEndsAtMs: nowMs + spinMs,
        frameIndex: 1,
      },
      activity: renderIdlePulseActivity(0),
      nextDelayMs: IDLE_PULSE_FRAME_MS,
    };
  }

  return {
    state,
    activity: renderIdlePulseActivity(null),
    nextDelayMs: clampDelayMs(state.phaseEndsAtMs - nowMs),
  };
}

function avatarRenderOptionsForEmoteMode(input: WardenDisplayInput): EmoteAvatarRenderOptions | undefined {
  const widthCells = input.avatarWidth ?? DEFAULT_AVATAR_WIDTH;
  const baseOptions = input.emoteMode === "ascii"
    ? {
      capabilities: { ascii: true, image: false },
      preferredRenderer: "ascii" as const,
      widthCells,
    }
    : {
      capabilities: { ascii: true, image: input.imageCapable === true },
      preferredRenderer: "image" as const,
      profile: input.emoteMode ?? "default",
      widthCells,
    };

  return {
    ...baseOptions,
    ...input.avatarRenderOptions,
    variant: input.avatarRenderOptions?.variant ?? input.idleEmoteVariant,
  };
}

export function renderWardenDisplayLines(input: WardenDisplayInput): WardenDisplayLines {
  if ((input.mode ?? "powerline") !== "warden") {
    return {
      topLines: input.legacyTopLines,
      secondaryLines: input.legacySecondaryLines,
    };
  }

  const explicitActivity = present(input.activity);
  const composedActivity = composeWardenActivity(input.statusActivity, explicitActivity);
  const statusInput = adaptPowerlineSegmentsToWardenStatus({
    renderedSegments: input.renderedSegments,
    activity: explicitActivity ? composedActivity : renderIdlePulseActivity(input.idlePulseFrameIndex),
  });
  const statusRows = renderWardenStatusCard(statusInput);
  const avatarLines = input.avatarLines ?? renderEmoteAvatarForActivity(input.activity, avatarRenderOptionsForEmoteMode(input)).lines;
  const topLines = renderWardenPanelLayout({
    width: input.width,
    avatarWidth: input.avatarWidth ?? DEFAULT_AVATAR_WIDTH,
    avatarLines,
    statusRows,
  });

  return { topLines, secondaryLines: [] };
}
