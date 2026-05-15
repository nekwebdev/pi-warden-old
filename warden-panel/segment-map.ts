import type { WardenStatusRow, WardenStatusSegments } from "./status-card.ts";

export const WARDEN_SEGMENT_ROWS: Record<WardenStatusRow, Array<keyof WardenStatusSegments>> = {
  identity: ["model", "provider", "thinking", "autoCompact"],
  resource: ["context", "tokens", "cost"],
  project: ["git", "stash", "bashMode", "shellMode"],
};
