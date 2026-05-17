import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../index.ts", import.meta.url), "utf-8");

test("welcome overlay ignores passive mouse move input", () => {
	assert.match(
		source,
		/function isPassiveMouseMoveInput\(data: string\): boolean/,
	);
	assert.match(source, /\(code & ~\(4 \| 8 \| 16 \| 32\)\) !== 3/);
	assert.match(source, /\(code & 32\) === 0/);
	assert.match(
		source,
		/handleInput: \(data: string\) => \{\s*if \(isPassiveMouseMoveInput\(data\)\) return;\s*dismiss\(\);\s*\}/,
	);
});
