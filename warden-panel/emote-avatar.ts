// ASCII avatar frames adapted from pi-emote's emotes/ascii/fallback.yaml.
// Image avatar metadata mirrors pi-emote's emotes/default/emotes.json.
// Source: https://github.com/cgxeiji/pi-emote
// License: MIT, Copyright (c) 2026 Eiji Onchi.

import { renderKittyImageLine } from "./emote-image-renderer.ts";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { WardenImageEmoteProfile } from "./display.ts";

export type AsciiEmoteState =
	| "hi"
	| "idle"
	| "think"
	| "talk"
	| "read"
	| "write"
	| "tool"
	| "failure"
	| "compact";

export type AsciiEmoteEntry =
	| string
	| ReadonlyArray<string>
	| Readonly<Record<string, string>>;

export type EmoteActivityState = AsciiEmoteState;

export type AsciiEmoteCatalogue = Readonly<
	Record<AsciiEmoteState, AsciiEmoteEntry>
>;

export interface AsciiEmoteFrameSelection {
	sequenceIndex?: number;
	variant?: string;
	random?: () => number;
}

export type IdleEmoteAnimationVariant = "default" | "mid" | "blink";
export type IdleEmoteAnimationPhase =
	| "waiting"
	| "blink"
	| "betweenDoubleBlink"
	| "secondBlink"
	| "finishingDoubleBlink"
	| "threeFrame";

interface IdleEmoteAnimationSequenceFrame {
	variant: IdleEmoteAnimationVariant;
	durationMs: number;
}

export interface IdleEmoteAnimationState {
	nextBlinkAtMs: number;
	phase: IdleEmoteAnimationPhase;
	sequence?: readonly IdleEmoteAnimationSequenceFrame[];
	sequenceIndex?: number;
}

export interface IdleEmoteAnimationOptions {
	nowMs?: number;
	random?: () => number;
	blinkIntervalMs?: readonly [number, number];
	idleMidFrame?: boolean;
}

export interface IdleEmoteAnimationStep {
	state: IdleEmoteAnimationState;
	variant: IdleEmoteAnimationVariant;
	nextDelayMs: number;
}

export type TalkEmoteAnimationVariant =
	| "close"
	| "open_small"
	| "open_medium"
	| "open_wide";

export interface TalkEmoteAnimationState {
	startedAtMs: number;
	lastTokenAtMs: number;
	wordCount: number;
	mouthClosed: boolean;
	variant: TalkEmoteAnimationVariant;
	nextFrameAtMs: number;
	endedAtMs?: number;
}

export interface TalkEmoteAnimationOptions {
	nowMs?: number;
	random?: () => number;
	readingSpeedWordsPerSecond?: number;
	talkTickMs?: number;
	tokenGapMs?: number;
	maxPostStreamTalkMs?: number;
}

export interface TalkEmoteAnimationStep {
	state: TalkEmoteAnimationState;
	variant: TalkEmoteAnimationVariant;
	active: boolean;
	nextDelayMs: number;
}

export interface CycleEmoteAnimationState {
	frameIndex: number;
	direction: 1 | -1;
	nextFrameAtMs: number;
	stepCount: number;
}

export interface CycleEmoteAnimationOptions {
	nowMs?: number;
	cycleMs?: number;
	maxSteps?: number;
	loop?: boolean;
}

export interface CycleEmoteAnimationStep {
	state: CycleEmoteAnimationState;
	sequenceIndex: number;
	nextDelayMs: number;
	active: boolean;
}

export type EmoteAvatarRendererKind = "ascii" | "image";

export interface EmoteAvatarRenderCapabilities {
	ascii?: boolean;
	image?: boolean;
}

export interface EmoteAvatarRenderOptions extends AsciiEmoteFrameSelection {
	capabilities?: EmoteAvatarRenderCapabilities;
	preferredRenderer?: EmoteAvatarRendererKind;
	profile?: WardenImageEmoteProfile;
	widthCells?: number;
}

