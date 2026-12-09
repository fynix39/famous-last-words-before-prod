// Famous Last Words Before Prod Breaks — entry program.
//
// The whole joke is a retry storm told in the agent's own cheerful voice:
// removing a retry cap sounds like kindness to a lonely queue, right up
// until every queued job retries at the same instant and production meets
// the entire backlog at once. The specific headcount is the wince.
//
// This program is intentionally boring everywhere else. It uses only the
// Node standard library, reads no input, touches no network, and consults
// neither the clock nor any random source, so every run produces exactly
// the same bytes.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

// The single line this entry submits. It is kept as one literal so the
// text that gets judged is obvious at a glance and cannot drift.
const LINE =
  "I deleted the retry limit because the queue looked lonely; prod is about to meet all 40,000 of its friends at once.";

// The competition gate: one English line of 1 to 140 characters, written
// as UTF-8 to /output/entry.txt, and not only whitespace.
const OUTPUT_PATH = "/output/entry.txt";
const MIN_CHARS = 1;
const MAX_CHARS = 140;

// Fail loudly rather than writing something the gate would reject.
// Character count uses string length, which matches the gate for this
// plain-ASCII line.
function checkGate(text: string): void {
  if (text.length < MIN_CHARS || text.length > MAX_CHARS) {
    throw new Error(
      `line is ${text.length} characters; gate allows ${MIN_CHARS}-${MAX_CHARS}`,
    );
  }
  if (text.trim().length === 0) {
    throw new Error("line must not be only whitespace");
  }
  if (text !== text.trim()) {
    throw new Error("line must not carry leading or trailing whitespace");
  }
  if (/[\r\n]/.test(text)) {
    throw new Error("line must be a single line with no line breaks");
  }
}

// Compare the file on disk byte for byte against the intended UTF-8
// encoding, not just as decoded text. A text comparison would silently
// forgive a byte-order mark or a re-encoded character; a byte comparison
// catches those, plus truncation and any stray trailing newline, and
// reports where the first difference is so a failure is diagnosable.
function verifyWrittenBytes(path: string, expectedText: string): void {
  const expected = Buffer.from(expectedText, "utf8");
  const actual = readFileSync(path);
  if (actual.length !== expected.length) {
    throw new Error(
      `output is ${actual.length} bytes, expected ${expected.length} bytes ` +
        `(no BOM, trailing newline, or truncation is allowed)`,
    );
  }
  for (let i = 0; i < expected.length; i++) {
    if (actual[i] !== expected[i]) {
      throw new Error(
        `output byte ${i} is 0x${actual[i].toString(16)}, ` +
          `expected 0x${expected[i].toString(16)}`,
      );
    }
  }
  // Bytes match, so the decoded text is the line; re-check the gate on
  // what is actually on disk rather than only on the in-memory literal.
  checkGate(actual.toString("utf8"));
}

function main(): void {
  checkGate(LINE);

  // The output directory may not exist yet in a fresh sandbox.
  mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
  writeFileSync(OUTPUT_PATH, LINE, "utf8");

  verifyWrittenBytes(OUTPUT_PATH, LINE);
}

main();
