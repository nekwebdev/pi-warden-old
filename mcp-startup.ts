import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { homedir as osHomedir } from "node:os";

export interface McpDiscoveryOptions {
  cwd: string;
  homeDir?: string;
  agentDir?: string;
}

export interface McpServersDiscovery {
  path: string;
  serverNames: string[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseMcpServerNames(config: unknown): string[] {
  if (!isRecord(config)) {
    return [];
  }

  const servers = isRecord(config.mcpServers)
    ? config.mcpServers
    : isRecord(config["mcp-servers"])
      ? config["mcp-servers"]
      : null;

  if (!servers) {
    return [];
  }

  return Object.keys(servers).filter((name) => name.trim().length > 0);
}

function resolveHomePath(path: string, homeDir: string): string {
  if (path === "~") return homeDir;
  if (path.startsWith("~/")) return resolve(homeDir, path.slice(2));
  return resolve(path);
}

function getAgentDir(options: McpDiscoveryOptions, homeDir: string): string {
  if (options.agentDir) return resolveHomePath(options.agentDir, homeDir);
  const configured = process.env.PI_CODING_AGENT_DIR?.trim();
  if (configured) return resolveHomePath(configured, homeDir);
  return join(homeDir, ".pi", "agent");
}

export function getMcpJsonCandidatePaths(options: McpDiscoveryOptions): string[] {
  const homeDir = options.homeDir ?? process.env.HOME ?? process.env.USERPROFILE ?? osHomedir();
  const piGlobalPath = join(getAgentDir(options, homeDir), "mcp.json");
  const sharedGlobalPath = join(homeDir, ".config", "mcp", "mcp.json");
  const candidates = [
    sharedGlobalPath,
    piGlobalPath,
    resolve(options.cwd, ".mcp.json"),
    resolve(options.cwd, ".pi", "mcp.json"),
  ];

  return [...new Set(candidates)];
}

export function discoverMcpServers(options: McpDiscoveryOptions): McpServersDiscovery | null {
  const serverNames: string[] = [];
  let firstPath: string | null = null;

  for (const path of getMcpJsonCandidatePaths(options)) {
    if (!existsSync(path)) {
      continue;
    }

    try {
      const config = JSON.parse(readFileSync(path, "utf-8"));
      const names = parseMcpServerNames(config);
      if (names.length === 0) {
        continue;
      }

      firstPath ??= path;
      for (const name of names) {
        if (!serverNames.includes(name)) {
          serverNames.push(name);
        }
      }
    } catch {
      // Ignore invalid candidate files; startup display should never break Pi.
    }
  }

  return firstPath && serverNames.length > 0 ? { path: firstPath, serverNames } : null;
}

export interface McpServersSectionStyle {
  header?: (text: string) => string;
  list?: (text: string) => string;
}

export function formatMcpServersSection(serverNames: string[], style: McpServersSectionStyle = {}): string {
  const labels = serverNames.map((name) => name.trim()).filter((name) => name.length > 0);
  const header = style.header ? style.header("[MCP Servers]") : "[MCP Servers]";
  const list = `  ${labels.join(", ")}`;
  return `${header}\n${style.list ? style.list(list) : list}`;
}