export interface AsciiEmoteAvatarRenderOutput {
	kind: "ascii";
	state: EmoteActivityState;
	lines: string[];
}

export interface ImageEmoteAvatarRenderOutput {
	kind: "image";
	state: EmoteActivityState;
	imagePath: string;
	lines: string[];
	fallbackLines: string[];
}

export type EmoteAvatarRenderOutput =
	| AsciiEmoteAvatarRenderOutput
	| ImageEmoteAvatarRenderOutput;

const PI_EMOTE_ASCII_CATALOGUE: AsciiEmoteCatalogue = {
	hi: { default: "(^ ◡ ^)/" },
	idle: { default: "(• ◡ •)", blink: "(- ◡ -)" },
	think: { default: "(• _ •)?", hard: "(-᷅ _ -᷄)๑" },
	talk: {
		close: "(• _ •)",
		open_small: "(• . •)",
		open_medium: "(• o •)",
		open_wide: "(• O •)",
	},
	read: ["( ╭ರᴥ•́)", "( ╭ರᴥ•)"],
	write: ["( ｡ ｡).φ", "( ｡ ｡)φ."],
	tool: ["( • ω•)n", "( • ω•)m"],
	failure: ["( ° Д°)#", "( ° Д°)!"],
	compact: "(-᷅ _ -᷄;)",
} as const;

const MODULE_DIR = dirname(fileURLToPath(import.meta.url));
const PACKAGE_ROOT = resolve(MODULE_DIR, "..");

type ImageEmoteMetadata = Readonly<Record<string, unknown>>;

function loadImageEmoteMetadata(
	profile: WardenImageEmoteProfile,
): ImageEmoteMetadata {
	return JSON.parse(
		readFileSync(
			resolve(PACKAGE_ROOT, "emotes/pi-emote", profile, "emotes.json"),
			"utf8",
		),
	) as ImageEmoteMetadata;
}

function imagePathForProfile(
	profile: WardenImageEmoteProfile,
	state: string,
	fileName: string,
): string {
	return `emotes/pi-emote/${profile}/${state}/${fileName}`;
}

function imageSequenceForProfile(
	profile: WardenImageEmoteProfile,
	state: string,
): string[] {
	try {
		const stateDir = resolve(PACKAGE_ROOT, "emotes/pi-emote", profile, state);
		const frameNames = readdirSync(stateDir)
			.filter(
				(fileName) =>
					fileName.startsWith(state) &&
					fileName.endsWith(".png") &&
					/^\d+$/.test(fileName.slice(state.length, -4)),
			)
			.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
		if (frameNames.length > 0) {
			return frameNames.map((fileName) =>
				imagePathForProfile(profile, state, fileName),
			);
		}
	} catch {
		// Fall back to conventional first frame when profile assets are incomplete.
	}

	return [imagePathForProfile(profile, state, `${state}1.png`)];
}

function stateMetadataToEntry(
	profile: WardenImageEmoteProfile,
	state: string,
	metadata: unknown,
): AsciiEmoteEntry {
	if (
		typeof metadata === "object" &&
		metadata !== null &&
		!Array.isArray(metadata)
	) {
		const raw = metadata as Record<string, unknown>;
		if (
			typeof raw.weights === "object" &&
			raw.weights !== null &&
			!Array.isArray(raw.weights)
		) {
			const weightedFiles = Object.keys(raw.weights);
			return {
				close: imagePathForProfile(
					profile,
					state,
					weightedFiles[0] ?? `${state}_close.png`,
				),
				open_small: imagePathForProfile(
					profile,
					state,
					weightedFiles[1] ?? `${state}_small.png`,
				),
				open_medium: imagePathForProfile(
					profile,
					state,
					weightedFiles[2] ?? `${state}_mid.png`,
				),
				open_wide: imagePathForProfile(
					profile,
					state,
					weightedFiles[3] ?? `${state}_wide.png`,
				),
			};
		}

		const entry: Record<string, string> = {};
		for (const [variant, fileName] of Object.entries(raw)) {
			if (typeof fileName === "string")
				entry[variant] = imagePathForProfile(profile, state, fileName);
		}
		return entry;
	}

	return imagePathForProfile(profile, state, `${state}1.png`);
}

