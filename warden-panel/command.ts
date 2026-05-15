import type { WardenDisplayMode, WardenEmoteMode } from "./display.ts";

export type WardenCommandAction =
  | { kind: "displayMode"; displayMode: WardenDisplayMode }
  | { kind: "emoteMode"; emoteMode: WardenEmoteMode };

export function parseWardenDisplayCommand(args: string): WardenCommandAction | null {
  const normalized = args.trim().toLowerCase();
  const emoteMatch = /^emote\s+(default|blue|ascii)$/.exec(normalized);
  if (emoteMatch) return { kind: "emoteMode", emoteMode: emoteMatch[1] as WardenEmoteMode };

  const match = /^(?:(?:display|display-mode)\s+)?(powerline|warden)$/.exec(normalized);
  if (!match) return null;

  return { kind: "displayMode", displayMode: match[1] as WardenDisplayMode };
}
