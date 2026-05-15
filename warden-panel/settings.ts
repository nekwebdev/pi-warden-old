export interface WardenSettingsContainer {
  warden?: unknown;
  powerline?: unknown;
}

export type WardenConfigSettingKey = "warden" | "powerline";

function hasOwnSetting(settings: WardenSettingsContainer, key: WardenConfigSettingKey): boolean {
  return Object.prototype.hasOwnProperty.call(settings, key);
}

export function selectWardenConfigSetting(settings: WardenSettingsContainer): unknown {
  return settings.warden ?? settings.powerline;
}

export function selectWardenConfigWriteKey(settings: WardenSettingsContainer): WardenConfigSettingKey {
  if (hasOwnSetting(settings, "warden")) return "warden";
  if (hasOwnSetting(settings, "powerline")) return "powerline";
  return "warden";
}
