import test from "node:test";
import assert from "node:assert/strict";
import { getDefaultEmoteAvatarLines, getEmoteAvatarForActivity } from "../warden-panel/emote-avatar.ts";

test("default emote avatar uses vendored pi-emote idle fallback", () => {
  assert.deepEqual(getDefaultEmoteAvatarLines(), ["(• ◡ •)"]);
});

test("emote avatar selects tool/read/write states from activity text", () => {
  assert.deepEqual(getEmoteAvatarForActivity("reading file: README.md"), ["( ╭ರᴥ•́)"]);
  assert.deepEqual(getEmoteAvatarForActivity("writing file: index.ts"), ["( ｡ ｡).φ"]);
  assert.deepEqual(getEmoteAvatarForActivity("using terminal tool"), ["( • ω•)n"]);
});

test("emote avatar falls back to idle when activity is absent", () => {
  assert.deepEqual(getEmoteAvatarForActivity(undefined), ["(• ◡ •)"]);
});
