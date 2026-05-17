import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
	advanceCycleEmoteAnimation,
	advanceIdleEmoteAnimation,
	advanceTalkEmoteAnimation,
	classifyEmoteActivity,
	createCycleEmoteAnimationState,
	createIdleEmoteAnimationState,
	createTalkEmoteAnimationState,
	endTalkEmoteAnimation,
	getAsciiEmoteCatalogue,
	getDefaultEmoteAvatarLines,
	getEmoteAvatarForActivity,
	getEmoteFrameCount,
	imageEmoteProfileHasIdleMidFrame,
	recordTalkEmoteToken,
	renderEmoteAvatarForActivity,
	selectAsciiEmoteFrame,
	selectImageEmoteVariantName,
} from "../warden-panel/emote-avatar.ts";
import {
	clearKittyImageLine,
	renderKittyImageLine,
} from "../warden-panel/emote-image-renderer.ts";
import {
	isTmuxSession,
	terminalSupportsKittyImages,
	wrapTmuxPassthrough,
} from "../warden-panel/terminal-capabilities.ts";

function vendoredFallbackStates(): string[] {
	return readFileSync("emotes/pi-emote/ascii/fallback.yaml", "utf8")
		.split("\n")
		.filter((line) => /^[a-z][a-z_]*:/.test(line))
		.map((line) => line.split(":", 1)[0] ?? "");
}

test("ASCII emote catalogue covers every vendored fallback state", () => {
	const catalogue = getAsciiEmoteCatalogue();
	assert.deepEqual(
		Object.keys(catalogue).sort(),
		vendoredFallbackStates().sort(),
	);
});

test("default emote avatar uses vendored pi-emote idle fallback", () => {
	assert.deepEqual(getDefaultEmoteAvatarLines(), ["(• ◡ •)"]);
});

test("activity classifier maps warden activities to explicit emote states", () => {
	assert.equal(classifyEmoteActivity("reading file: README.md"), "read");
	assert.equal(classifyEmoteActivity("writing file: index.ts"), "write");
	assert.equal(classifyEmoteActivity("using terminal tool"), "tool");
	assert.equal(classifyEmoteActivity("thinking hard about approach"), "think");
	assert.equal(classifyEmoteActivity("error: command failed"), "failure");
	assert.equal(classifyEmoteActivity("context compacting soon"), "compact");
	assert.equal(classifyEmoteActivity("hi there"), "hi");
	assert.equal(classifyEmoteActivity("answering user message"), "talk");
});

test("activity classifier falls back to idle for absent or ambiguous activity", () => {
	assert.equal(classifyEmoteActivity(undefined), "idle");
	assert.equal(classifyEmoteActivity(""), "idle");
	assert.equal(classifyEmoteActivity("   "), "idle");
	assert.equal(classifyEmoteActivity("working"), "idle");
});

test("frame selector cycles list-based states from injected sequence index", () => {
	assert.equal(selectAsciiEmoteFrame("read", { sequenceIndex: 0 }), "( ╭ರᴥ•́)");
	assert.equal(selectAsciiEmoteFrame("read", { sequenceIndex: 1 }), "( ╭ರᴥ•)");
	assert.equal(selectAsciiEmoteFrame("read", { sequenceIndex: 2 }), "( ╭ರᴥ•́)");
	assert.equal(selectAsciiEmoteFrame("tool", { sequenceIndex: 3 }), "( • ω•)m");
});

test("frame selector supports named variants without losing default behavior", () => {
	assert.equal(selectAsciiEmoteFrame("idle"), "(• ◡ •)");
	assert.equal(selectAsciiEmoteFrame("idle", { variant: "blink" }), "(- ◡ -)");
	assert.equal(selectAsciiEmoteFrame("think", { variant: "hard" }), "(-᷅ _ -᷄)๑");
	assert.equal(
		selectAsciiEmoteFrame("think", { variant: "missing" }),
		"(• _ •)?",
	);
});

