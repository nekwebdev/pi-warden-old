import test from "node:test";
import assert from "node:assert/strict";
import { normalizeWardenDisplayMode } from "../warden-panel/config.ts";

test("normalizeWardenDisplayMode defaults to powerline", () => {
  assert.equal(normalizeWardenDisplayMode(undefined), "powerline");
});

test("normalizeWardenDisplayMode accepts warden and powerline", () => {
  assert.equal(normalizeWardenDisplayMode("warden"), "warden");
  assert.equal(normalizeWardenDisplayMode("powerline"), "powerline");
});

test("normalizeWardenDisplayMode trims and lowercases strings", () => {
  assert.equal(normalizeWardenDisplayMode(" WARDEN "), "warden");
});

test("normalizeWardenDisplayMode rejects invalid values", () => {
  assert.equal(normalizeWardenDisplayMode("bad"), "powerline");
  assert.equal(normalizeWardenDisplayMode(42), "powerline");
});
