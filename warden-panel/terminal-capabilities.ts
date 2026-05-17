import { getCapabilities } from "@earendil-works/pi-tui";
import { execSync } from "node:child_process";

type ImageProtocol = "kitty" | "iterm2" | null;

export interface TerminalCapabilityProbe {
	env?: NodeJS.ProcessEnv;
	capabilities?: { images: ImageProtocol };
	exec?: (command: string) => string;
}

const KITTY_TMUX_OUTER_TERMINALS = new Set(["ghostty", "kitty"]);

function defaultExec(command: string): string {
	return execSync(command, {
		encoding: "utf8",
		timeout: 2_000,
		stdio: ["pipe", "pipe", "pipe"],
	});
}

export function isTmuxSession(env: NodeJS.ProcessEnv = process.env): boolean {
	const term = (env.TERM ?? "").toLowerCase();
	return Boolean(env.TMUX) || term.startsWith("tmux");
}

export function wrapTmuxPassthrough(sequence: string): string {
	return `\x1bPtmux;${sequence.replaceAll("\x1b", "\x1b\x1b")}\x1b\\`;
}

export function tmuxPassthroughEnabled(
	probe: TerminalCapabilityProbe = {},
): boolean {
	const run = probe.exec ?? defaultExec;
	try {
		const output = run("tmux show-options -g allow-passthrough");
		return /allow-passthrough\s+(on|all)/.test(output);
	} catch {
		return false;
	}
}

export function queryTmuxEnvironment(
	name: string,
	probe: TerminalCapabilityProbe = {},
): string | null {
	const run = probe.exec ?? defaultExec;
	for (const flag of ["", "-g "]) {
		try {
			const output = run(`tmux show-environment ${flag}${name}`.trim());
			const prefix = `${name}=`;
			const line = output.split("\n").find((entry) => entry.startsWith(prefix));
			const value = line?.slice(prefix.length).trim();
			if (value) return value;
		} catch {
			// Try global fallback when session environment lookup fails.
		}
	}
	return null;
}

export function terminalSupportsKittyImages(
	probe: TerminalCapabilityProbe = {},
): boolean {
	const env = probe.env ?? process.env;
	const forced = env.PI_WARDEN_EMOTE_IMAGES ?? env.WARDEN_EMOTE_IMAGES;
	if (forced === "1" || forced?.toLowerCase() === "true") return true;
	if (forced === "0" || forced?.toLowerCase() === "false") return false;

	const capabilities = probe.capabilities ?? getCapabilities();
	if (capabilities.images === "kitty") return true;
	if (!isTmuxSession(env)) return false;
	if (!tmuxPassthroughEnabled(probe)) return false;

	const outer = (
		queryTmuxEnvironment("TERM_PROGRAM", probe) ??
		env.TERM_PROGRAM ??
		""
	).toLowerCase();
	return KITTY_TMUX_OUTER_TERMINALS.has(outer);
}
