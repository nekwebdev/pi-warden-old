import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  advanceIdlePulseAnimation,
  composeWardenActivity,
  createIdlePulseAnimationState,
  renderIdlePulseActivity,
  renderWardenDisplayLines,
} from "../warden-panel/display.ts";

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
      "(^_^)    │ Engaging warp drive...",
      "/| |\\    │ gpt-5.5 ◈ think:high ◈ ctx 42%",
      "         │ ⟡ No MCP servers or extension status…",
      "         │ main *2",
    ],
    secondaryLines: [],
  });
});

test("idle pulse renders either Idle text or the full requested spin cycle after it", () => {
  assert.equal(renderIdlePulseActivity(null), "Idle");
  assert.deepEqual(
    Array.from({ length: 8 }, (_, index) => renderIdlePulseActivity(index)),
    [
      "Idle ",
      "Idle ",
      "Idle ",
      "Idle ",
      "Idle ",
      "Idle ",
      "Idle ",
      "Idle ",
    ],
  );
});

test("idle pulse animation spins for a randomized window then rests for a randomized window", () => {
  let state = createIdlePulseAnimationState({ nowMs: 1_000, random: () => 0 });
  assert.deepEqual(state, { phase: "spinning", phaseEndsAtMs: 5_000, frameIndex: 0 });

  let step = advanceIdlePulseAnimation(state, { nowMs: 1_000, random: () => 0.5 });
  assert.equal(step.activity, "Idle ");
  assert.equal(step.nextDelayMs, 120);
  assert.deepEqual(step.state, { phase: "spinning", phaseEndsAtMs: 5_000, frameIndex: 1 });

  step = advanceIdlePulseAnimation(step.state, { nowMs: 1_120, random: () => 0.5 });
  assert.equal(step.activity, "Idle ");
  assert.equal(step.nextDelayMs, 120);
  assert.deepEqual(step.state, { phase: "spinning", phaseEndsAtMs: 5_000, frameIndex: 2 });

  step = advanceIdlePulseAnimation(step.state, { nowMs: 5_000, random: () => 0 });
  assert.equal(step.activity, "Idle");
  assert.equal(step.nextDelayMs, 10_000);
  assert.deepEqual(step.state, { phase: "resting", phaseEndsAtMs: 15_000, frameIndex: 0 });

  step = advanceIdlePulseAnimation(step.state, { nowMs: 25_000, random: () => 0.5 });
  assert.equal(step.activity, "Idle ");
  assert.equal(step.nextDelayMs, 120);
  assert.deepEqual(step.state, { phase: "spinning", phaseEndsAtMs: 33_000, frameIndex: 1 });
});

test("display seam keeps four warden status rows and renders idle pulse without activity", () => {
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
    idlePulseFrameIndex: 3,
  });

  assert.deepEqual(rendered.topLines, [
    "avatar   │ Idle ",
    "         │ gpt-5.5",
    "         │ ⟡ No MCP servers or extension statuses configured ⟡",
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

  assert.equal(rendered.topLines[0], "avatar   │ ⠏ Shaolin Switchblade Sync...");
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

  assert.equal(rendered.topLines[0], "( ╭ರᴥ•)  │ reading file: README.md");
  assert.equal(rendered.topLines[1], "         │ gpt-5.5");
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
  assert.equal(rendered.topLines[0].includes("\x1b\\         │ thinking hard about approach"), true);
  assert.equal(rendered.topLines[1], "         │ gpt-5.5");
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

  assert.equal(rendered.topLines[0], "(• _ •)? │ thinking hard about approach");
  assert.equal(rendered.topLines[1], "         │ gpt-5.5");
});

test("display seam applies idle emote variant without overriding renderer capabilities", () => {
  const rendered = renderWardenDisplayLines({
    mode: "warden",
    emoteMode: "ascii",
    imageCapable: true,
    idleEmoteVariant: "blink",
    width: 40,
    avatarWidth: 8,
    legacyTopLines: [],
    legacySecondaryLines: [],
    renderedSegments: [
      { id: "model", content: "gpt-5.5", visible: true },
    ],
  });

  assert.equal(rendered.topLines[0], "(- ◡ -)  │ Idle");
  assert.equal(rendered.topLines[1], "         │ gpt-5.5");
});

test("display seam suppresses idle status activity even while idle animation is active", () => {
  const rendered = renderWardenDisplayLines({
    mode: "warden",
    emoteMode: "ascii",
    idleEmoteVariant: "blink",
    width: 40,
    avatarWidth: 8,
    legacyTopLines: [],
    legacySecondaryLines: [],
    renderedSegments: [
      { id: "model", content: "gpt-5.5", visible: true },
    ],
  });

  assert.equal(rendered.topLines[0], "(- ◡ -)  │ Idle");
  assert.equal(rendered.topLines[1], "         │ gpt-5.5");
});

test("display seam keeps explicit activity instead of idle status", () => {
  const rendered = renderWardenDisplayLines({
    mode: "warden",
    emoteMode: "ascii",
    idleEmoteVariant: "blink",
    width: 40,
    avatarWidth: 8,
    legacyTopLines: [],
    legacySecondaryLines: [],
    renderedSegments: [
      { id: "model", content: "gpt-5.5", visible: true },
    ],
    activity: "reading file: README.md",
  });

  assert.equal(rendered.topLines[0], "( ╭ರᴥ•́) │ reading file: README.md");
  assert.equal(rendered.topLines[1], "         │ gpt-5.5");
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
