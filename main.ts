// Reverse the lines of a file, byte for byte.
//
// Only the LF byte (0x0A) ends a line. Everything else — CR, VT, FF,
// U+0085, U+2028, U+2029, NUL and other control characters, a leading
// U+FEFF, combining marks, astral characters, spaces and tabs at either
// end of a line — is ordinary line content and is preserved exactly.
// Working on raw Buffers (never decoding to a string) is what makes that
// guarantee trivial: no decoder can strip a BOM, no line reader can drop
// a CR, and no normalisation can touch the bytes.
//
// Line rules:
//   - empty input            -> empty output (the file is still written)
//   - "a\nb" and "a\nb\n"    -> "b\na\n"  (a trailing LF ends the last
//                              line; a last line without one still counts
//                              and gains an LF in the output)
//   - "a\n\n"                -> "\na\n"   (the empty second line is a line)
//   - "a\r\nb"               -> "b\na\r\n" (CR stays with its line; the
//                              separator we add is LF alone)
//
// Grader mode (no arguments): read the only file /input/<id>.in and write
// /output/<id>.out. Local mode (one argument): read that path and write
// the result to stdout as raw bytes, e.g. `node main.ts some.in > out`.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";

const LF = 0x0a;

/**
 * Return a new Buffer holding the lines of `input` in reverse order,
 * each line terminated by a single LF. Empty input gives an empty Buffer.
 */
export function reverseLines(input: Buffer): Buffer {
  if (input.length === 0) {
    return Buffer.alloc(0);
  }

  // Collect the [start, end) byte range of every line, excluding its LF.
  // Ranges are views into `input`, so collecting them copies nothing.
  const starts: number[] = [];
  const ends: number[] = [];
  let lineStart = 0;
  for (;;) {
    const lf = input.indexOf(LF, lineStart);
    if (lf === -1) {
      break;
    }
    starts.push(lineStart);
    ends.push(lf);
    lineStart = lf + 1;
  }
  // Whatever follows the final LF (if anything) is a last line with no
  // terminator. If the input ends exactly at an LF, lineStart equals the
  // length and there is no extra empty line after it.
  const hasUnterminatedLastLine = lineStart < input.length;
  if (hasUnterminatedLastLine) {
    starts.push(lineStart);
    ends.push(input.length);
  }

  // The output holds exactly the same line bytes plus one LF per line.
  // That is the input size when it already ends with LF, and one byte
  // more when the last line needs its LF added.
  const output = Buffer.alloc(input.length + (hasUnterminatedLastLine ? 1 : 0));
  let pos = 0;
  for (let i = starts.length - 1; i >= 0; i--) {
    const start = starts[i] as number;
    const end = ends[i] as number;
    input.copy(output, pos, start, end);
    pos += end - start;
    output[pos] = LF;
    pos += 1;
  }
  return output;
}

function runGraderMode(): void {
  const inputDir = "/input";
  const outputDir = "/output";
  const entries = readdirSync(inputDir)
    .filter((name) => name.endsWith(".in"))
    .sort();
  const inputName = entries[0];
  if (inputName === undefined) {
    throw new Error(`no .in file found in ${inputDir}`);
  }
  const id = basename(inputName, ".in");
  const data = readFileSync(join(inputDir, inputName));
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(outputDir, `${id}.out`), reverseLines(data));
}

function runLocalMode(path: string): void {
  const data = readFileSync(path);
  process.stdout.write(reverseLines(data));
}

const isMain =
  process.argv[1] !== undefined &&
  fileURLToPath(import.meta.url) === process.argv[1];

if (isMain) {
  const arg = process.argv[2];
  if (arg === undefined) {
    runGraderMode();
  } else {
    runLocalMode(arg);
  }
}
