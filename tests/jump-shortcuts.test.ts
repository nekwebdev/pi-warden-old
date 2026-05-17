import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { KEYBINDINGS } from "../node_modules/@earendil-works/pi-coding-agent/dist/core/keybindings.js";
import {
	isSupportedSuperShortcut,
	matchesConfiguredShortcut,
	shortcutConflictKey,
} from "../shortcuts.ts";

const source = readFileSync(new URL("../index.ts", import.meta.url), "utf-8");

const powerlineShortcutKeys = new Set([
	"stashHistory",
	"copyEditor",
	"cutEditor",
	"jumpPreviousUserMessage",
	"jumpNextUserMessage",
	"jumpPreviousLlmMessage",
	"jumpNextLlmMessage",
	"jumpChatBottom",
	"scrollChatUp",
	"scrollChatDown",
	"editorStart",
	"editorEnd",
]);

function normalizeShortcut(shortcut: string): string {
	const parts = shortcut.trim().toLowerCase().split("+");
	if (parts.length <= 1) return parts[0] ?? "";

	const modifierRank = new Map(
		["ctrl", "alt", "super", "shift"].map((modifier, index) => [
			modifier,
			index,
		]),
	);
	return [
		...parts
			.slice(0, -1)
			.sort(
				(a, b) => (modifierRank.get(a) ?? 99) - (modifierRank.get(b) ?? 99),
			),
		parts[parts.length - 1],
	].join("+");
}

function powerlineDefaults(): Map<string, string> {
	const defaults = new Map<string, string>();
	for (const match of source.matchAll(/^\s+([a-zA-Z0-9]+): "([^"]+)",?$/gm)) {
		const key = match[1];
		const value = match[2];
		if (key && value && powerlineShortcutKeys.has(key)) {
			defaults.set(key, value);
		}
	}
	return defaults;
}

