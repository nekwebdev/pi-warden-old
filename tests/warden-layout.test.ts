import test from "node:test";
import assert from "node:assert/strict";

import { renderWardenPanelLayout } from "../warden-panel/layout.ts";

test("warden layout renders avatar on the left and status rows on the right", () => {
  const rows = renderWardenPanelLayout({
    width: 48,
    avatarWidth: 8,
    avatarLines: ["(^_^)", "/| |\\", "/   /"],
    statusRows: [
      "gpt-5.5 · think:high",
      "ctx 42% · $0.018",
      "main *2 ?1",
      "Engaging warp drive...",
    ],
  });

  assert.deepEqual(rows, [
    "(^_^)    │ gpt-5.5 · think:high",
    "/| |\\    │ ctx 42% · $0.018",
    "/   /    │ main *2 ?1",
    "         │ Engaging warp drive...",
  ]);
});

test("warden layout pads shorter status column and keeps row count to the taller side", () => {
  const rows = renderWardenPanelLayout({
    width: 32,
    avatarWidth: 6,
    avatarLines: ["/\\_/\\", "( o.o )", " > ^ <"],
    statusRows: ["idle"],
  });

  assert.deepEqual(rows, [
    "/\\_/\\  │ idle",
    "( o.o… │ ",
    " > ^ < │ ",
  ]);
});

test("warden layout truncates status text to fit narrow widths", () => {
  const rows = renderWardenPanelLayout({
    width: 24,
    avatarWidth: 4,
    avatarLines: ["OwO"],
    statusRows: ["gpt-5.5 · openai-codex · think:high"],
  });

  assert.deepEqual(rows, [
    "OwO  │ gpt-5.5 · openai…",
  ]);
});

test("warden layout hides avatar column when width is too narrow for a split layout", () => {
  const rows = renderWardenPanelLayout({
    width: 12,
    avatarWidth: 8,
    avatarLines: ["(^_^)", "/| |\\"],
    statusRows: ["ctx 42%", "Working"],
  });

  assert.deepEqual(rows, ["ctx 42%", "Working"]);
});

test("warden layout resets ANSI color at row boundaries", () => {
  const rows = renderWardenPanelLayout({
    width: 48,
    avatarWidth: 8,
    avatarLines: ["avatar"],
    statusRows: ["\u001b[31mLSP Inactive", "main *4 +1"],
  });

  assert.equal(rows[0], "avatar   │ \u001b[31mLSP Inactive\u001b[0m");
  assert.equal(rows[1], "         │ main *4 +1");
});