function buildImageCatalogue(
	profile: WardenImageEmoteProfile,
): AsciiEmoteCatalogue {
	const metadata = loadImageEmoteMetadata(profile);
	return {
		hi: [
			imagePathForProfile(profile, "hi", "hi1.png"),
			imagePathForProfile(profile, "hi", "hi2.png"),
		],
		idle: stateMetadataToEntry(profile, "idle", metadata.idle),
		think: stateMetadataToEntry(profile, "think", metadata.think),
		talk: stateMetadataToEntry(profile, "talk", metadata.talk),
		read: [
			imagePathForProfile(profile, "read", "read1.png"),
			imagePathForProfile(profile, "read", "read2.png"),
		],
		write: [
			imagePathForProfile(profile, "write", "write1.png"),
			imagePathForProfile(profile, "write", "write2.png"),
		],
		tool: [
			imagePathForProfile(profile, "tool", "tool1.png"),
			imagePathForProfile(profile, "tool", "tool2.png"),
		],
		failure: imageSequenceForProfile(profile, "failure"),
		compact: imagePathForProfile(profile, "compact", "compact1.png"),
	};
}

const PI_EMOTE_IMAGE_CATALOGUES: Readonly<
	Record<WardenImageEmoteProfile, AsciiEmoteCatalogue>
> = {
	default: buildImageCatalogue("default"),
	blue: buildImageCatalogue("blue"),
} as const;

const TALK_FRAME_WEIGHTS = [
	{ variant: "close", weight: 0.15 },
	{ variant: "open_small", weight: 0.3 },
	{ variant: "open_medium", weight: 0.35 },
	{ variant: "open_wide", weight: 0.2 },
] as const;

const DEFAULT_BLINK_INTERVAL_MS = [3000, 6000] as const;
const BLINK_DURATION_MS = 150;
const DOUBLE_BLINK_GAP_MS = 100;
const DOUBLE_BLINK_PROBABILITY = 0.15;
const DEFAULT_TALK_TICK_MS = 100;
const DEFAULT_TALK_TOKEN_GAP_MS = 200;
const DEFAULT_READING_SPEED_WORDS_PER_SECOND = 4;
const DEFAULT_MAX_POST_STREAM_TALK_MS = 500;
const DEFAULT_CYCLE_MS = 400;
const THREE_FRAME_SINGLE_BLINK_SEQUENCE: readonly IdleEmoteAnimationSequenceFrame[] =
	[
		{ variant: "mid", durationMs: 100 },
		{ variant: "blink", durationMs: 100 },
		{ variant: "mid", durationMs: 120 },
	] as const;
const THREE_FRAME_DOUBLE_BLINK_SEQUENCE: readonly IdleEmoteAnimationSequenceFrame[] =
	[
		{ variant: "mid", durationMs: 80 },
		{ variant: "blink", durationMs: 70 },
		{ variant: "mid", durationMs: 90 },
		{ variant: "default", durationMs: 120 },
		{ variant: "mid", durationMs: 70 },
		{ variant: "blink", durationMs: 60 },
		{ variant: "mid", durationMs: 80 },
	] as const;

function isFrameList(entry: AsciiEmoteEntry): entry is ReadonlyArray<string> {
	return Array.isArray(entry);
}

function isFrameMap(
	entry: AsciiEmoteEntry,
): entry is Readonly<Record<string, string>> {
	return typeof entry === "object" && entry !== null && !Array.isArray(entry);
}

function orderedVariantNames(
	entry: Readonly<Record<string, string>>,
): string[] {
	return Object.entries(entry)
		.filter(([, fileName]) => typeof fileName === "string")
		.map(([variant]) => variant);
}

