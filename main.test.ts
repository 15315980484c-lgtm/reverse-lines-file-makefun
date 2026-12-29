// Byte-exact tests for reverseLines. Run with: node --test main.test.ts

import assert from "node:assert/strict";
import { test } from "node:test";

import { reverseLines } from "./main.ts";

function check(input: Buffer, expected: Buffer): void {
  assert.deepEqual(reverseLines(input), expected);
}

function checkText(input: string, expected: string): void {
  check(Buffer.from(input, "utf8"), Buffer.from(expected, "utf8"));
}

test("empty input gives empty output", () => {
  check(Buffer.alloc(0), Buffer.alloc(0));
});

test("a single LF is one empty line", () => {
  checkText("\n", "\n");
});

test("two LFs are two empty lines", () => {
  checkText("\n\n", "\n\n");
});

test("many LFs stay many LFs", () => {
  checkText("\n".repeat(17), "\n".repeat(17));
});

test("a trailing empty line is a line: a LF LF", () => {
  checkText("a\n\n", "\na\n");
});

test("last line without LF still counts: a LF b", () => {
  checkText("a\nb", "b\na\n");
});

test("trailing LF ends the last line: a LF b LF", () => {
  checkText("a\nb\n", "b\na\n");
});

test("single line without LF gains one", () => {
  checkText("hello", "hello\n");
});

test("single line with LF is unchanged", () => {
  checkText("hello\n", "hello\n");
});

test("CR belongs to its line, separator is LF alone", () => {
  checkText("a\r\nb", "b\na\r\n");
  checkText("a\r\nb\r\n", "b\r\na\r\n");
  checkText("a\rb\nc", "c\na\rb\n");
  checkText("\r\n", "\r\n");
  checkText("a\n\r", "\r\na\n");
});

test("BOM as first character travels with the first line", () => {
  checkText("\uFEFFfirst\nsecond\n", "second\n\uFEFFfirst\n");
  // And byte-for-byte: EF BB BF must survive at the start of that line.
  const out = reverseLines(Buffer.from("\uFEFFx\ny\n", "utf8"));
  assert.deepEqual(
    out,
    Buffer.concat([
      Buffer.from("y\n", "utf8"),
      Buffer.from([0xef, 0xbb, 0xbf]),
      Buffer.from("x\n", "utf8"),
    ]),
  );
});

test("BOM in the middle of a line is preserved", () => {
  checkText("a\uFEFFb\nc\n", "c\na\uFEFFb\n");
});

test("NUL and other control characters are preserved", () => {
  check(
    Buffer.from([0x61, 0x00, 0x01, 0x1b, 0x7f, 0x0a, 0x62, 0x00]),
    Buffer.from([0x62, 0x00, 0x0a, 0x61, 0x00, 0x01, 0x1b, 0x7f, 0x0a]),
  );
});

test("leading/trailing spaces and tabs are preserved", () => {
  checkText("  a  \n\tb\t\n   \n", "   \n\tb\t\n  a  \n");
});

test("VT, FF, U+0085, U+2028, U+2029 do not end a line", () => {
  checkText("a\vb\fc\n", "a\vb\fc\n");
  checkText("a\u0085b\nc\n", "c\na\u0085b\n");
  checkText("a\u2028b\nc\u2029d\n", "c\u2029d\na\u2028b\n");
});

test("combining marks and astral characters are preserved", () => {
  checkText("e\u0301\n\u{1F600}\u{20000}\n", "\u{1F600}\u{20000}\ne\u0301\n");
});

test("empty lines anywhere keep their places, reversed", () => {
  checkText("\na\n\nb\n\n", "\nb\n\na\n\n");
});

test("reversing twice restores LF-terminated input", () => {
  const original = Buffer.from("one\n\nthree \r\n\uFEFFfour\n", "utf8");
  assert.deepEqual(reverseLines(reverseLines(original)), original);
});

test("large input: 200k lines reverse correctly", () => {
  const n = 200_000;
  const lines: string[] = [];
  for (let i = 0; i < n; i++) lines.push(`line-${i}`);
  const input = Buffer.from(lines.join("\n") + "\n", "utf8");
  const expected = Buffer.from([...lines].reverse().join("\n") + "\n", "utf8");
  assert.deepEqual(reverseLines(input), expected);
});
