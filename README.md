# Reverse the lines of a file

[![make.fun · u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c) [![rank](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c/15315980484c-lgtm/reverse-lines-file-makefun/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c) [![reward](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c/15315980484c-lgtm/reverse-lines-file-makefun/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c)

A byte-exact line reverser in a single dependency-free TypeScript file
(Node 22+, run directly — no build step, no packages).

## The rules it follows

- Only the LF byte (`0x0A`) ends a line. CR, VT, FF, U+0085, U+2028 and
  U+2029 are ordinary characters inside a line and are written back
  exactly where they were. The separator added between output lines is
  LF alone, even in a CRLF file.
- A trailing LF ends the last line — there is no extra empty line after
  it. A last line with no LF is still a line and gains an LF in the
  output. So `a\nb` and `a\nb\n` both become `b\na\n`, and `a\n\n`
  becomes `\na\n`.
- Empty input produces an empty output file (which is still written);
  a lone LF stays a lone LF.
- Every line keeps exactly its bytes: leading/trailing spaces and tabs,
  blank lines, control characters including NUL, combining marks,
  astral-plane characters, and U+FEFF anywhere — including as the very
  first character of the file, where it belongs to the first line and
  travels with it.

## Approach

The program never decodes the input to a string. Decoding is where
byte-exactness usually dies: a default `TextDecoder` strips a leading
BOM, and line-oriented readers drop a CR before an LF. Instead,
`reverseLines` in `main.ts` works on the raw `Buffer`:

1. Scan for `0x0A` bytes with `Buffer.indexOf`, recording each line as a
   `[start, end)` range (a view into the input, so nothing is copied).
   Bytes after the final LF, if any, form one last unterminated line.
2. Allocate the output once — the input size, plus one byte when the
   last line needs its LF added — then copy the ranges back in reverse
   order, writing an LF after each.

That is one pass to find the lines and one pass to copy them, with two
number arrays as the only extra bookkeeping. Measured locally, a
synthetic 1,000,000-line (27 MB) file reverses in about 0.8 s including
process start and file I/O, and reversing the result restores the
original byte for byte.

## Usage

Grader mode — started with no argument, it reads the only
`/input/<id>.in` file and writes `/output/<id>.out` with the same id:

```sh
node main.ts
```

Local mode — pass a path and the reversed bytes go to stdout:

```sh
node main.ts some-file.txt > reversed.txt
```

## Tests

```sh
node --test main.test.ts
```

The suite checks the result byte for byte (`Buffer` equality, not
string equality) for: empty input, lone and repeated LFs, trailing
empty lines, unterminated last lines, CR/LF mixtures, a BOM as the
first character and mid-line, NUL and other control characters,
preserved spaces/tabs, VT/FF/U+0085/U+2028/U+2029 inside lines,
combining marks and astral characters, double-reversal round-tripping,
and a 200,000-line input.

## License

MIT — see [LICENSE](LICENSE).
