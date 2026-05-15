import test from "node:test";
import assert from "node:assert/strict";
import {
  advancePostWelcomeGreeting,
  createPostWelcomeGreetingState,
  markWelcomeGreetingShown,
  startPostWelcomeGreetingOnDismiss,
} from "../warden-panel/post-welcome-greeting.ts";

test("post-welcome greeting does not start when dismiss happens before welcome was shown", () => {
  const state = createPostWelcomeGreetingState();

  const dismissedBeforeMount = startPostWelcomeGreetingOnDismiss(state, {
    nowMs: 1_000,
    reason: "user",
  });

  assert.equal(dismissedBeforeMount.activity, undefined);
  assert.equal(dismissedBeforeMount.nextDelayMs, undefined);

  const shownAfterDismiss = markWelcomeGreetingShown(dismissedBeforeMount.state);
  const later = advancePostWelcomeGreeting(shownAfterDismiss, { nowMs: 1_500 });
  assert.equal(later.activity, undefined);
});

test("post-welcome greeting starts after shown welcome is dismissed and returns to idle after hold duration", () => {
  const shown = markWelcomeGreetingShown(createPostWelcomeGreetingState());

  const started = startPostWelcomeGreetingOnDismiss(shown, {
    nowMs: 2_000,
    reason: "user",
  });

  assert.equal(started.activity, "hi");
  assert.equal(started.nextDelayMs, 2_000);

  const stillHeld = advancePostWelcomeGreeting(started.state, { nowMs: 3_999 });
  assert.equal(stillHeld.activity, "hi");
  assert.equal(stillHeld.nextDelayMs, 1);

  const expired = advancePostWelcomeGreeting(stillHeld.state, { nowMs: 4_000 });
  assert.equal(expired.activity, undefined);
  assert.equal(expired.nextDelayMs, undefined);
});

test("post-welcome greeting is one-shot and ignores later agent/tool auto-dismiss paths", () => {
  const shown = markWelcomeGreetingShown(createPostWelcomeGreetingState());
  const started = startPostWelcomeGreetingOnDismiss(shown, {
    nowMs: 1_000,
    reason: "user",
  });
  const expired = advancePostWelcomeGreeting(started.state, { nowMs: 3_000 });

  const agentDismiss = startPostWelcomeGreetingOnDismiss(expired.state, {
    nowMs: 4_000,
    reason: "agent_start",
  });
  assert.equal(agentDismiss.activity, undefined);

  const toolDismiss = startPostWelcomeGreetingOnDismiss(agentDismiss.state, {
    nowMs: 5_000,
    reason: "tool_call",
  });
  assert.equal(toolDismiss.activity, undefined);
});