export function selectImageEmoteVariantName(
	state: AsciiEmoteState,
	entry: AsciiEmoteEntry,
	selection: AsciiEmoteFrameSelection = {},
): string | undefined {
	if (!isFrameMap(entry)) return undefined;

	if (selection.variant && entry[selection.variant]) return selection.variant;

	if (state === "think" && selection.sequenceIndex !== undefined) {
		const variants = orderedVariantNames(entry);
		if (variants.length > 0) {
			return variants[
				normalizeSequenceIndex(selection.sequenceIndex, variants.length)
			];
		}
	}

	if (state === "talk" && selection.random) {
		return selectWeightedTalkVariant(selection.random);
	}

	return undefined;
}

function defaultFrameForEntry(entry: AsciiEmoteEntry): string {
	if (typeof entry === "string") return entry;
	if (isFrameList(entry))
		return entry[0] ?? defaultFrameForEntry(PI_EMOTE_ASCII_CATALOGUE.idle);
	return (
		entry.default ??
		Object.values(entry)[0] ??
		defaultFrameForEntry(PI_EMOTE_ASCII_CATALOGUE.idle)
	);
}

function normalizeSequenceIndex(
	sequenceIndex: number | undefined,
	frameCount: number,
): number {
	if (frameCount <= 0) return 0;
	const integerIndex = Math.trunc(sequenceIndex ?? 0);
	return ((integerIndex % frameCount) + frameCount) % frameCount;
}

function normalizedRandom(random: (() => number) | undefined): number {
	const value = random?.() ?? 0;
	if (!Number.isFinite(value)) return 0;
	return Math.min(Math.max(value, 0), Number.EPSILON + 1) % 1;
}

function randomInRange(
	random: (() => number) | undefined,
	range: readonly [number, number],
): number {
	const [min, max] = range;
	return min + normalizedRandom(random) * (max - min);
}

function clampDelayMs(delayMs: number): number {
	if (!Number.isFinite(delayMs)) return 0;
	return Math.max(0, Math.ceil(delayMs));
}

export function createIdleEmoteAnimationState(
	options: IdleEmoteAnimationOptions = {},
): IdleEmoteAnimationState {
	const nowMs = options.nowMs ?? Date.now();
	return {
		phase: "waiting",
		nextBlinkAtMs:
			nowMs +
			randomInRange(
				options.random,
				options.blinkIntervalMs ?? DEFAULT_BLINK_INTERVAL_MS,
			),
	};
}

