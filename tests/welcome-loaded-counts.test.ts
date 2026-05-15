import test from "node:test";
import assert from "node:assert/strict";

import { extractLoadedCountsFromResourceHost } from "../welcome.ts";

test("extractLoadedCountsFromResourceHost mirrors pi loaded resources from interactive mode", () => {
  const counts = extractLoadedCountsFromResourceHost({
    session: {
      resourceLoader: {
        getAgentsFiles: () => ({ agentsFiles: [{ path: "AGENTS.md" }, { path: "CLAUDE.md" }] }),
        getExtensions: () => ({ extensions: [{ path: "a" }, { path: "b" }, { path: "c" }] }),
        getSkills: () => ({ skills: [{ name: "plan" }, { name: "debug" }] }),
        getPrompts: () => ({ prompts: [{ name: "commit" }] }),
      },
      promptTemplates: [{ name: "commit" }, { name: "review" }],
    },
  });

  assert.deepEqual(counts, {
    contextFiles: 2,
    extensions: 3,
    skills: 2,
    promptTemplates: 2,
  });
});

test("extractLoadedCountsFromResourceHost falls back to resource loader prompts when session templates are unavailable", () => {
  const counts = extractLoadedCountsFromResourceHost({
    session: {
      resourceLoader: {
        getAgentsFiles: () => ({ agentsFiles: [] }),
        getExtensions: () => ({ extensions: [] }),
        getSkills: () => ({ skills: [] }),
        getPrompts: () => ({ prompts: [{ name: "ship" }, { name: "triage" }] }),
      },
    },
  });

  assert.equal(counts?.promptTemplates, 2);
});

test("extractLoadedCountsFromResourceHost returns null when resource loader shape is absent", () => {
  assert.equal(extractLoadedCountsFromResourceHost({}), null);
  assert.equal(extractLoadedCountsFromResourceHost(null), null);
});
