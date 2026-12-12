// Joins the rendered chunks of one video, checks the result, and (optionally) loudness-masters it
// to -14 LUFS with the engine's own script.
//
// Every chunk is an .mkv with H.264 video and lossless PCM audio of its own frame range. The video is
// copied as it is; the audio is joined sample-exact and encoded to AAC once, so chunk edges do not click.
//
//   node tools/merge.mjs --slug water-tower --frames 1500 --fps 30 --chunks out/chunks --master true
//
// Run from the engine/ folder, because it uses the ffmpeg that ships with Remotion (npx remotion ffmpeg).
import { execFileSync } from "node:child_process";
import { appendFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

const arg = (name, dflt) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : dflt;
};
const slug = arg("slug");
const frames = Number(arg("frames"));
const fps = Number(arg("fps", 30));
const chunkDir = arg("chunks", "out/chunks");
const master = arg("master", "true") === "true";
if (!slug || !frames) {
  console.error("usage: node merge.mjs --slug <slug> --frames <n> [--fps 30] [--chunks dir] [--master true|false]");
  process.exit(1);
}

const ff = (tool, ...a) =>
  execFileSync("npx", ["remotion", tool, ...a], { stdio: ["ignore", "pipe", "pipe"], shell: process.platform === "win32" }).toString();

// 1. The chunk files, in order. A missing chunk must stop the job, never give a short video.
const files = readdirSync(chunkDir).filter((f) => /^chunk-\d+\.mkv$/.test(f)).sort();
if (!files.length) throw new Error(`No chunk files in ${chunkDir}`);
const expected = Number(arg("expect-chunks", files.length));
if (files.length !== expected) throw new Error(`Expected ${expected} chunks but found ${files.length}: a chunk job is missing.`);

const list = path.join(chunkDir, "list.txt");
writeFileSync(list, files.map((f) => `file '${path.resolve(chunkDir, f).replace(/'/g, "'\\''")}'`).join("\n") + "\n");

// 2. Video is copied as it is (no re-encode); audio, if the video has any, is encoded to AAC once.
const out = `out/${slug}.mp4`;
const first = JSON.parse(ff("ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=codec_name", "-of", "json", path.join(chunkDir, files[0])));
const hasAudio = first.streams.length > 0;
ff("ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", list,
  "-map", "0:v:0", ...(hasAudio ? ["-map", "0:a:0", "-c:a", "aac", "-b:a", "192k"] : ["-an"]),
  "-c:v", "copy", "-movflags", "+faststart", out);

// 3. Check: the video must have every frame.
const probe = JSON.parse(ff("ffprobe", "-v", "error", "-count_frames", "-select_streams", "v:0",
  "-show_entries", "stream=nb_read_frames,width,height,r_frame_rate,codec_name", "-of", "json", out)).streams[0];
const got = Number(probe.nb_read_frames);
if (got !== frames) throw new Error(`Frame count is ${got}, expected ${frames}. The chunks do not add up.`);

// Audio must be as long as the video (a short audio would mean a chunk lost its sound).
if (hasAudio) {
  const a = JSON.parse(ff("ffprobe", "-v", "error", "-select_streams", "a:0", "-show_entries", "stream=duration", "-of", "json", out)).streams[0];
  const gap = Math.abs(Number(a.duration) - frames / fps);
  if (gap > 0.15) throw new Error(`Audio is ${Number(a.duration).toFixed(2)} s but the video is ${(frames / fps).toFixed(2)} s.`);
}

// 4. Master the loudness (the engine's own script, same as the local flow).
let loud = "skipped";
if (master && hasAudio) {
  const log = execFileSync("node", ["scripts/master.mjs", out], { stdio: ["ignore", "pipe", "inherit"] }).toString().trim();
  console.log(log);
  loud = log.replace(/^mastered \S+: /, "");
}

const mb = (statSync(out).size / 1e6).toFixed(1);
const row = `| \`${slug}\` | ${probe.width}x${probe.height} ${probe.codec_name} | ${got} frames (${(got / fps).toFixed(1)} s) | ${files.length} | ${mb} MB | ${loud} |`;
console.log(row);
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `| Video | Format | Length | Chunks joined | Size | Loudness |\n|---|---|---|---:|---:|---|\n${row}\n`);
}