export function advanceIdleEmoteAnimation(
	state: IdleEmoteAnimationState,
	options: IdleEmoteAnimationOptions = {},
): IdleEmoteAnimationStep {
	const nowMs = options.nowMs ?? Date.now();
	const blinkIntervalMs = options.blinkIntervalMs ?? DEFAULT_BLINK_INTERVAL_MS;

	if (state.phase === "threeFrame") {
		const sequence = state.sequence ?? THREE_FRAME_SINGLE_BLINK_SEQUENCE;
		const sequenceIndex = state.sequenceIndex ?? 0;
		const previousFrame = sequence[Math.max(0, sequenceIndex - 1)] ?? {
			variant: "default",
			durationMs: 0,
		};
		if (nowMs < state.nextBlinkAtMs) {
			return {
				state,
				variant: previousFrame.variant,
				nextDelayMs: clampDelayMs(state.nextBlinkAtMs - nowMs),
			};
		}

		const nextFrame = sequence[sequenceIndex];
		if (nextFrame) {
			return {
				state: {
					phase: "threeFrame",
					nextBlinkAtMs: nowMs + nextFrame.durationMs,
					sequence,
					sequenceIndex: sequenceIndex + 1,
				},
				variant: nextFrame.variant,
				nextDelayMs: nextFrame.durationMs,
			};
		}

		const nextDelayMs = randomInRange(options.random, blinkIntervalMs);
		return {
			state: {
				phase: "waiting",
				nextBlinkAtMs: nowMs + nextDelayMs,
			},
			variant: "default",
			nextDelayMs: clampDelayMs(nextDelayMs),
		};
	}

	if (state.phase === "waiting") {
		if (nowMs < state.nextBlinkAtMs) {
			return {
				state,
				variant: "default",
				nextDelayMs: clampDelayMs(state.nextBlinkAtMs - nowMs),
			};
		}

		const doubleBlink =
			normalizedRandom(options.random) < DOUBLE_BLINK_PROBABILITY;
		if (options.idleMidFrame === true) {
			const sequence = doubleBlink
				? THREE_FRAME_DOUBLE_BLINK_SEQUENCE
				: THREE_FRAME_SINGLE_BLINK_SEQUENCE;
			const firstFrame = sequence[0];
			return {
				state: {
					phase: "threeFrame",
					nextBlinkAtMs: nowMs + firstFrame.durationMs,
					sequence,
					sequenceIndex: 1,
				},
				variant: firstFrame.variant,
				nextDelayMs: firstFrame.durationMs,
			};
		}

		return {
			state: {
				phase: doubleBlink ? "betweenDoubleBlink" : "blink",
				nextBlinkAtMs: nowMs + BLINK_DURATION_MS,
			},
			variant: "blink",
			nextDelayMs: BLINK_DURATION_MS,
		};
	}

	if (state.phase === "blink") {
		if (nowMs < state.nextBlinkAtMs) {
			return {
				state,
				variant: "blink",
				nextDelayMs: clampDelayMs(state.nextBlinkAtMs - nowMs),
			};
		}

		const nextDelayMs = randomInRange(options.random, blinkIntervalMs);
		return {
			state: {
				phase: "waiting",
				nextBlinkAtMs: nowMs + nextDelayMs,
			},
			variant: "default",
			nextDelayMs: clampDelayMs(nextDelayMs),
		};
	}

	if (state.phase === "betweenDoubleBlink") {
		if (nowMs < state.nextBlinkAtMs) {
			return {
				state,
				variant: "blink",
				nextDelayMs: clampDelayMs(state.nextBlinkAtMs - nowMs),
			};
		}

		return {
			state: {
				phase: "secondBlink",
				nextBlinkAtMs: nowMs + DOUBLE_BLINK_GAP_MS,
			},
			variant: "default",
			nextDelayMs: DOUBLE_BLINK_GAP_MS,
		};
	}

	if (state.phase === "secondBlink") {
		if (nowMs < state.nextBlinkAtMs) {
			return {
				state,
				variant: "default",
				nextDelayMs: clampDelayMs(state.nextBlinkAtMs - nowMs),
			};
		}

		return {
			state: {
				phase: "finishingDoubleBlink",
				nextBlinkAtMs: nowMs + BLINK_DURATION_MS,
			},
			variant: "blink",
			nextDelayMs: BLINK_DURATION_MS,
		};
	}

	if (state.phase === "finishingDoubleBlink") {
		if (nowMs < state.nextBlinkAtMs) {
			return {
				state,
				variant: "blink",
				nextDelayMs: clampDelayMs(state.nextBlinkAtMs - nowMs),
			};
		}

		const nextDelayMs = randomInRange(options.random, blinkIntervalMs);
		return {
			state: {
				phase: "waiting",
				nextBlinkAtMs: nowMs + nextDelayMs,
			},
			variant: "default",
			nextDelayMs: clampDelayMs(nextDelayMs),
		};
	}

	return {
		state: createIdleEmoteAnimationState({
			nowMs,
			random: options.random,
			blinkIntervalMs,
		}),
		variant: "default",
		nextDelayMs: 0,
	};
}

function selectWeightedTalkVariant(
	random: (() => number) | undefined,
): TalkEmoteAnimationVariant {
	const roll = normalizedRandom(random);
	let threshold = 0;
	for (const frame of TALK_FRAME_WEIGHTS) {
		threshold += frame.weight;
		if (roll < threshold) return frame.variant;
	}
	return TALK_FRAME_WEIGHTS[TALK_FRAME_WEIGHTS.length - 1].variant;
}