test("frame selector supports deterministic weighted talk mouth boundaries", () => {
	assert.equal(selectAsciiEmoteFrame("talk", { random: () => 0 }), "(• _ •)");
	assert.equal(
		selectAsciiEmoteFrame("talk", { random: () => 0.149999 }),
		"(• _ •)",
	);
	assert.equal(
		selectAsciiEmoteFrame("talk", { random: () => 0.15 }),
		"(• . •)",
	);
	assert.equal(
		selectAsciiEmoteFrame("talk", { random: () => 0.449999 }),
		"(• . •)",
	);
	assert.equal(
		selectAsciiEmoteFrame("talk", { random: () => 0.45 }),
		"(• o •)",
	);
	assert.equal(
		selectAsciiEmoteFrame("talk", { random: () => 0.799999 }),
		"(• o •)",
	);
	assert.equal(selectAsciiEmoteFrame("talk", { random: () => 0.8 }), "(• O •)");
	assert.equal(
		selectAsciiEmoteFrame("talk", { random: () => 0.999999 }),
		"(• O •)",
	);
});

test("talk animation advances weighted mouth frames and closes after token gaps", () => {
	const initial = createTalkEmoteAnimationState({
		nowMs: 1_000,
		random: () => 0.5,
		talkTickMs: 120,
	});
	const speaking = recordTalkEmoteToken(initial, "hello world", {
		nowMs: 1_000,
	});

	const beforeTick = advanceTalkEmoteAnimation(speaking, {
		nowMs: 1_119,
		random: () => 0.9,
		talkTickMs: 120,
	});
	assert.equal(beforeTick.variant, "open_medium");
	assert.equal(beforeTick.nextDelayMs, 1);

	const nextMouth = advanceTalkEmoteAnimation(beforeTick.state, {
		nowMs: 1_120,
		random: () => 0.9,
		talkTickMs: 120,
	});
	assert.equal(nextMouth.variant, "open_wide");
	assert.equal(nextMouth.nextDelayMs, 80);

	const closed = advanceTalkEmoteAnimation(nextMouth.state, {
		nowMs: 1_240,
		random: () => 0.9,
		talkTickMs: 120,
	});
	assert.equal(closed.variant, "close");
	assert.equal(closed.state.mouthClosed, true);
});

test("talk animation caps post-stream reading hold at 500ms", () => {
	const initial = createTalkEmoteAnimationState({
		nowMs: 1_000,
		random: () => 0.15,
		talkTickMs: 120,
	});
	const speaking = recordTalkEmoteToken(
		initial,
		"one two three four five six seven eight",
		{ nowMs: 1_000 },
	);
	const ended = endTalkEmoteAnimation(speaking, { nowMs: 1_100 });

	const stillReading = advanceTalkEmoteAnimation(ended, {
		nowMs: 1_120,
		random: () => 0.8,
		talkTickMs: 120,
		readingSpeedWordsPerSecond: 4,
	});
	assert.equal(stillReading.active, true);
	assert.equal(stillReading.variant, "open_wide");

	const done = advanceTalkEmoteAnimation(stillReading.state, {
		nowMs: 1_600,
		random: () => 0,
		talkTickMs: 120,
		readingSpeedWordsPerSecond: 4,
	});
	assert.equal(done.active, false);
	assert.equal(done.variant, "close");
});

test("cycle emote animation mirrors pi-emote ping-pong frame timing", () => {
	const state = createCycleEmoteAnimationState({ nowMs: 1_000, cycleMs: 500 });

	const waiting = advanceCycleEmoteAnimation(state, 3, {
		nowMs: 1_250,
		cycleMs: 500,
	});
	assert.equal(waiting.sequenceIndex, 0);
	assert.equal(waiting.nextDelayMs, 250);
	assert.equal(waiting.active, true);

	const second = advanceCycleEmoteAnimation(waiting.state, 3, {
		nowMs: 1_500,
		cycleMs: 500,
	});
	assert.equal(second.sequenceIndex, 1);
	assert.equal(second.state.direction, 1);
	assert.equal(second.state.stepCount, 1);

	const third = advanceCycleEmoteAnimation(second.state, 3, {
		nowMs: 2_000,
		cycleMs: 500,
	});
	assert.equal(third.sequenceIndex, 2);
	assert.equal(third.state.direction, -1);

	const back = advanceCycleEmoteAnimation(third.state, 3, {
		nowMs: 2_500,
		cycleMs: 500,
	});
	assert.equal(back.sequenceIndex, 1);
	assert.equal(back.state.direction, -1);
});

