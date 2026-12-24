// A contact sheet of a short, to LOOK at before the real render: the same frames you would watch, small.
//   node scripts/preview.mjs <composition id> [--every 30] [--scale 0.35] [--cols 4]
//   e.g. node scripts/preview.mjs Short-water-tower --every 45
// Writes out/preview-<id>.png and prints which frame is where (left to right, top to bottom).
// Look at it for: someone off-screen, feet floating, a prop inside a person, two people overlapping, empty shots.
import { copyFileSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const flag = (k, d) => { const i = args.indexOf(`--${k}`); return i < 0 ? d : args[i + 1]; };
const id = args.find((a, i) => !a.startsWith("--") && !args[i - 1]?.startsWith("--"));
if (!id) { console.error("Usage: node scripts/preview.mjs <composition id> [--every 30] [--scale 0.35] [--cols 4]"); process.exit(1); }
const every = Number(flag("every", 30)), scale = Number(flag("scale", 0.35)), cols = Number(flag("cols", 4));

const serveUrl = await bundle({ entryPoint: join(ROOT, "src", "index.ts"), onProgress: () => {} });
const browserExecutable = process.env.REMOTION_BROWSER || undefined;
const chromiumOptions = process.env.GL ? { gl: process.env.GL } : {};
const browser = await openBrowser("chrome", { browserExecutable, chromiumOptions });
const comp = await selectComposition({ serveUrl, id, puppeteerInstance: browser, chromiumOptions, browserExecutable });
const frames = [];
for (let f = 0; f < comp.durationInFrames; f += every) frames.push(f);
if (frames[frames.length - 1] !== comp.durationInFrames - 1) frames.push(comp.durationInFrames - 1);

const dir = join(ROOT, "out", `preview-${id}`);
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
let n = 0;
for (const f of frames) {
  n++;
  await renderStill({ composition: comp, serveUrl, frame: f, scale, output: join(dir, `s${String(n).padStart(3, "0")}.png`), puppeteerInstance: browser, chromiumOptions, browserExecutable, timeoutInMilliseconds: 240000 });
  process.stdout.write(`\r${n}/${frames.length} frames`);
}
await browser.close({ silent: true });
console.log("");
// lay them out with a small composition of the project (ffmpeg here has no tile filter)
const rel = `_preview/${id}`, pub = join(ROOT, "public", rel);
rmSync(pub, { recursive: true, force: true });
mkdirSync(pub, { recursive: true });
for (let i = 1; i <= frames.length; i++) copyFileSync(join(dir, `s${String(i).padStart(3, "0")}.png`), join(pub, `s${String(i).padStart(3, "0")}.png`));
const tileW = Math.round(comp.width * scale), tileH = Math.round(comp.height * scale);
const inputProps = { files: frames.map((_, i) => `${rel}/s${String(i + 1).padStart(3, "0")}.png`), labels: frames.map((f) => `frame ${f}  ${(f / comp.fps).toFixed(1)} s`), cols, w: tileW, h: tileH };
const url2 = await bundle({ entryPoint: join(ROOT, "src", "index.ts"), onProgress: () => {} });
const sheet = await selectComposition({ serveUrl: url2, id: "PreviewSheet", inputProps, browserExecutable, chromiumOptions });
const out = join(ROOT, "out", `preview-${id}.png`);
await renderStill({ composition: sheet, serveUrl: url2, inputProps, output: out, browserExecutable, chromiumOptions, timeoutInMilliseconds: 240000 });
rmSync(join(ROOT, "public", "_preview"), { recursive: true, force: true });
writeFileSync(join(ROOT, "out", `preview-${id}.txt`), frames.join(" "));
console.log(`${out}\nframes: ${frames.join(", ")}  (${comp.width}x${comp.height}, ${(comp.durationInFrames / comp.fps).toFixed(1)} s)`);
