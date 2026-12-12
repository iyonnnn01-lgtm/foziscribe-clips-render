// Plans a parallel render: reads every target's length from the project, then cuts it into
// frame ranges ("chunks"), one per runner. Writes two outputs for the workflow:
//   targets  one entry per video   [{ slug, comp, frames, fps, chunks }]
//   matrix   one entry per chunk   [{ slug, comp, idx, name, range }]
//
//   node tools/plan.mjs --targets "water-tower, Short-canal-lock" --chunks 20 --min-frames 60
//
// A target is a short's slug ("water-tower") or a full composition id ("Short-water-tower").
// Run from the repo root; the engine lives in ./engine.
import { appendFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fitToMatrix, planChunks, rangesFor } from "./chunk-math.mjs";

const require = createRequire(path.resolve("engine/package.json"));
const { bundle } = require("@remotion/bundler");
const { openBrowser, selectComposition } = require("@remotion/renderer");

const arg = (name, dflt) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : dflt;
};
const targets = arg("targets", "").split(/[\s,]+/).filter(Boolean);
const maxChunks = Math.max(1, Math.min(60, Number(arg("chunks", 20))));
const minFrames = Math.max(1, Number(arg("min-frames", 60)));
const gl = arg("gl", "swangle");

if (!targets.length) {
  console.error("No target given. Use e.g. --targets water-tower");
  process.exit(1);
}

const out = (key, value) => {
  const line = `${key}=${JSON.stringify(value)}\n`;
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, line);
  else process.stdout.write(line);
};

const entry = path.resolve("engine/src/index.ts");
const serveUrl = await bundle({ entryPoint: entry });
const chromiumOptions = { gl };
const browser = await openBrowser("chrome", { chromiumOptions });

const planned = [];
try {
  for (const t of targets) {
    const slug = t.replace(/^Short-/, "");
    if (!/^[A-Za-z0-9-]+$/.test(slug)) throw new Error(`"${t}" is not a valid short name (letters, digits and dashes only).`);
    const candidates = t.startsWith("Short-") ? [t] : [`Short-${slug}`, t];
    let comp = null;
    for (const id of candidates) {
      try {
        comp = await selectComposition({ serveUrl, id, puppeteerInstance: browser, chromiumOptions });
        break;
      } catch (e) {
        if (id === candidates[candidates.length - 1]) {
          throw new Error(`No composition "${id}" in engine/src/Root.tsx. ${String(e.message).split("\n")[0]}`);
        }
      }
    }
    const frames = comp.durationInFrames;
    const { size, chunks: n } = planChunks(frames, maxChunks, minFrames);
    planned.push({ slug, comp: comp.id, frames, fps: comp.fps, size, chunks: n });
  }
} finally {
  await browser.close({ silent: true });
}

fitToMatrix(planned); // stay under GitHub's 256-jobs-per-matrix limit

const matrix = [];
for (const p of planned) {
  for (const r of rangesFor(p)) matrix.push({ slug: p.slug, comp: p.comp, idx: r.idx, name: String(r.idx).padStart(3, "0"), range: `${r.start}-${r.end}` });
}

out("targets", planned.map(({ slug, comp, frames, fps, chunks }) => ({ slug, comp, frames, fps, chunks })));
out("matrix", matrix);
out("count", matrix.length);

const lines = [
  "### Render plan",
  "",
  "| Video | Frames | Length | Chunks | Frames per chunk |",
  "|---|---:|---:|---:|---:|",
  ...planned.map((p) => `| \`${p.comp}\` | ${p.frames} | ${(p.frames / p.fps).toFixed(1)} s | ${p.chunks} | ${p.size} |`),
  "",
  `${matrix.length} chunk jobs will run in parallel (GitHub runs up to 20 at once on a free account).`,
];
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join("\n") + "\n");
console.log(lines.join("\n"));