test("cycle emote animation can loop sequential frames", () => {
	const state = createCycleEmoteAnimationState({ nowMs: 1_000, cycleMs: 500 });

	const waiting = advanceCycleEmoteAnimation(state, 3, {
		nowMs: 1_250,
		cycleMs: 500,
		loop: true,
	});
	assert.equal(waiting.sequenceIndex, 0);
	assert.equal(waiting.nextDelayMs, 250);
	assert.equal(waiting.active, true);

	const second = advanceCycleEmoteAnimation(waiting.state, 3, {
		nowMs: 1_500,
		cycleMs: 500,
		loop: true,
	});
	assert.equal(second.sequenceIndex, 1);
	assert.equal(second.state.direction, 1);
	assert.equal(second.state.stepCount, 1);

	const third = advanceCycleEmoteAnimation(second.state, 3, {
		nowMs: 2_000,
		cycleMs: 500,
		loop: true,
	});
	assert.equal(third.sequenceIndex, 2);
	assert.equal(third.state.direction, 1);

	const wrapped = advanceCycleEmoteAnimation(third.state, 3, {
		nowMs: 2_500,
		cycleMs: 500,
		loop: true,
	});
	assert.equal(wrapped.sequenceIndex, 0);
	assert.equal(wrapped.state.direction, 1);
});

test("looping cycle emote animation can stop after a bounded loop count", () => {
	let step = advanceCycleEmoteAnimation(
		createCycleEmoteAnimationState({ nowMs: 1_000, cycleMs: 100 }),
		3,
		{ nowMs: 1_100, cycleMs: 100, maxSteps: 6, loop: true },
	);
	const sequenceIndices = [step.sequenceIndex];
	for (const nowMs of [1_200, 1_300, 1_400, 1_500, 1_600]) {
		step = advanceCycleEmoteAnimation(step.state, 3, {
			nowMs,
			cycleMs: 100,
			maxSteps: 6,
			loop: true,
		});
		sequenceIndices.push(step.sequenceIndex);
	}

	assert.deepEqual(sequenceIndices, [1, 2, 0, 1, 2, 0]);
	assert.equal(step.active, false);
	assert.equal(step.state.stepCount, 6);
});

test("cycle emote animation can stop after a bounded loop count", () => {
	const state = createCycleEmoteAnimationState({ nowMs: 1_000, cycleMs: 100 });
	const first = advanceCycleEmoteAnimation(state, 2, {
		nowMs: 1_100,
		cycleMs: 100,
		maxSteps: 4,
	});
	const second = advanceCycleEmoteAnimation(first.state, 2, {
		nowMs: 1_200,
		cycleMs: 100,
		maxSteps: 4,
	});
	const third = advanceCycleEmoteAnimation(second.state, 2, {
		nowMs: 1_300,
		cycleMs: 100,
		maxSteps: 4,
	});
	const fourth = advanceCycleEmoteAnimation(third.state, 2, {
		nowMs: 1_400,
		cycleMs: 100,
		maxSteps: 4,
	});

	assert.equal(fourth.active, false);
	assert.equal(fourth.state.stepCount, 4);
});

test("cycling image emote frame counts come from available frame lists", () => {
	assert.equal(getEmoteFrameCount("read"), 2);
	assert.equal(getEmoteFrameCount("read", "default"), 2);
	assert.equal(getEmoteFrameCount("write", "default"), 2);
	assert.equal(getEmoteFrameCount("tool", "default"), 2);
	assert.equal(getEmoteFrameCount("compact", "default"), 2);
	assert.equal(getEmoteFrameCount("compact", "blue"), 1);
	assert.equal(getEmoteFrameCount("failure"), 2);
});

test("avatar renderer seam returns ASCII output with injected selection", () => {
	assert.deepEqual(
		renderEmoteAvatarForActivity("reading file: README.md", {
			capabilities: { ascii: true, image: false },
			sequenceIndex: 1,
		}),
		{
			kind: "ascii",
			state: "read",
			lines: ["( ╭ರᴥ•)"],
		},
	);
});

test("avatar renderer seam falls back to ASCII when image is unsupported", () => {
	assert.deepEqual(
		renderEmoteAvatarForActivity("error: command failed", {
			capabilities: { ascii: true, image: false },
			preferredRenderer: "image",
		}),
		{
			kind: "ascii",
			state: "failure",
			lines: ["( ° Д°)#"],
		},
	);
});

test("avatar renderer selects vendored image metadata when image is supported", () => {
	const rendered = renderEmoteAvatarForActivity(
		"thinking hard about approach",
		{
			capabilities: { ascii: true, image: true },
			preferredRenderer: "image",
			variant: "hard",
		},
	);

	assert.equal(rendered.kind, "image");
	assert.equal(rendered.state, "think");
	assert.equal(rendered.imagePath.startsWith("/"), true);
	assert.equal(
		rendered.imagePath.endsWith(
			"/emotes/pi-emote/default/think/think_hard.png",
		),
		true,
	);
	assert.deepEqual(rendered.fallbackLines, ["(-᷅ _ -᷄)๑"]);
	assert.deepEqual(rendered.lines, [renderKittyImageLine(rendered.imagePath)]);
});

