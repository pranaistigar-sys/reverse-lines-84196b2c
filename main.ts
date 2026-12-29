// Reverse the lines of the single input file, byte for byte.
// Only the LF byte (0x0A) ends a line; every other byte of a line
// (CR, BOM, NUL, unicode, blanks) is copied exactly as it was.
// Working on raw bytes avoids every text-decoding trap (BOM stripping,
// surrogate splitting, CR dropping) and stays linear: one scan for the
// line starts, one preallocated output buffer, no per-line allocation.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";

// The grader mounts /input and /output; grade-local's process driver
// hands the same directories over through these variables instead.
const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const name = readdirSync(inputDir).find((entry) => entry.endsWith(".in"));
if (!name) {
  throw new Error("no .in file in /input");
}
const id = name.slice(0, -3);
const data: Buffer = readFileSync(`${inputDir}/${name}`);

mkdirSync(outputDir, { recursive: true });
const outPath = `${outputDir}/${id}.out`;

if (data.length === 0) {
  // An empty input produces an empty output, which must still be written.
  writeFileSync(outPath, Buffer.alloc(0));
} else {
  const endsWithNewline = data[data.length - 1] === 0x0a;

  // Start offset of every line. A trailing LF ends the last line and
  // does not start a further empty one, so a start at data.length
  // is never recorded.
  const starts: number[] = [0];
  let pos = data.indexOf(0x0a);
  while (pos !== -1) {
    if (pos + 1 < data.length) starts.push(pos + 1);
    pos = data.indexOf(0x0a, pos + 1);
  }

  // The answer is the same length as the input, plus one LF when the
  // last line had no newline of its own.
  const out = Buffer.allocUnsafe(data.length + (endsWithNewline ? 0 : 1));
  let writePos = 0;
  for (let i = starts.length - 1; i >= 0; i--) {
    const start = starts[i];
    let end: number;
    if (i + 1 < starts.length) {
      end = starts[i + 1] - 1; // exclude the LF that ended this line
    } else {
      end = endsWithNewline ? data.length - 1 : data.length;
    }
    data.copy(out, writePos, start, end);
    writePos += end - start;
    out[writePos++] = 0x0a;
  }
  writeFileSync(outPath, out);
}
