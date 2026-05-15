import type { WardenDisplayMode } from "./display.ts";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function normalizeWardenDisplayMode(value: unknown): WardenDisplayMode {
  if (typeof value !== "string") return "powerline";
  const normalized = value.trim().toLowerCase();
  return normalized === "warden" || normalized === "powerline" ? normalized : "powerline";
}

export function nextWardenDisplayModeSetting(
  existingPowerlineSetting: unknown,
  displayMode: WardenDisplayMode,
  currentPreset: string,
): unknown {
  if (isRecord(existingPowerlineSetting)) {
    return { ...existingPowerlineSetting, displayMode };
  }

  return {
    preset: typeof existingPowerlineSetting === "string" ? existingPowerlineSetting : currentPreset,
    displayMode,
  };
}