test("avatar renderer can select the copied blue image profile", () => {
	const rendered = renderEmoteAvatarForActivity(
		"thinking hard about approach",
		{
			capabilities: { ascii: true, image: true },
			preferredRenderer: "image",
			profile: "blue",
			variant: "hard",
		},
	);

	assert.equal(rendered.kind, "image");
	assert.equal(
		rendered.imagePath.endsWith("/emotes/pi-emote/blue/think/think_hard.png"),
		true,
	);
});

test("think image variants cycle in emotes.json order when sequenceIndex is injected", () => {
	const entry = {
		default: "think.png",
		hard: "think_hard.png",
		curious: "think_curious.png",
	} as const;

	assert.equal(
		selectImageEmoteVariantName("think", entry, { sequenceIndex: 0 }),
		"default",
	);
	assert.equal(
		selectImageEmoteVariantName("think", entry, { sequenceIndex: 1 }),
		"hard",
	);
	assert.equal(
		selectImageEmoteVariantName("think", entry, { sequenceIndex: 2 }),
		"curious",
	);
	assert.equal(
		selectImageEmoteVariantName("think", entry, { sequenceIndex: 3 }),
		"default",
	);
});

test("idle image profile mid-frame support is driven by emotes metadata", () => {
	assert.equal(imageEmoteProfileHasIdleMidFrame("default"), true);
	assert.equal(imageEmoteProfileHasIdleMidFrame("blue"), false);
});

test("Kitty image renderer deletes the previous avatar placement before repainting", () => {
	const imagePath = "emotes/pi-emote/default/think/think_hard.png";
	const rendered = renderKittyImageLine(imagePath, {
		widthCells: 8,
		imageId: 123,
	});

	assert.ok(rendered.startsWith("\x1b_Ga=d,d=I,i=123,q=2\x1b\\"));
	assert.ok(rendered.includes("\x1b_Ga=T,f=100,q=2,C=1,c=8,i=123"));
});

test("Kitty image renderer embeds PNG payload like pi-emote instead of sending a file path", () => {
	const imagePath = "emotes/pi-emote/default/think/think_hard.png";
	const expectedPayload = readFileSync(imagePath).toString("base64");
	const rendered = renderKittyImageLine(imagePath, {
		widthCells: 8,
		imageId: 123,
	});

	assert.match(rendered, /\x1b_Ga=T,f=100,q=2,C=1,c=8,i=123(?:,m=1)?;/);
	assert.equal(rendered.includes("t=f"), false);
	assert.equal(
		rendered.includes(Buffer.from(imagePath, "utf8").toString("base64")),
		false,
	);
	assert.equal(rendered.includes(expectedPayload.slice(0, 512)), true);
});

test("Kitty image renderer wraps image sequences for tmux passthrough", () => {
	const imagePath = "emotes/pi-emote/default/think/think_hard.png";
	const rendered = renderKittyImageLine(imagePath, {
		widthCells: 8,
		imageId: 123,
		tmuxPassthrough: true,
	});

	assert.ok(rendered.startsWith("\x1bPtmux;\x1b\x1b_Ga=d,d=I,i=123,q=2"));
	assert.ok(rendered.includes("\x1b\x1b_Ga=T,f=100,q=2,C=1,c=8,i=123"));
	assert.ok(rendered.endsWith("\x1b\\"));
});

test("Kitty image renderer exposes tmux-safe shutdown cleanup", () => {
	assert.equal(
		clearKittyImageLine({ imageId: 123 }),
		"\x1b_Ga=d,d=I,i=123,q=2\x1b\\",
	);
	assert.equal(
		clearKittyImageLine({ imageId: 123, tmuxPassthrough: true }),
		"\x1bPtmux;\x1b\x1b_Ga=d,d=I,i=123,q=2\x1b\x1b\\\x1b\\",
	);
});

