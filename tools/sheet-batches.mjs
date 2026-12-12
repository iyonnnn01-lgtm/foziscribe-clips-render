// Splits the stills of a contact-sheet run into batches, one per runner.
// Reads env: TARGETS_JSON (from plan.mjs), FRAMES ("auto" or "0,30,95"), EVERY, PER_SHEET.
import { appendFileSync } from "node:fs";

const [target] = JSON.parse(process.env.TARGETS_JSON);
const total = target.frames;
const per = Math.max(1, Number(process.env.PER_SHEET || 8));
const raw = (process.env.FRAMES || "auto").trim();

let frames;
if (raw === "auto") {
  const every = Math.max(1, Number(process.env.EVERY || 30));
  frames = [];
  for (let f = 0; f < total; f += every) frames.push(f);
  if (frames[frames.length - 1] !== total - 1) frames.push(total - 1);
} else {
  frames = raw.split(",").map((s) => Number(s.trim()));
  if (frames.some((f) => !Number.isInteger(f) || f < 0 || f >= total)) {
    throw new Error(`frames must be whole numbers from 0 to ${total - 1}`);
  }
}

const matrix = [];
for (let i = 0; i < frames.length; i += per) {
  matrix.push({ name: `${target.slug}-${String(matrix.length).padStart(2, "0")}`, frames: frames.slice(i, i + per).join(",") });
}
const write = (k, v) => appendFileSync(process.env.GITHUB_OUTPUT, `${k}=${JSON.stringify(v)}\n`);
write("comp", target.comp);
write("matrix", matrix);
console.log(`${frames.length} stills on ${matrix.length} runners`);