function countWords(text: string): number {
	return text.split(/\s+/).filter((word) => word.length > 0).length;
}

function talkTargetDurationMs(
	state: TalkEmoteAnimationState,
	readingSpeedWordsPerSecond: number,
): number {
	if (
		!Number.isFinite(readingSpeedWordsPerSecond) ||
		readingSpeedWordsPerSecond <= 0
	)
		return 0;
	return (state.wordCount / readingSpeedWordsPerSecond) * 1000;
}

function minPositiveDelay(delays: number[]): number {
	const positiveDelays = delays.filter(
		(delay) => Number.isFinite(delay) && delay > 0,
	);
	if (positiveDelays.length === 0) return 0;
	return clampDelayMs(Math.min(...positiveDelays));
}

export function createCycleEmoteAnimationState(
	options: CycleEmoteAnimationOptions = {},
): CycleEmoteAnimationState {
	const nowMs = options.nowMs ?? Date.now();
	return {
		frameIndex: 0,
		direction: 1,
		nextFrameAtMs: nowMs + (options.cycleMs ?? DEFAULT_CYCLE_MS),
		stepCount: 0,
	};
}

export function advanceCycleEmoteAnimation(
	state: CycleEmoteAnimationState,
	frameCount: number,
	options: CycleEmoteAnimationOptions = {},
): CycleEmoteAnimationStep {
	const nowMs = options.nowMs ?? Date.now();
	const cycleMs = options.cycleMs ?? DEFAULT_CYCLE_MS;
	const maxSteps = options.maxSteps;
	if (maxSteps !== undefined && state.stepCount >= maxSteps) {
		return {
			state,
			sequenceIndex: normalizeSequenceIndex(
				state.frameIndex,
				Math.max(1, frameCount),
			),
			nextDelayMs: 0,
			active: false,
		};
	}

	if (frameCount <= 1) {
		return {
			state: {
				frameIndex: 0,
				direction: 1,
				nextFrameAtMs: nowMs + cycleMs,
				stepCount: state.stepCount + 1,
			},
			sequenceIndex: 0,
			nextDelayMs: cycleMs,
			active: maxSteps === undefined || state.stepCount + 1 < maxSteps,
		};
	}

	if (nowMs < state.nextFrameAtMs) {
		return {
			state,
			sequenceIndex: normalizeSequenceIndex(state.frameIndex, frameCount),
			nextDelayMs: clampDelayMs(state.nextFrameAtMs - nowMs),
			active: true,
		};
	}

	const loop = options.loop === true;
	let frameIndex = loop
		? normalizeSequenceIndex(state.frameIndex + 1, frameCount)
		: state.frameIndex + state.direction;
	let direction = state.direction;
	if (!loop) {
		if (frameIndex >= frameCount - 1) {
			frameIndex = frameCount - 1;
			direction = -1;
		}
		if (frameIndex <= 0) {
			frameIndex = 0;
			direction = 1;
		}
	}

	const stepCount = state.stepCount + 1;
	return {
		state: {
			frameIndex,
			direction,
			nextFrameAtMs: nowMs + cycleMs,
			stepCount,
		},
		sequenceIndex: frameIndex,
		nextDelayMs: cycleMs,
		active: maxSteps === undefined || stepCount < maxSteps,
	};
}

export function createTalkEmoteAnimationState(
	options: TalkEmoteAnimationOptions = {},
): TalkEmoteAnimationState {
	const nowMs = options.nowMs ?? Date.now();
	const talkTickMs = options.talkTickMs ?? DEFAULT_TALK_TICK_MS;
	return {
		startedAtMs: nowMs,
		lastTokenAtMs: nowMs,
		wordCount: 0,
		mouthClosed: false,
		variant: selectWeightedTalkVariant(options.random),
		nextFrameAtMs: nowMs + talkTickMs,
	};
}

