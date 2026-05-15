import test from "node:test";
import assert from "node:assert/strict";
import { nextWardenDisplayModeSetting, nextWardenEmoteModeSetting, normalizeWardenDisplayMode, normalizeWardenEmoteMode } from "../warden-panel/config.ts";

test("normalizeWardenDisplayMode defaults to warden for pi-warden config", () => {
  assert.equal(normalizeWardenDisplayMode(undefined), "warden");
});

test("normalizeWardenDisplayMode accepts warden and powerline", () => {
  assert.equal(normalizeWardenDisplayMode("warden"), "warden");
  assert.equal(normalizeWardenDisplayMode("powerline"), "powerline");
});

test("normalizeWardenDisplayMode trims and lowercases strings", () => {
  assert.equal(normalizeWardenDisplayMode(" WARDEN "), "warden");
});

test("normalizeWardenDisplayMode rejects invalid values", () => {
  assert.equal(normalizeWardenDisplayMode("bad"), "warden");
  assert.equal(normalizeWardenDisplayMode(42), "warden");
});

test("nextWardenDisplayModeSetting preserves object settings", () => {
  const updated = nextWardenDisplayModeSetting(
    { preset: "compact", customItems: [{ id: "ci" }], mouseScroll: false },
    "warden",
    "default",
  );
  if (typeof updated !== "object" || updated === null || Array.isArray(updated)) {
    assert.fail("expected an object powerline setting");
  }

  assert.equal(updated.preset, "compact");
  assert.equal(updated.displayMode, "warden");
  assert.equal(updated.mouseScroll, false);
  assert.deepEqual(updated.customItems, [{ id: "ci" }]);
});

test("nextWardenDisplayModeSetting converts string presets to object settings", () => {
  assert.deepEqual(nextWardenDisplayModeSetting("compact", "warden", "compact"), {
    preset: "compact",
    displayMode: "warden",
  });
});

test("nextWardenDisplayModeSetting uses current preset when existing setting is absent", () => {
  assert.deepEqual(nextWardenDisplayModeSetting(undefined, "warden", "default"), {
    preset: "default",
    displayMode: "warden",
  });
});

test("normalizeWardenEmoteMode defaults to default with ASCII fallback", () => {
  assert.equal(normalizeWardenEmoteMode(undefined), "default");
  assert.equal(normalizeWardenEmoteMode(""), "default");
  assert.equal(normalizeWardenEmoteMode("bad"), "default");
});

test("normalizeWardenEmoteMode accepts default and ascii", () => {
  assert.equal(normalizeWardenEmoteMode(" DEFAULT "), "default");
  assert.equal(normalizeWardenEmoteMode("ASCII"), "ascii");
});

test("nextWardenEmoteModeSetting preserves object settings", () => {
  const updated = nextWardenEmoteModeSetting(
    { preset: "compact", displayMode: "warden", customItems: [{ id: "ci" }] },
    "ascii",
    "default",
  );
  if (typeof updated !== "object" || updated === null || Array.isArray(updated)) {
    assert.fail("expected an object powerline setting");
  }

  assert.equal(updated.preset, "compact");
  assert.equal(updated.displayMode, "warden");
  assert.equal(updated.emote, "ascii");
  assert.deepEqual(updated.customItems, [{ id: "ci" }]);
});

test("nextWardenEmoteModeSetting converts string presets to object settings", () => {
  assert.deepEqual(nextWardenEmoteModeSetting("compact", "default", "compact"), {
    preset: "compact",
    emote: "default",
  });
});
