import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";

import {
  discoverMcpServers,
  formatMcpServersSection,
  parseMcpServerNames,
} from "../mcp-startup.ts";

test("parseMcpServerNames reads mcpServers object keys in file order", () => {
  const names = parseMcpServerNames({
    mcpServers: {
      filesystem: { command: "npx" },
      github: { command: "github-mcp-server" },
    },
  });

  assert.deepEqual(names, ["filesystem", "github"]);
});

test("parseMcpServerNames supports mcp-servers object fallback", () => {
  const names = parseMcpServerNames({
    "mcp-servers": {
      memory: { command: "memory-mcp" },
    },
  });

  assert.deepEqual(names, ["memory"]);
});

test("discoverMcpServers mirrors pi-mcp-adapter source order and merges overrides", () => {
  const root = mkdtempSync(join(tmpdir(), "pi-warden-mcp-"));
  const cwd = join(root, "project");
  const home = join(root, "home");
  mkdirSync(cwd, { recursive: true });
  mkdirSync(join(home, ".config", "mcp"), { recursive: true });
  mkdirSync(join(home, ".pi", "agent"), { recursive: true });
  mkdirSync(join(cwd, ".pi"), { recursive: true });
  writeFileSync(join(home, ".config", "mcp", "mcp.json"), JSON.stringify({
    mcpServers: { sharedGlobal: { command: "shared-global" }, overridden: { command: "old" } },
  }));
  writeFileSync(join(home, ".pi", "agent", "mcp.json"), JSON.stringify({
    mcpServers: { piGlobal: { command: "pi-global" } },
  }));
  writeFileSync(join(cwd, ".mcp.json"), JSON.stringify({
    mcpServers: { project: { command: "project" }, overridden: { command: "new" } },
  }));
  writeFileSync(join(cwd, ".pi", "mcp.json"), JSON.stringify({
    mcpServers: { piProject: { command: "pi-project" } },
  }));

  assert.deepEqual(discoverMcpServers({ cwd, homeDir: home })?.serverNames, [
    "sharedGlobal",
    "overridden",
    "piGlobal",
    "project",
    "piProject",
  ]);
});

test("formatMcpServersSection renders startup loaded-resource style section", () => {
  assert.equal(
    formatMcpServersSection(["github", "filesystem"]),
    "[MCP Servers]\n  github, filesystem",
  );
});

test("formatMcpServersSection applies header and list styling without adding leading blank lines", () => {
  assert.equal(
    formatMcpServersSection(["github", "filesystem"], {
      header: (text) => `<yellow>${text}</yellow>`,
      list: (text) => `<dim>${text}</dim>`,
    }),
    "<yellow>[MCP Servers]</yellow>\n<dim>  github, filesystem</dim>",
  );
});
