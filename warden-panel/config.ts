import type { WardenDisplayMode } from "./display.ts";

export function normalizeWardenDisplayMode(value: unknown): WardenDisplayMode {
  if (typeof value !== "string") return "powerline";
  const normalized = value.trim().toLowerCase();
  return normalized === "warden" || normalized === "powerline" ? normalized : "powerline";
}