test("chat jump shortcuts are configurable and route through fixed editor scrolling", () => {
	const defaults = powerlineDefaults();
	assert.equal(defaults.get("jumpPreviousUserMessage"), "ctrl+shift+u");
	assert.equal(defaults.get("jumpNextUserMessage"), "ctrl+shift+i");
	assert.equal(defaults.get("jumpPreviousLlmMessage"), "ctrl+alt+,");
	assert.equal(defaults.get("jumpNextLlmMessage"), "ctrl+alt+.");
	assert.equal(defaults.get("jumpChatBottom"), "ctrl+shift+g");
	assert.equal(defaults.get("scrollChatUp"), "super+up");
	assert.equal(defaults.get("scrollChatDown"), "super+down");
	assert.equal(defaults.get("editorStart"), "super+shift+up");
	assert.equal(defaults.get("editorEnd"), "super+shift+down");
	assert.match(source, /const CHAT_JUMP_SHORTCUTS:/);
	assert.match(source, /shortcutKey: "jumpPreviousUserMessage"/);
	assert.match(source, /shortcutKey: "jumpNextUserMessage"/);
	assert.match(source, /shortcutKey: "jumpPreviousLlmMessage"/);
	assert.match(source, /shortcutKey: "jumpNextLlmMessage"/);
	assert.match(source, /shortcutKey: "jumpChatBottom"/);
	assert.match(
		source,
		/pi\.registerShortcut\(resolvedShortcuts\[shortcutKey\](?: as KeyId)?/,
	);
	assert.match(
		source,
		/function collectChatMessageStartLines\(role: ChatJumpRole\): number\[\]/,
	);
	assert.match(source, /componentName === "UserMessageComponent"/);
	assert.match(source, /componentName === "SkillInvocationMessageComponent"/);
	assert.match(source, /componentName === "AssistantMessageComponent"/);
	assert.match(
		source,
		/fixedEditorCompositor\.jumpToPreviousRootTarget\(targets\)/,
	);
	assert.match(
		source,
		/fixedEditorCompositor\.jumpToNextRootTarget\(targets\)/,
	);
	assert.match(source, /fixedEditorCompositor\.jumpToRootBottom\(\)/);
	assert.match(
		source,
		/function getChatJumpShortcutAction\(\s*data: string,\s*\): ChatJumpShortcutAction \| null/,
	);
	assert.match(
		source,
		/let resolvedShortcuts = resolveShortcutConfig\(startupSettings\)/,
	);
	assert.match(source, /resolvedShortcuts = resolveShortcutConfig\(settings\)/);
	assert.match(
		source,
		/keyboardScrollShortcuts: \{\n\s+up: resolvedShortcuts\.scrollChatUp,\n\s+down: resolvedShortcuts\.scrollChatDown,/,
	);
	assert.match(
		source,
		/editorBoundaryShortcuts: \{\n\s+start: resolvedShortcuts\.editorStart,\n\s+end: resolvedShortcuts\.editorEnd,/,
	);
	assert.match(
		source,
		/modifier === "cmd" \|\| modifier === "command" \? "super" : modifier/,
	);
	assert.match(
		source,
		/shortcutUsesSuper\(normalizedShortcut\)\s+&&\s+!isSupportedSuperShortcut\(normalizedShortcut\)/,
	);
	assert.match(
		source,
		/jumpToChatMessage\(ctx, action\.action\.role, action\.action\.direction\)/,
	);
});

test("super shortcut matching rejects plain keys and unsupported command aliases", () => {
	assert.equal(matchesConfiguredShortcut("c", "super+c"), false);
	assert.equal(matchesConfiguredShortcut("X", "super+shift+x"), false);
	assert.equal(matchesConfiguredShortcut("\x1b[A", "super+up"), false);
	assert.equal(matchesConfiguredShortcut("\x1b[1;9A", "super+up"), true);
	assert.equal(matchesConfiguredShortcut("\x1b[1;10A", "super+shift+up"), true);
	assert.equal(matchesConfiguredShortcut("\x1b[122;9u", "super+z"), false);
	assert.equal(isSupportedSuperShortcut("super+c"), false);
	assert.equal(isSupportedSuperShortcut("super+shift+x"), false);
	assert.equal(isSupportedSuperShortcut("super+z"), false);
	assert.equal(isSupportedSuperShortcut("super+up"), true);
	assert.equal(shortcutConflictKey("super+home"), "super+up");
	assert.equal(shortcutConflictKey("super+end"), "super+down");
	assert.equal(shortcutConflictKey("super+shift+home"), "super+shift+up");
	assert.equal(shortcutConflictKey("super+shift+end"), "super+shift+down");
});

test("editor submits follow the fixed chat viewport to bottom", () => {
	assert.match(source, /function followSubmittedEditorToBottom\(\): void/);
	assert.match(
		source,
		/onEditorSubmit: \(\) => followSubmittedEditorToBottom\(\)/,
	);
	assert.match(source, /Object\.defineProperty\(editor, "onSubmit"/);
	assert.match(
		source,
		/followSubmittedEditorToBottom\(\);\n\s+handler\(text\);/,
	);
	assert.match(
		source,
		/keybindings\.matches\(data, "app\.message\.followUp"\)/,
	);
});

test("thinking level changes invalidate powerline status rendering", () => {
	assert.match(source, /let currentThinkingLevel: string \| null = null/);
	assert.match(
		source,
		/const getThinkingLevel = Reflect\.get\(ctx, "getThinkingLevel"\)/,
	);
	assert.match(
		source,
		/pi\.on\("thinking_level_select", async \(event, ctx\) => \{\n\s+currentCtx = ctx;\n\s+currentThinkingLevel =\n\s+getThinkingLevelFn\?\.\(\) \?\?\n\s+\(typeof event\.level === "string" \? event\.level : null\);\n\s+requestImmediateStatusRender\(\{ deferDuringTyping: false \}\);\n\s+\}\);/,
	);
	assert.match(
		source,
		/if \(\n\s+e\.type === "thinking_level_change" &&\n\s+typeof e\.thinkingLevel === "string"\n\s+\) \{\n\s+thinkingLevelFromSession = e\.thinkingLevel;/,
	);
	assert.match(
		source,
		/const thinkingLevel =\n\s+currentThinkingLevel \?\?\n\s+thinkingLevelFromSession \?\?\n\s+getThinkingLevelFn\?\.\(\) \?\?\n\s+"off"/,
	);
});

test("context usage changes repaint from live streaming message usage", () => {
	assert.match(source, /const CONTEXT_STATUS_RENDER_MS = 250/);
	assert.match(
		source,
		/function getUsageTokenTotal\(usage: SessionAssistantUsage\): number/,
	);
	assert.match(
		source,
		/const totalTokens =\n\s+"totalTokens" in usage && typeof usage\.totalTokens === "number"/,
	);
	assert.match(
		source,
		/return \(\n\s+totalTokens \|\|\n\s+usage\.input \+ usage\.output \+ usage\.cacheRead \+ usage\.cacheWrite\n\s+\)/,
	);
	assert.match(
		source,
		/let liveAssistantUsage: SessionAssistantUsage \| null = null/,
	);
	assert.doesNotMatch(source, /const requestContextStatusRender/);
	assert.match(
		source,
		/lastUserPrompt = "";\n\s+isStreaming = false;\n\s+liveAssistantUsage = null;[\s\S]*clearCycleEmoteActivity\(\);\n\s+clearStickyAvatarActivity\(\);\n\s+latestLoadedResourceCounts = null;\n\s+stashedEditorText = null;/,
	);
	assert.match(
		source,
		/pi\.on\("agent_start", async \(_event, ctx\) => \{\n\s+isStreaming = true;\n\s+liveAssistantUsage = null;\n\s+onVibeAgentStart\(\);\n\s+dismissWelcome\(ctx, "agent_start"\);\n\s+currentCtx = ctx;\n\s+\}\);/,
	);
	assert.match(
		source,
		/pi\.on\("message_update", async \(event, ctx\) => \{[\s\S]*liveAssistantUsage = event\.message\.usage;[\s\S]*statusRenderScheduler\.schedule\(CONTEXT_STATUS_RENDER_MS\);[\s\S]*const assistantEvent = event\.assistantMessageEvent;[\s\S]*if \(\n\s+assistantEvent\.type === "thinking_start" \|\|\n\s+assistantEvent\.type === "thinking_delta"\n\s+\)/,
	);
	assert.match(
		source,
		/pi\.on\("message_end", async \(event, ctx\) => \{[\s\S]*liveAssistantUsage = null;[\s\S]*clearStickyAvatarActivity\(\);\n\s+startCycleEmoteActivity\("failure"\);[\s\S]*requestImmediateStatusRender\(\{ deferDuringTyping: false \}\);[\s\S]*\}\);/,
	);
	assert.match(
		source,
		/pi\.on\("agent_end", async \(_event, ctx\) => \{[\s\S]*if \(avatarCycleActivityState !== "failure"\) \{\n\s+clearCycleEmoteActivity\(\);\n\s+\}\n\s+clearStickyAvatarActivity\(\);/,
	);
	assert.match(
		source,
		/pi\.on\("session_tree", async \(_event, ctx\) => \{\n\s+currentCtx = ctx;\n\s+currentThinkingLevel = null;\n\s+liveAssistantUsage = null;\n\s+requestImmediateStatusRender\(\{ deferDuringTyping: false \}\);\n\s+\}\);/,
	);
	assert.match(
		source,
		/if \(getUsageTokenTotal\(m\.usage\) > 0\) \{\n\s+lastAssistant = m;\n\s+\}/,
	);
	assert.match(
		source,
		/const coreContextUsage =\n\s+isStreaming && liveAssistantUsage \? null : readCoreContextUsage\(ctx\)/,
	);
	assert.match(
		source,
		/const contextTokens =\n\s+coreContextUsage\?\.contextTokens \?\?\n\s+\(latestUsage \? getUsageTokenTotal\(latestUsage\) : 0\)/,
	);
});

test("extension status changes invalidate powerline status rendering", () => {
	assert.match(source, /let forceNextLayoutRecompute = false/);
	assert.match(
		source,
		/let restoreFooterStatusRepaintHook: \(\(\) => void\) \| null = null/,
	);
	assert.match(
		source,
		/const requestImmediateStatusRender = \(\s*options: \{ deferDuringTyping\?: boolean \} = \{\},\s*\) => \{/,
	);
	assert.match(
		source,
		/if \(\n\s+options\.deferDuringTyping !== false &&\n\s+Date\.now\(\) - lastEditorInputAt < EDITOR_STATUS_DEFER_MS\n\s+\) \{\n\s+statusRenderScheduler\.schedule\(\);\n\s+return;\n\s+\}/,
	);
	assert.match(
		source,
		/forceNextLayoutRecompute = true;\n\s+statusRenderScheduler\.cancel\(\);\n\s+statusRenderScheduler\.schedule\(0\);/,
	);
	assert.match(
		source,
		/const installFooterStatusRepaintHook = \(\s*footerData: ReadonlyFooterDataProvider,\s*\) => \{/,
	);
	assert.match(
		source,
		/setExtensionStatus\?: \(key: string, text: string \| undefined\) => void/,
	);
	assert.match(
		source,
		/const setExtensionStatusAndRepaint = function setExtensionStatusAndRepaint/,
	);
	assert.match(
		source,
		/originalSetExtensionStatus\.call\(this, key, text\);\n\s+requestImmediateStatusRender\(\);/,
	);
	assert.match(source, /installFooterStatusRepaintHook\(footerData\);/);
	assert.match(
		source,
		/if \(\n\s+writableFooterData\.setExtensionStatus === setExtensionStatusAndRepaint\n\s+\) \{\n\s+writableFooterData\.setExtensionStatus = originalSetExtensionStatus;/,
	);
	assert.match(
		source,
		/if \(\n\s+clearExtensionStatusesAndRepaint &&\n\s+writableFooterData\.clearExtensionStatuses ===\n\s+clearExtensionStatusesAndRepaint\n\s+\)/,
	);
	assert.match(
		source,
		/restoreFooterStatusRepaintHook\?\.\(\);\n\s+restoreFooterStatusRepaintHook = null;/,
	);
});

test("fixed editor captures Pi status messages with the editor cluster", () => {
	assert.match(source, /let fixedStatusContainer: any = null/);
	assert.match(
		source,
		/const statusContainerCandidate =\n\s+tuiChildren\[editorContainerMatch\.index - 2\] \?\? null/,
	);
	assert.match(
		source,
		/fixedStatusContainer =\n\s+statusContainerCandidate &&\n\s+typeof statusContainerCandidate\.render === "function"/,
	);
	assert.match(
		source,
		/compositor\n\s+\.renderHidden\(fixedStatusContainer, width\)\n\s+\.filter\(\(line\) => visibleWidth\(line\) > 0\)/,
	);
	assert.match(source, /function emoteDebugLabelForRender/);
	assert.doesNotMatch(
		source,
		/const statusActivity = config\.displayMode === "warden" \? lastVisibleLine\(statusContainerLines\) : undefined/,
	);
	assert.match(
		source,
		/const topLines = renderPowerlineTopLines\(width, theme\)/,
	);
	assert.match(
		source,
		/const wardenTopSeparator =\n\s+config\.displayMode === "warden"/,
	);
	assert.match(source, /"─"\.repeat\(Math\.max\(1, width\)\)/);
	assert.match(
		source,
		/statusLines: \[[\s\S]*\.\.\.aboveWidgetLines,[\s\S]*\.\.\.renderPowerlineStatusLines\(width\),[\s\S]*\.\.\.statusContainerLines,[\s\S]*\.\.\.wardenTopSeparator,[\s\S]*\]/,
	);
	assert.match(
		source,
		/if \(fixedStatusContainer\?\.render\)\n\s+compositor\.hideRenderable\(fixedStatusContainer\)/,
	);
	assert.match(source, /fixedStatusContainer = null/);
});

test("fixed editor suppresses pi-warden self widgets so the compositor does not render duplicate avatars", () => {
	assert.match(
		source,
		/function renderSelfWidgetOutsideFixedEditor\(\s*renderLines: \(\) => string\[\],\s*\): string\[\] \{/,
	);
	assert.match(source, /if \(fixedEditorCompositor\) return \[\]/);
	assert.match(
		source,
		/return renderSelfWidgetOutsideFixedEditor\(\(\) =>\n\s+renderPowerlineTopLines\(width, theme\),\n\s+\)/,
	);
	assert.match(
		source,
		/return renderSelfWidgetOutsideFixedEditor\(\(\) =>\n\s+renderPowerlineSecondaryLines\(width, theme\),\n\s+\)/,
	);
	assert.match(
		source,
		/return renderSelfWidgetOutsideFixedEditor\(\(\) =>\n\s+renderBashTranscriptLines\(width, theme\),\n\s+\)/,
	);
	assert.match(
		source,
		/return renderSelfWidgetOutsideFixedEditor\(\(\) =>\n\s+renderLastPromptLines\(width\),\n\s+\)/,
	);
});

test("shutdown cleanup resets terminal modes and clears avatar images", () => {
	assert.match(source, /import \{ clearKittyImageLine \}/);
	assert.match(source, /const clearAvatarImage = \(\) => \{/);
	assert.match(source, /process\.stdout\.write\(clearKittyImageLine\(\)\)/);
	assert.match(
		source,
		/pi\.on\("session_shutdown", async \(\) => \{\n\s+clearAvatarImage\(\);/,
	);
	assert.match(
		source,
		/import \{[\s\S]*emergencyTerminalModeReset,[\s\S]*TerminalSplitCompositor,[\s\S]*\}/,
	);
	assert.match(source, /const hadCompositor = fixedEditorCompositor !== null/);
	assert.match(
		source,
		/if \(!hadCompositor && options\?\.resetExtendedKeyboardModes\)/,
	);
	assert.match(
		source,
		/process\.stdout\.write\(emergencyTerminalModeReset\(\)\)/,
	);
});

test("powerline shortcut defaults do not claim reserved Pi shortcuts", () => {
	const reservedKeys = new Map<string, string>();
	for (const [id, definition] of Object.entries(KEYBINDINGS)) {
		const keys =
			definition.defaultKeys === undefined
				? []
				: Array.isArray(definition.defaultKeys)
					? definition.defaultKeys
					: [definition.defaultKeys];
		for (const key of keys) {
			reservedKeys.set(normalizeShortcut(key), id);
		}
	}

	for (const [name, shortcut] of powerlineDefaults()) {
		const conflict = reservedKeys.get(normalizeShortcut(shortcut));
		assert.equal(
			conflict,
			undefined,
			`${name} default ${shortcut} conflicts with ${conflict}`,
		);
	}
});

test("powerline fallback routing rejects reserved Pi shortcut defaults", () => {
	assert.doesNotMatch(source, /KeybindingsManager/);
	assert.match(source, /TUI_KEYBINDINGS/);
	assert.match(source, /const APP_RESERVED_SHORTCUTS = \[/);
	assert.match(source, /"alt\+enter"/);
	assert.match(source, /"alt\+up"/);
	assert.match(source, /"alt\+down"/);
	assert.match(source, /"ctrl\+s"/);
	assert.match(source, /"shift\+l"/);
	assert.match(
		source,
		/for \(const definition of Object\.values\(TUI_KEYBINDINGS\)\)/,
	);
	assert.doesNotMatch(source, /RESERVED_TUI_KEYBINDING_IDS/);
	assert.match(
		source,
		/const EXTRA_RESERVED_SHORTCUTS = \["alt\+s"\] as const/,
	);
	assert.match(
		source,
		/const SHORTCUT_MODIFIER_ORDER = \["ctrl", "alt", "super", "shift"\] as const/,
	);
	assert.match(
		source,
		/const SHORTCUT_MODIFIERS: ReadonlySet<string> = new Set\([\s\S]*SHORTCUT_MODIFIER_ORDER,[\s\S]*\)/,
	);
	assert.match(source, /modifierRank\.get\(a\)/);
	assert.match(
		source,
		/configuredToggleShortcut &&\n\s+!reservedShortcuts\(\)\.has\(shortcutUsageKey\(configuredToggleShortcut\)\)/,
	);
});

test("powerline shortcuts have terminal-input fallback routing", () => {
	assert.match(
		source,
		/function getPowerlineShortcutAction\(\s*data: string,\s*\): PowerlineShortcutAction \| null/,
	);
	assert.match(
		source,
		/matchesConfiguredShortcut\(data, resolvedShortcuts\.stashHistory\)/,
	);
	assert.match(
		source,
		/matchesConfiguredShortcut\(data, resolvedShortcuts\.copyEditor\)/,
	);
	assert.match(
		source,
		/matchesConfiguredShortcut\(data, resolvedShortcuts\.cutEditor\)/,
	);
	assert.match(
		source,
		/matchesConfiguredShortcut\(data, bashModeSettings\.toggleShortcut\)/,
	);
	assert.match(source, /runPowerlineShortcut\(ctx, powerlineShortcutAction\)/);
});