test("terminal capability detection enables Kitty images through tmux passthrough", () => {
	const commands: string[] = [];
	const exec = (command: string): string => {
		commands.push(command);
		if (command === "tmux show-options -g allow-passthrough") {
			return "allow-passthrough on\n";
		}
		if (command === "tmux show-environment TERM_PROGRAM") {
			return "TERM_PROGRAM=ghostty\n";
		}
		throw new Error(`unexpected command: ${command}`);
	};

	assert.equal(
		isTmuxSession({ TMUX: "/tmp/tmux,1,0", TERM: "tmux-256color" }),
		true,
	);
	assert.equal(
		terminalSupportsKittyImages({
			env: { TMUX: "/tmp/tmux,1,0", TERM: "tmux-256color" },
			capabilities: { images: null },
			exec,
		}),
		true,
	);
	assert.deepEqual(commands, [
		"tmux show-options -g allow-passthrough",
		"tmux show-environment TERM_PROGRAM",
	]);
});

test("terminal capability detection keeps ASCII fallback when tmux passthrough is off", () => {
	assert.equal(
		terminalSupportsKittyImages({
			env: { TMUX: "/tmp/tmux,1,0", TERM: "tmux-256color" },
			capabilities: { images: null },
			exec: () => "allow-passthrough off\n",
		}),
		false,
	);
	assert.equal(
		wrapTmuxPassthrough("\x1b_Gdemo\x1b\\"),
		"\x1bPtmux;\x1b\x1b_Gdemo\x1b\x1b\\\x1b\\",
	);
});

test("emote avatar renders greeting failure compact and talk through the same activity path", () => {
	assert.deepEqual(getEmoteAvatarForActivity("hello there"), ["(^ ◡ ^)/"]);
	assert.deepEqual(getEmoteAvatarForActivity("error: command failed"), [
		"( ° Д°)#",
	]);
	assert.deepEqual(getEmoteAvatarForActivity("context compacting soon"), [
		"(-᷅ _ -᷄;)",
	]);
	assert.deepEqual(getEmoteAvatarForActivity("answering user message"), [
		"(• _ •)",
	]);
});

test("emote avatar selects tool/read/write states from activity text", () => {
	assert.deepEqual(getEmoteAvatarForActivity("reading file: README.md"), [
		"( ╭ರᴥ•́)",
	]);
	assert.deepEqual(getEmoteAvatarForActivity("writing file: index.ts"), [
		"( ｡ ｡).φ",
	]);
	assert.deepEqual(getEmoteAvatarForActivity("using terminal tool"), [
		"( • ω•)n",
	]);
});

test("emote avatar falls back to idle when activity is absent", () => {
	assert.deepEqual(getEmoteAvatarForActivity(undefined), ["(• ◡ •)"]);
});

test("idle animation keeps the default frame until the scheduled blink", () => {
	const state = createIdleEmoteAnimationState({
		nowMs: 1_000,
		random: () => 0,
	});

	const beforeBlink = advanceIdleEmoteAnimation(state, {
		nowMs: 3_999,
		random: () => 0.5,
	});
	assert.equal(beforeBlink.variant, "default");
	assert.equal(beforeBlink.nextDelayMs, 1);

	const blink = advanceIdleEmoteAnimation(beforeBlink.state, {
		nowMs: 4_000,
		random: () => 0.5,
	});
	assert.equal(blink.variant, "blink");
	assert.equal(blink.nextDelayMs, 150);

	const stillBlinking = advanceIdleEmoteAnimation(blink.state, {
		nowMs: 4_100,
		random: () => 0.5,
	});
	assert.equal(stillBlinking.variant, "blink");
	assert.equal(stillBlinking.nextDelayMs, 50);
});

test("idle animation mirrors pi-emote blink timing and reschedules after returning to default", () => {
	const state = createIdleEmoteAnimationState({
		nowMs: 1_000,
		random: () => 0,
	});

	const blinking = advanceIdleEmoteAnimation(state, {
		nowMs: 4_000,
		random: () => 0.5,
	});
	assert.equal(blinking.variant, "blink");

	const reopened = advanceIdleEmoteAnimation(blinking.state, {
		nowMs: 4_150,
		random: () => 0.25,
	});
	assert.equal(reopened.variant, "default");
	assert.equal(reopened.state.nextBlinkAtMs, 7_900);
	assert.equal(reopened.nextDelayMs, 3_750);
});

