import test from "node:test";
import assert from "node:assert/strict";
import { selectWardenConfigSetting, selectWardenConfigWriteKey } from "../warden-panel/settings.ts";

test("selectWardenConfigSetting prefers warden settings", () => {
  const selected = selectWardenConfigSetting({
    powerline: { displayMode: "powerline" },
    warden: { displayMode: "warden" },
  });

  assert.deepEqual(selected, { displayMode: "warden" });
});

test("selectWardenConfigSetting falls back to powerline compatibility settings", () => {
  const selected = selectWardenConfigSetting({
    powerline: { displayMode: "powerline" },
  });

  assert.deepEqual(selected, { displayMode: "powerline" });
});

test("selectWardenConfigSetting returns undefined without either setting", () => {
  assert.equal(selectWardenConfigSetting({}), undefined);
});

test("selectWardenConfigWriteKey writes existing warden settings first", () => {
  assert.equal(selectWardenConfigWriteKey({ powerline: { preset: "compact" }, warden: { preset: "default" } }), "warden");
});

test("selectWardenConfigWriteKey preserves existing powerline compatibility settings", () => {
  assert.equal(selectWardenConfigWriteKey({ powerline: { preset: "compact" } }), "powerline");
});

test("selectWardenConfigWriteKey defaults new settings to the preferred warden key", () => {
  assert.equal(selectWardenConfigWriteKey({}), "warden");
});
