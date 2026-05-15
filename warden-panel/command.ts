import type { WardenDisplayMode } from "./display.ts";

export type WardenCommandAction =
  | { kind: "displayMode"; displayMode: WardenDisplayMode };

export function parseWardenDisplayCommand(args: string): WardenCommandAction | null {
  const normalized = args.trim().toLowerCase();
  const match = /^(?:(?:display|display-mode)\s+)?(powerline|warden)$/.exec(normalized);
  if (!match) return null;

  return { kind: "displayMode", displayMode: match[1] as WardenDisplayMode };
}
