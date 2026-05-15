import test from "node:test";
import assert from "node:assert/strict";

import { renderWardenStatusCard } from "../warden-panel/status-card.ts";

test("warden status card moves activity to the first fixed semantic row and shifts status rows down", () => {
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
      shellMode: "zsh·idle·pi-warden",
      path: "pi-warden",
    },
    extensionStatus: "🪃 auto",
    activity: "Engaging warp drive...",
  });

  assert.deepEqual(rows, [
    "Engaging warp drive...",
    "gpt-5.5 ◈ openai-codex ◈ think:high ◈ auto-compact:on ◈ ctx 42% ◈ ↑1.2k ↓800 ◈ $0.018",
    "🪃 auto",
    "pi-warden ◈ main *2 ?1 ◈ zsh·idle·pi-warden ◈ stash",
  ]);
});

test("warden status card renders extension placeholder and keeps blank activity row", () => {
  const rows = renderWardenStatusCard({
    segments: {
      model: "gpt-5.5",
      git: "main",
    },
  });

  assert.deepEqual(rows, [
    "",
    "gpt-5.5",
    "⟡ No MCP servers or extension statuses configured ⟡",
    "main",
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
    "",
    "gpt-5.5 ◈ Claude-style ◈ ctx 42% ◈ sub",
    "⟡ No MCP servers or extension statuses configured ⟡",
    "review",
  ]);
});
