import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { composeWardenActivity, renderWardenDisplayLines } from "../warden-panel/display.ts";

test("display seam preserves legacy powerline lines in powerline mode", () => {
  const rendered = renderWardenDisplayLines({
    mode: "powerline",
    width: 80,
    legacyTopLines: [" powerline top "],
    legacySecondaryLines: [" powerline secondary "],
    renderedSegments: [
      { id: "model", content: "gpt-5.5", visible: true },
    ],
    activity: "Working...",
  });

  assert.deepEqual(rendered, {
    topLines: [" powerline top "],
    secondaryLines: [" powerline secondary "],
  });
});

test("display seam can render warden lines from rendered powerline segments", () => {
  const rendered = renderWardenDisplayLines({
    mode: "warden",
    width: 48,
    avatarWidth: 8,
    avatarLines: ["(^_^)", "/| |\\"],
    legacyTopLines: [" powerline top "],
    legacySecondaryLines: [" powerline secondary "],
    renderedSegments: [
      { id: "model", content: "gpt-5.5", visible: true },
      { id: "thinking", content: "think:high", visible: true },
      { id: "context_pct", content: "ctx 42%", visible: true },
      { id: "git", content: "main *2", visible: true },
    ],
    activity: "Engaging warp drive...",
  });

  assert.deepEqual(rendered, {
    topLines: [
      "(^_^)    │ gpt-5.5 ◈ think:high ◈ ctx 42%",
      "/| |\\    │ ⟡ No MCP servers or extension status…",
      "         │ main *2",
      "         │ Engaging warp drive...",
    ],
    secondaryLines: [],
  });
});

test("display seam keeps four warden status rows even without activity", () => {
  const rendered = renderWardenDisplayLines({
    mode: "warden",
    width: 80,
    avatarWidth: 8,
    avatarLines: ["avatar"],
    legacyTopLines: [],
    legacySecondaryLines: [],
    renderedSegments: [
      { id: "model", content: "gpt-5.5", visible: true },
      { id: "cost", content: "(sub)", visible: true },
      { id: "extension_statuses", content: "", visible: false },
    ],
  });

  assert.deepEqual(rendered.topLines, [
    "avatar   │ gpt-5.5",
    "         │ ⟡ No MCP servers or extension statuses configured ⟡",
    "         │ ",
    "         │ ",
  ]);
});

test("display seam can move Pi's spinner into the warden activity row", () => {
  const rendered = renderWardenDisplayLines({
    mode: "warden",
    width: 80,
    avatarWidth: 8,
    avatarLines: ["avatar"],
    legacyTopLines: [],
    legacySecondaryLines: [],
    renderedSegments: [
      { id: "model", content: "gpt-5.5", visible: true },
    ],
    statusActivity: "⠏ Working...",
    activity: "Shaolin Switchblade Sync...",
  });

  assert.equal(rendered.topLines[3], "         │ ⠏ Shaolin Switchblade Sync...");
});

test("composeWardenActivity preserves ANSI color on the moved spinner without bleeding into vibe", () => {
  assert.equal(
    composeWardenActivity("\u001b[34m⠏ Working...\u001b[0m", "Shaolin Switchblade Sync..."),
    "\u001b[34m⠏\u001b[0m Shaolin Switchblade Sync...",
  );
});

test("display seam requests avatar output through renderer capability seam", () => {
  const rendered = renderWardenDisplayLines({
    mode: "warden",
    width: 40,
    avatarWidth: 8,
    avatarRenderOptions: {
      capabilities: { ascii: true, image: false },
      preferredRenderer: "image",
      sequenceIndex: 1,
    },
    legacyTopLines: [],
    legacySecondaryLines: [],
    renderedSegments: [
      { id: "model", content: "gpt-5.5", visible: true },
    ],
    activity: "reading file: README.md",
  });

  assert.equal(rendered.topLines[0], "( ╭ರᴥ•)  │ gpt-5.5");
});

test("display seam maps default emote mode to image with ASCII fallback", () => {
  const rendered = renderWardenDisplayLines({
    mode: "warden",
    emoteMode: "default",
    imageCapable: true,
    width: 80,
    avatarWidth: 8,
    legacyTopLines: [],
    legacySecondaryLines: [],
    renderedSegments: [
      { id: "model", content: "gpt-5.5", visible: true },
    ],
    activity: "thinking hard about approach",
  });

  const expectedPayload = readFileSync("emotes/pi-emote/default/think/think.png").toString("base64");
  assert.match(rendered.topLines[0], /^\x1b_G/);
  assert.equal(rendered.topLines[0].includes(expectedPayload.slice(0, 512)), true);
  assert.equal(rendered.topLines[0].includes("\x1b\\         │ gpt-5.5"), true);
});

test("display seam maps ascii emote mode to ASCII even when images are supported", () => {
  const rendered = renderWardenDisplayLines({
    mode: "warden",
    emoteMode: "ascii",
    imageCapable: true,
    width: 40,
    avatarWidth: 8,
    legacyTopLines: [],
    legacySecondaryLines: [],
    renderedSegments: [
      { id: "model", content: "gpt-5.5", visible: true },
    ],
    activity: "thinking hard about approach",
  });

  assert.equal(rendered.topLines[0], "(• _ •)? │ gpt-5.5");
});

test("display seam defaults to legacy powerline mode", () => {
  const rendered = renderWardenDisplayLines({
    width: 80,
    legacyTopLines: ["legacy"],
    legacySecondaryLines: [],
    renderedSegments: [],
  });

  assert.deepEqual(rendered, {
    topLines: ["legacy"],
    secondaryLines: [],
  });
});
