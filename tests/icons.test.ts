import test from "node:test";
import assert from "node:assert/strict";
import { getIcons, getSeparatorChars, hasNerdFonts } from "../icons.ts";

function withFontEnv(env: Record<string, string | undefined>, fn: () => void): void {
  const keys = [
    "POWERLINE_NERD_FONTS",
    "GHOSTTY_RESOURCES_DIR",
    "TERM_PROGRAM",
    "TERM",
  ];
  const original = new Map(keys.map((key) => [key, process.env[key]]));

  try {
    for (const key of keys) delete process.env[key];
    for (const [key, value] of Object.entries(env)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    fn();
  } finally {
    for (const key of keys) {
      const value = original.get(key);
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test("Nerd Font detection recognizes terminal identity forwarded only through TERM", () => {
  withFontEnv({ TERM: "xterm-ghostty" }, () => {
    assert.equal(hasNerdFonts(), true);
    assert.equal(getSeparatorChars().powerlineLeft, "\uE0B0");
    assert.equal(getIcons().pi, "\uE22C");
  });
});