test("idle animation supports pi-emote double blinks without randomizing every render", () => {
	const state = createIdleEmoteAnimationState({
		nowMs: 1_000,
		random: () => 0,
	});

	const firstBlink = advanceIdleEmoteAnimation(state, {
		nowMs: 4_000,
		random: () => 0.1,
	});
	assert.equal(firstBlink.variant, "blink");
	assert.equal(firstBlink.nextDelayMs, 150);

	const openBetweenBlinks = advanceIdleEmoteAnimation(firstBlink.state, {
		nowMs: 4_150,
		random: () => 0.99,
	});
	assert.equal(openBetweenBlinks.variant, "default");
	assert.equal(openBetweenBlinks.nextDelayMs, 100);

	const secondBlink = advanceIdleEmoteAnimation(openBetweenBlinks.state, {
		nowMs: 4_250,
		random: () => 0.99,
	});
	assert.equal(secondBlink.variant, "blink");
	assert.equal(secondBlink.nextDelayMs, 150);

	const done = advanceIdleEmoteAnimation(secondBlink.state, {
		nowMs: 4_400,
		random: () => 0,
	});
	assert.equal(done.variant, "default");
	assert.equal(done.state.nextBlinkAtMs, 7_400);
});

test("three-frame idle animation uses mid blink timing when profile metadata supports it", () => {
	const state = createIdleEmoteAnimationState({
		nowMs: 1_000,
		random: () => 0,
	});

	const midClosing = advanceIdleEmoteAnimation(state, {
		nowMs: 4_000,
		random: () => 0.5,
		idleMidFrame: true,
	});
	assert.equal(midClosing.variant, "mid");
	assert.equal(midClosing.nextDelayMs, 100);

	const closed = advanceIdleEmoteAnimation(midClosing.state, {
		nowMs: 4_100,
		random: () => 0.5,
		idleMidFrame: true,
	});
	assert.equal(closed.variant, "blink");
	assert.equal(closed.nextDelayMs, 100);

	const midOpening = advanceIdleEmoteAnimation(closed.state, {
		nowMs: 4_200,
		random: () => 0.5,
		idleMidFrame: true,
	});
	assert.equal(midOpening.variant, "mid");
	assert.equal(midOpening.nextDelayMs, 120);

	const reopened = advanceIdleEmoteAnimation(midOpening.state, {
		nowMs: 4_320,
		random: () => 0.25,
		idleMidFrame: true,
	});
	assert.equal(reopened.variant, "default");
	assert.equal(reopened.state.nextBlinkAtMs, 8_070);
});

test("three-frame double blink uses varied timings and longer open pause", () => {
	const state = createIdleEmoteAnimationState({
		nowMs: 1_000,
		random: () => 0,
	});

	const firstMid = advanceIdleEmoteAnimation(state, {
		nowMs: 4_000,
		random: () => 0.1,
		idleMidFrame: true,
	});
	assert.equal(firstMid.variant, "mid");
	assert.equal(firstMid.nextDelayMs, 80);

	const firstClosed = advanceIdleEmoteAnimation(firstMid.state, {
		nowMs: 4_080,
		random: () => 0.99,
		idleMidFrame: true,
	});
	assert.equal(firstClosed.variant, "blink");
	assert.equal(firstClosed.nextDelayMs, 70);

	const firstOpenMid = advanceIdleEmoteAnimation(firstClosed.state, {
		nowMs: 4_150,
		random: () => 0.99,
		idleMidFrame: true,
	});
	assert.equal(firstOpenMid.variant, "mid");
	assert.equal(firstOpenMid.nextDelayMs, 90);

	const pauseOpen = advanceIdleEmoteAnimation(firstOpenMid.state, {
		nowMs: 4_240,
		random: () => 0.99,
		idleMidFrame: true,
	});
	assert.equal(pauseOpen.variant, "default");
	assert.equal(pauseOpen.nextDelayMs, 120);

	const secondMid = advanceIdleEmoteAnimation(pauseOpen.state, {
		nowMs: 4_360,
		random: () => 0.99,
		idleMidFrame: true,
	});
	assert.equal(secondMid.variant, "mid");
	assert.equal(secondMid.nextDelayMs, 70);

	const secondClosed = advanceIdleEmoteAnimation(secondMid.state, {
		nowMs: 4_430,
		random: () => 0.99,
		idleMidFrame: true,
	});
	assert.equal(secondClosed.variant, "blink");
	assert.equal(secondClosed.nextDelayMs, 60);

	const secondOpenMid = advanceIdleEmoteAnimation(secondClosed.state, {
		nowMs: 4_490,
		random: () => 0.99,
		idleMidFrame: true,
	});
	assert.equal(secondOpenMid.variant, "mid");
	assert.equal(secondOpenMid.nextDelayMs, 80);
});
