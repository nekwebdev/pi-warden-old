import test from "node:test";
import assert from "node:assert/strict";

import { adaptPowerlineSegmentsToWardenStatus } from "../warden-panel/powerline-adapter.ts";

test("adapter maps known rendered powerline segments into warden semantic segment fields", () => {
  const adapted = adaptPowerlineSegmentsToWardenStatus({
    renderedSegments: [
      { id: "model", content: "\u001b[32mgpt-5.5\u001b[0m", visible: true },
      { id: "thinking", content: "think:high", visible: true },
      { id: "context_pct", content: "ctx 42%", visible: true },
      { id: "token_in", content: "↑1.2k", visible: true },
      { id: "token_out", content: "↓800", visible: true },
      { id: "cost", content: "$0.018", visible: true },
      { id: "git", content: "main *2 ?1", visible: true },
      { id: "shell_mode", content: "zsh · idle", visible: true },
    ],
    activity: "Engaging warp drive...",
  });

  assert.deepEqual(adapted, {
    segments: {
      model: "gpt-5.5",
      thinking: "think:high",
      context: "ctx 42%",
      tokens: "↑1.2k · ↓800",
      cost: "$0.018",
      git: "main *2 ?1",
      shellMode: "zsh · idle",
    },
    customItems: [],
    activity: "Engaging warp drive...",
  });
});

test("adapter ignores invisible and empty rendered segments", () => {
  const adapted = adaptPowerlineSegmentsToWardenStatus({
    renderedSegments: [
      { id: "model", content: "gpt-5.5", visible: true },
      { id: "git", content: "main", visible: false },
      { id: "cost", content: "   ", visible: true },
    ],
  });

  assert.deepEqual(adapted, {
    segments: { model: "gpt-5.5" },
    customItems: [],
  });
});

test("adapter preserves unknown and custom segments as semantic custom items", () => {
  const adapted = adaptPowerlineSegmentsToWardenStatus({
    renderedSegments: [
      { id: "path", content: "pi-warden", visible: true },
      { id: "hostname", content: "workstation", visible: true },
      { id: "time", content: "17:42", visible: true },
      { id: "custom:review", content: "review", visible: true },
      { id: "extension_statuses", content: "compact-policy:on", visible: true },
    ],
  });

  assert.deepEqual(adapted, {
    segments: {},
    customItems: [
      { row: "project", text: "pi-warden" },
      { row: "identity", text: "workstation" },
      { row: "resource", text: "17:42" },
      { row: "project", text: "review" },
      { row: "resource", text: "compact-policy:on" },
    ],
  });
});
