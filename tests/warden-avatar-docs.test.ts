import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const readme = readFileSync("README.md", "utf8");

test("README documents supported warden avatar states", () => {
  for (const state of ["hi", "idle", "think", "talk", "read", "write", "tool", "failure", "compact"]) {
    assert.match(readme, new RegExp("\\\\| `" + state + "` \\\\|"));
  }
});

test("README includes pi-emote avatar parity matrix", () => {
  assert.match(readme, /### pi-emote avatar parity matrix/);
  assert.match(readme, /Implemented/);
  assert.match(readme, /emote: "default"/);
  assert.match(readme, /PI_WARDEN_EMOTE_IMAGES=1/);
  assert.match(readme, /pi-emote MIT license/);
});