export function recordTalkEmoteToken(
	state: TalkEmoteAnimationState,
	text: string,
	options: TalkEmoteAnimationOptions = {},
): TalkEmoteAnimationState {
	const nowMs = options.nowMs ?? Date.now();
	const { endedAtMs: _endedAtMs, ...activeState } = state;
	return {
		...activeState,
		lastTokenAtMs: nowMs,
		wordCount: state.wordCount + countWords(text),
		mouthClosed: false,
	};
}

export function endTalkEmoteAnimation(
	state: TalkEmoteAnimationState,
	options: TalkEmoteAnimationOptions = {},
): TalkEmoteAnimationState {
	return {
		...state,
		mouthClosed: false,
		endedAtMs: options.nowMs ?? Date.now(),
	};
}

export function advanceTalkEmoteAnimation(
	state: TalkEmoteAnimationState,
	options: TalkEmoteAnimationOptions = {},
): TalkEmoteAnimationStep {
	const nowMs = options.nowMs ?? Date.now();
	const talkTickMs = options.talkTickMs ?? DEFAULT_TALK_TICK_MS;
	const tokenGapMs = options.tokenGapMs ?? DEFAULT_TALK_TOKEN_GAP_MS;
	const readingSpeedWordsPerSecond =
		options.readingSpeedWordsPerSecond ??
		DEFAULT_READING_SPEED_WORDS_PER_SECOND;
	const maxPostStreamTalkMs =
		options.maxPostStreamTalkMs ?? DEFAULT_MAX_POST_STREAM_TALK_MS;
	const targetDurationMs = talkTargetDurationMs(
		state,
		readingSpeedWordsPerSecond,
	);
	const readingEndsAtMs = state.startedAtMs + targetDurationMs;
	const targetEndsAtMs =
		state.endedAtMs === undefined
			? readingEndsAtMs
			: Math.min(
					readingEndsAtMs,
					state.endedAtMs + Math.max(0, maxPostStreamTalkMs),
				);

	if (state.endedAtMs !== undefined && nowMs >= targetEndsAtMs) {
		return {
			state,
			variant: "close",
			active: false,
			nextDelayMs: 0,
		};
	}

	const mouthClosed =
		state.endedAtMs === undefined && nowMs - state.lastTokenAtMs >= tokenGapMs;
	let variant = state.variant;
	let nextFrameAtMs = state.nextFrameAtMs;
	if (nowMs >= nextFrameAtMs) {
		variant = mouthClosed ? "close" : selectWeightedTalkVariant(options.random);
		nextFrameAtMs = nowMs + talkTickMs;
	}

	const nextDelayMs = minPositiveDelay([
		nextFrameAtMs - nowMs,
		state.endedAtMs === undefined
			? state.lastTokenAtMs + tokenGapMs - nowMs
			: Number.POSITIVE_INFINITY,
		state.endedAtMs === undefined
			? Number.POSITIVE_INFINITY
			: targetEndsAtMs - nowMs,
	]);

	return {
		state: {
			...state,
			mouthClosed,
			variant,
			nextFrameAtMs,
		},
		variant,
		active: true,
		nextDelayMs,
	};
}

export function selectAsciiEmoteFrame(
	state: AsciiEmoteState,
	selection: AsciiEmoteFrameSelection = {},
): string {
	const entry =
		PI_EMOTE_ASCII_CATALOGUE[state] ?? PI_EMOTE_ASCII_CATALOGUE.idle;
	if (typeof entry === "string") return entry;
	if (isFrameList(entry)) {
		return (
			entry[normalizeSequenceIndex(selection.sequenceIndex, entry.length)] ??
			defaultFrameForEntry(PI_EMOTE_ASCII_CATALOGUE.idle)
		);
	}
	const variant = selectImageEmoteVariantName(state, entry, selection);
	if (variant && entry[variant]) return entry[variant];
	return defaultFrameForEntry(entry);
}

