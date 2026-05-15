import { adaptPowerlineSegmentsToWardenStatus, type RenderedPowerlineSegment } from "./powerline-adapter.ts";
import { renderEmoteAvatarForActivity, type EmoteAvatarRenderOptions } from "./emote-avatar.ts";
import { renderWardenPanelLayout } from "./layout.ts";
import { renderWardenStatusCard } from "./status-card.ts";

export type WardenDisplayMode = "powerline" | "warden";
export type WardenEmoteMode = "default" | "ascii";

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
}

export interface WardenDisplayLines {
  topLines: string[];
  secondaryLines: string[];
}

const DEFAULT_AVATAR_WIDTH = 8;
const ANSI_PATTERN = /\x1b\[[0-9;]*m/g;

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

function avatarRenderOptionsForEmoteMode(input: WardenDisplayInput): EmoteAvatarRenderOptions | undefined {
  if (input.avatarRenderOptions) return input.avatarRenderOptions;
  const widthCells = input.avatarWidth ?? DEFAULT_AVATAR_WIDTH;
  if (input.emoteMode === "ascii") {
    return {
      capabilities: { ascii: true, image: false },
      preferredRenderer: "ascii",
      widthCells,
    };
  }

  return {
    capabilities: { ascii: true, image: input.imageCapable === true },
    preferredRenderer: "image",
    widthCells,
  };
}

export function renderWardenDisplayLines(input: WardenDisplayInput): WardenDisplayLines {
  if ((input.mode ?? "powerline") !== "warden") {
    return {
      topLines: input.legacyTopLines,
      secondaryLines: input.legacySecondaryLines,
    };
  }

  const statusInput = adaptPowerlineSegmentsToWardenStatus({
    renderedSegments: input.renderedSegments,
    activity: composeWardenActivity(input.statusActivity, input.activity),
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
