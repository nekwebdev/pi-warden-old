import test from "node:test";
import assert from "node:assert/strict";
import { parseWardenDisplayCommand } from "../warden-panel/command.ts";

test("parseWardenDisplayCommand accepts preferred warden mode args", () => {
  assert.deepEqual(parseWardenDisplayCommand("display warden"), { kind: "displayMode", displayMode: "warden" });
  assert.deepEqual(parseWardenDisplayCommand("display-mode powerline"), { kind: "displayMode", displayMode: "powerline" });
});

test("parseWardenDisplayCommand accepts bare display mode for /warden", () => {
  assert.deepEqual(parseWardenDisplayCommand("warden"), { kind: "displayMode", displayMode: "warden" });
  assert.deepEqual(parseWardenDisplayCommand("powerline"), { kind: "displayMode", displayMode: "powerline" });
});

test("parseWardenDisplayCommand rejects unknown args", () => {
  assert.equal(parseWardenDisplayCommand("display bad"), null);
  assert.equal(parseWardenDisplayCommand(""), null);
});

test("parseWardenDisplayCommand accepts emote renderer mode args", () => {
  assert.deepEqual(parseWardenDisplayCommand("emote default"), { kind: "emoteMode", emoteMode: "default" });
  assert.deepEqual(parseWardenDisplayCommand("emote blue"), { kind: "emoteMode", emoteMode: "blue" });
  assert.deepEqual(parseWardenDisplayCommand("emote ascii"), { kind: "emoteMode", emoteMode: "ascii" });
});
