import test from "node:test";
import assert from "node:assert/strict";

import { renderWardenStatusCard } from "../warden-panel/status-card.ts";

test("warden status card groups segment values into semantic rows with activity last", () => {
  const rows = renderWardenStatusCard({
    segments: {
      model: "gpt-5.5",
      provider: "openai-codex",
      thinking: "think:high",
      autoCompact: "auto-compact:on",
      context: "ctx 42%",
      tokens: "↑1.2k ↓800",
      cost: "$0.018",
      git: "main *2 ?1",
      stash: "stash",
      bashMode: "bash",
    },
    activity: "Engaging warp drive...",
  });

  assert.deepEqual(rows, [
    "gpt-5.5 · openai-codex · think:high · auto-compact:on",
    "ctx 42% · ↑1.2k ↓800 · $0.018",
    "main *2 ?1 · stash · bash",
    "Engaging warp drive...",
  ]);
});

test("warden status card omits empty semantic rows and still keeps activity last", () => {
  const rows = renderWardenStatusCard({
    segments: {
      model: "gpt-5.5",
      git: "main",
    },
    activity: "Reading files",
  });

  assert.deepEqual(rows, [
    "gpt-5.5",
    "main",
    "Reading files",
  ]);
});

test("warden status card renders custom items in their requested semantic row", () => {
  const rows = renderWardenStatusCard({
    segments: {
      model: "gpt-5.5",
      context: "ctx 42%",
    },
    customItems: [
      { row: "identity", text: "Claude-style" },
      { row: "resource", text: "sub" },
      { row: "project", text: "review" },
    ],
  });

  assert.deepEqual(rows, [
    "gpt-5.5 · Claude-style",
    "ctx 42% · sub",
    "review",
  ]);
});
