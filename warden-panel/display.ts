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
  avatarActivity?: string;
  statusActivity?: string;
  emoteMode?: WardenEmoteMode;
  imageCapable?: boolean;
  avatarRenderOptions?: EmoteAvatarRenderOptions;
  idleEmoteVariant?: string;
}

export interface WardenDisplayLines {
  topLines: string[];
  secondaryLines: string[];
}

const DEFAULT_AVATAR_WIDTH = 8;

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

  const statusInput = adaptPowerlineSegmentsToWardenStatus({
    renderedSegments: input.renderedSegments,
    activity: input.statusActivity,
  });
  const statusRows = renderWardenStatusCard(statusInput);
  const avatarLines = input.avatarLines ?? renderEmoteAvatarForActivity(input.avatarActivity ?? input.activity, avatarRenderOptionsForEmoteMode(input)).lines;
  const topLines = renderWardenPanelLayout({
    width: input.width,
    avatarWidth: input.avatarWidth ?? DEFAULT_AVATAR_WIDTH,
    avatarLines,
    statusRows,
  });

  return { topLines, secondaryLines: [] };
}
