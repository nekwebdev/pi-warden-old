import type { WardenDisplayMode, WardenEmoteMode } from "./display.ts";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function normalizeWardenDisplayMode(value: unknown): WardenDisplayMode {
  if (typeof value !== "string") return "warden";
  const normalized = value.trim().toLowerCase();
  return normalized === "warden" || normalized === "powerline" ? normalized : "warden";
}

export function normalizeWardenEmoteMode(value: unknown): WardenEmoteMode {
  if (typeof value !== "string") return "default";
  const normalized = value.trim().toLowerCase();
  return normalized === "ascii" || normalized === "default" || normalized === "blue" ? normalized : "default";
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

export function nextWardenEmoteModeSetting(
  existingPowerlineSetting: unknown,
  emote: WardenEmoteMode,
  currentPreset: string,
): unknown {
  if (isRecord(existingPowerlineSetting)) {
    return { ...existingPowerlineSetting, emote };
  }

  return {
    preset: typeof existingPowerlineSetting === "string" ? existingPowerlineSetting : currentPreset,
    emote,
  };
}