export function getAsciiEmoteCatalogue(): AsciiEmoteCatalogue {
	return PI_EMOTE_ASCII_CATALOGUE;
}

export function getEmoteFrameCount(
	state: AsciiEmoteState,
	profile?: WardenImageEmoteProfile,
): number {
	const catalogue = profile
		? PI_EMOTE_IMAGE_CATALOGUES[profile]
		: PI_EMOTE_ASCII_CATALOGUE;
	const entry = catalogue[state] ?? catalogue.idle;
	if (isFrameList(entry)) return entry.length;
	if (isFrameMap(entry)) return Math.max(1, orderedVariantNames(entry).length);
	return 1;
}

export function getDefaultEmoteAvatarLines(): string[] {
	return [selectAsciiEmoteFrame("idle")];
}

export function classifyEmoteActivity(
	activity: string | undefined,
): EmoteActivityState {
	const normalized = activity?.trim().toLowerCase() ?? "";
	if (!normalized) return "idle";

	if (/\b(read|reading)\b/.test(normalized)) return "read";
	if (/\b(writ(e|ing)|edit(ing)?)\b/.test(normalized)) return "write";
	if (/\b(fail(?:ed|ure)?|error|exception|crash|broken)\b/.test(normalized))
		return "failure";
	if (/\b(tool|terminal|bash|command|running)\b/.test(normalized))
		return "tool";
	if (/\b(think|thinking|reason|reasoning|channeling)\b/.test(normalized))
		return "think";
	if (/\b(compact|compacting|context)\b/.test(normalized)) return "compact";
	if (/\b(hi|hello|hey|greet(?:ing)?)\b/.test(normalized)) return "hi";
	if (
		/\b(talk|talking|answer(?:ing)?|respond(?:ing)?|reply(?:ing)?|conversation(?:al)?)\b/.test(
			normalized,
		)
	)
		return "talk";

	return "idle";
}

export function imageEmoteProfileHasIdleMidFrame(
	profile: WardenImageEmoteProfile,
): boolean {
	const idleEntry = PI_EMOTE_IMAGE_CATALOGUES[profile].idle;
	return (
		typeof idleEntry === "object" &&
		!isFrameList(idleEntry) &&
		typeof idleEntry.mid === "string"
	);
}

function selectImageEmotePath(
	state: AsciiEmoteState,
	selection: EmoteAvatarRenderOptions = {},
): string {
	const catalogue = PI_EMOTE_IMAGE_CATALOGUES[selection.profile ?? "default"];
	const entry = catalogue[state] ?? catalogue.idle;
	if (typeof entry === "string") return entry;
	if (isFrameList(entry)) {
		return (
			entry[normalizeSequenceIndex(selection.sequenceIndex, entry.length)] ??
			defaultFrameForEntry(catalogue.idle)
		);
	}
	const variant = selectImageEmoteVariantName(state, entry, selection);
	if (variant && entry[variant]) return entry[variant];
	return defaultFrameForEntry(entry);
}

function resolveImageEmotePath(imagePath: string): string {
	return resolve(PACKAGE_ROOT, imagePath);
}

export function renderEmoteAvatarForActivity(
	activity: string | undefined,
	options: EmoteAvatarRenderOptions = {},
): EmoteAvatarRenderOutput {
	const state = classifyEmoteActivity(activity);
	const fallbackLines = [selectAsciiEmoteFrame(state, options)];
	if (
		options.preferredRenderer === "image" &&
		options.capabilities?.image === true
	) {
		const imagePath = resolveImageEmotePath(
			selectImageEmotePath(state, options),
		);
		return {
			kind: "image",
			state,
			imagePath,
			lines: [
				renderKittyImageLine(imagePath, { widthCells: options.widthCells }),
			],
			fallbackLines,
		};
	}
	return {
		kind: "ascii",
		state,
		lines: fallbackLines,
	};
}

export function getEmoteAvatarForActivity(
	activity: string | undefined,
): string[] {
	return renderEmoteAvatarForActivity(activity).lines;
}
