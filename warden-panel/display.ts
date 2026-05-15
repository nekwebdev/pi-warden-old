import { adaptPowerlineSegmentsToWardenStatus, type RenderedPowerlineSegment } from "./powerline-adapter.ts";
import { renderWardenPanelLayout } from "./layout.ts";
import { renderWardenStatusCard } from "./status-card.ts";

export type WardenDisplayMode = "powerline" | "warden";

export interface WardenDisplayInput {
  mode?: WardenDisplayMode;
  width: number;
  avatarWidth?: number;
  avatarLines?: string[];
  legacyTopLines: string[];
  legacySecondaryLines: string[];
  renderedSegments: RenderedPowerlineSegment[];
  activity?: string;
}

export interface WardenDisplayLines {
  topLines: string[];
  secondaryLines: string[];
}

const DEFAULT_AVATAR_LINES = ["◉_◉", "/| |\\"];
const DEFAULT_AVATAR_WIDTH = 8;

export function renderWardenDisplayLines(input: WardenDisplayInput): WardenDisplayLines {
  if ((input.mode ?? "powerline") !== "warden") {
    return {
      topLines: input.legacyTopLines,
      secondaryLines: input.legacySecondaryLines,
    };
  }

  const statusInput = adaptPowerlineSegmentsToWardenStatus({
    renderedSegments: input.renderedSegments,
    activity: input.activity,
  });
  const statusRows = renderWardenStatusCard(statusInput);
  const topLines = renderWardenPanelLayout({
    width: input.width,
    avatarWidth: input.avatarWidth ?? DEFAULT_AVATAR_WIDTH,
    avatarLines: input.avatarLines ?? DEFAULT_AVATAR_LINES,
    statusRows,
  });

  return { topLines, secondaryLines: [] };
}
