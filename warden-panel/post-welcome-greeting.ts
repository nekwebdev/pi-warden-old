export type PostWelcomeGreetingDismissReason = "user" | "timeout" | "agent_start" | "tool_call" | "session";

export interface PostWelcomeGreetingState {
  readonly welcomeShown: boolean;
  readonly dismissedBeforeShown: boolean;
  readonly started: boolean;
  readonly activeUntilMs: number | null;
}

export interface PostWelcomeGreetingOptions {
  nowMs?: number;
  holdDurationMs?: number;
}

export interface PostWelcomeGreetingDismissOptions extends PostWelcomeGreetingOptions {
  reason: PostWelcomeGreetingDismissReason;
}

export interface PostWelcomeGreetingStep {
  state: PostWelcomeGreetingState;
  activity?: "hi";
  nextDelayMs?: number;
}

const DEFAULT_HI_HOLD_DURATION_MS = 2_000;

function nowOrDefault(nowMs: number | undefined): number {
  return nowMs ?? Date.now();
}

function holdDurationOrDefault(holdDurationMs: number | undefined): number {
  if (!Number.isFinite(holdDurationMs)) return DEFAULT_HI_HOLD_DURATION_MS;
  return Math.max(0, Math.ceil(holdDurationMs ?? DEFAULT_HI_HOLD_DURATION_MS));
}

function remainingDelayMs(activeUntilMs: number, nowMs: number): number {
  return Math.max(0, Math.ceil(activeUntilMs - nowMs));
}

function isGreetingDismissReason(reason: PostWelcomeGreetingDismissReason): boolean {
  return reason === "user" || reason === "timeout";
}

export function createPostWelcomeGreetingState(): PostWelcomeGreetingState {
  return {
    welcomeShown: false,
    dismissedBeforeShown: false,
    started: false,
    activeUntilMs: null,
  };
}

export function markWelcomeGreetingShown(state: PostWelcomeGreetingState): PostWelcomeGreetingState {
  if (state.dismissedBeforeShown || state.started) return state;
  return {
    ...state,
    welcomeShown: true,
  };
}

export function startPostWelcomeGreetingOnDismiss(
  state: PostWelcomeGreetingState,
  options: PostWelcomeGreetingDismissOptions,
): PostWelcomeGreetingStep {
  const nowMs = nowOrDefault(options.nowMs);

  if (!state.welcomeShown) {
    return {
      state: {
        ...state,
        dismissedBeforeShown: true,
      },
    };
  }

  if (state.started || !isGreetingDismissReason(options.reason)) {
    return { state };
  }

  const holdDurationMs = holdDurationOrDefault(options.holdDurationMs);
  const activeUntilMs = nowMs + holdDurationMs;
  return {
    state: {
      ...state,
      started: true,
      activeUntilMs,
    },
    activity: "hi",
    nextDelayMs: holdDurationMs,
  };
}

export function advancePostWelcomeGreeting(
  state: PostWelcomeGreetingState,
  options: PostWelcomeGreetingOptions = {},
): PostWelcomeGreetingStep {
  if (!state.activeUntilMs) return { state };

  const nowMs = nowOrDefault(options.nowMs);
  if (nowMs < state.activeUntilMs) {
    return {
      state,
      activity: "hi",
      nextDelayMs: remainingDelayMs(state.activeUntilMs, nowMs),
    };
  }

  return {
    state: {
      ...state,
      activeUntilMs: null,
    },
  };
}
