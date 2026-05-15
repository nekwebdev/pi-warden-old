import test from "node:test";
import assert from "node:assert/strict";
import { createTrackedWorkingMessageSetter } from "../warden-panel/activity.ts";

test("tracked working message setter records latest activity", () => {
  const calls: Array<string | undefined> = [];
  const tracker = createTrackedWorkingMessageSetter((message) => calls.push(message));

  tracker.set("Reading files...");

  assert.equal(tracker.get(), "Reading files...");
  assert.deepEqual(calls, ["Reading files..."]);
});

test("tracked working message setter clears activity when message resets", () => {
  const calls: Array<string | undefined> = [];
  const tracker = createTrackedWorkingMessageSetter((message) => calls.push(message));

  tracker.set("Running tests...");
  tracker.set(undefined);

  assert.equal(tracker.get(), undefined);
  assert.deepEqual(calls, ["Running tests...", undefined]);
});

test("tracked working message setter trims blank activity to empty", () => {
  const tracker = createTrackedWorkingMessageSetter(() => {});

  tracker.set("   ");

  assert.equal(tracker.get(), undefined);
});

test("tracked working message setter can keep activity out of Pi's default working area", () => {
  const calls: Array<string | undefined> = [];
  const tracker = createTrackedWorkingMessageSetter((message) => calls.push(message), { forward: false });

  tracker.set("Reading files...");
  tracker.set(undefined);

  assert.equal(tracker.get(), undefined);
  assert.deepEqual(calls, [undefined, undefined]);
});

test("tracked working message setter can switch forwarding dynamically", () => {
  const calls: Array<string | undefined> = [];
  let forward = false;
  const tracker = createTrackedWorkingMessageSetter((message) => calls.push(message), { forward: () => forward });

  tracker.set("Hidden in warden panel");
  forward = true;
  tracker.set("Visible in powerline fallback");

  assert.equal(tracker.get(), "Visible in powerline fallback");
  assert.deepEqual(calls, [undefined, "Visible in powerline fallback"]);
});
