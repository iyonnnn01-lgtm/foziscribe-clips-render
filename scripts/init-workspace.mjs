#!/usr/bin/env node
// foziscribe-Clips installer. Run one step at a time, after the user has said yes.
//   node init-workspace.mjs folders   make the work folder and copy the engine into WORK/.engine
//   node init-workspace.mjs npm       install the engine's packages (exact versions from package-lock)
//   node init-workspace.mjs browser   download Remotion's headless Chrome
//   node init-workspace.mjs assets    download voices and sounds from GitHub
//   node init-workspace.mjs speech    download the Whisper model and self-test it
//   node init-workspace.mjs net       check that the three download sites are reachable
// Options: --work <dir> (default ~/FoziScribe-Clips)
// Prints one JSON line: {step, ok, detail}. Exit code 1 on failure.
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { explainNetworkError, sleepSync, tailOfError } from "../engine/scripts/net-error.mjs";
import { homedir } from "node:os";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const PLUGIN = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(PLUGIN, "engine");
const args = process.argv.slice(2);
const step = args[0];
const wi = args.indexOf("--work");
const WORK = wi >= 0 ? args[wi + 1] : join(homedir(), "FoziScribe-Clips");
const ENGINE = join(WORK, ".engine");
const WIN = process.platform === "win32";

const done = (ok, detail) => {
  console.log(JSON.stringify({ step, ok, detail }));
  process.exit(ok ? 0 : 1);
};

const sh = (cmd, cmdArgs, opts = {}) => {
  const r = spawnSync(cmd, cmdArgs, { cwd: ENGINE, stdio: ["ignore", "inherit", "pipe"], shell: WIN, ...opts });
  const err = r.stderr ? r.stderr.toString().trim() : "";
  return { ok: r.status === 0, err: err || (r.error ? String(r.error) : "") };
};

const needEngine = () => {
  if (!existsSync(join(ENGINE, "package.json"))) done(false, "Engine folder missing. Run the 'folders' step first.");
};

// Tries a step up to 3 times when the failure is a network one; other errors stop at once.
const withRetry = (label, run) => {
  for (let attempt = 1; ; attempt++) {
    const r = run();
    if (r.ok) return;
    const net = explainNetworkError(r.err);
    if (!net || attempt === 3) done(false, `${label} failed: ${net ? net.message : tailOfError(r.err)}`);
    sleepSync(attempt * 5000);
  }
};

if (step === "net") {
  const hosts = ["https://registry.npmjs.org/", "https://remotion.media/", process.env.HF_ENDPOINT ?? "https://huggingface.co/"];
  const bad = [];
  for (const url of hosts) {
    try {
      await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(15000) });
    } catch (e) {
      bad.push(`${url} (${e?.cause?.code ?? e.name})`);
    }
  }
  done(!bad.length, bad.length ? `Cannot reach: ${bad.join(", ")}` : "All download sites are reachable.");
}

if (step === "folders") {
  mkdirSync(join(WORK, "videos"), { recursive: true });
  // The manifest records what the plugin installed. A file that still matches it was not touched
  // by the user and is safe to update; anything else (kit changes, Root.tsx) is kept.
  const manifestFile = join(ENGINE, ".plugin-manifest.json");
  let manifest = {};
  try { manifest = JSON.parse(readFileSync(manifestFile, "utf8")); } catch { /* first run, or an older install */ }
  const hash = (f) => createHash("sha1").update(readFileSync(f)).digest("hex");
  const pluginOwned = (rel) => rel.startsWith("scripts/") || ["package.json", "package-lock.json", "assets.json"].includes(rel);
  // Installs made before the manifest existed: a file equal to any shipped version is untouched.
  const previous = JSON.parse(readFileSync(join(PLUGIN, "scripts", "previous-hashes.json"), "utf8"));
  const kept = [];
  const walk = (dir) => {
    for (const e of readdirSync(join(SRC, dir), { withFileTypes: true })) {
      const rel = dir ? `${dir}/${e.name}` : e.name;
      if (["node_modules", "whisper", "out"].includes(rel)) continue;
      if (e.isDirectory()) { walk(rel); continue; }
      const src = join(SRC, rel), dest = join(ENGINE, rel);
      const next = hash(src);
      if (existsSync(dest)) {
        const now = hash(dest);
        if (now !== next) {
          // the user's own shorts stay; an example short they never changed follows the plugin
          if (rel.startsWith("src/shorts/") && now !== manifest[rel] && !previous[rel]?.includes(now)) continue;
          if (now !== manifest[rel] && !previous[rel]?.includes(now)) {
            if (!pluginOwned(rel)) { kept.push(rel); continue; }
            copyFileSync(dest, `${dest}.bak`);
          }
        }
      }
      mkdirSync(dirname(dest), { recursive: true });
      copyFileSync(src, dest);
      manifest[rel] = next;
    }
  };
  walk("");
  // Dropped by later versions: remove it only if the user never changed it.
  for (const rel of ["src/kit/RealBody.tsx", "src/kit/Asset.tsx", "src/AssetTest.tsx", ...["Card.tsx", "acting.ts", "skeleton.ts", "person.ts", "face.ts", "faces.ts", "toon.ts", "wardrobe.ts", "base.ts", "roman.ts"].map((f) => `src/kit/cast2d/${f}`)]) {
    const f = join(ENGINE, rel);
    if (existsSync(f) && !existsSync(join(SRC, rel)) && previous[rel]?.includes(hash(f)) && !kept.includes("src/kit/Character.tsx")) rmSync(f);
  }
  // Rich lighting was removed. Delete its files unless one of the user's shorts still imports them.
  const shortsDir = join(ENGINE, "src", "shorts");
  const code = existsSync(shortsDir) ? readdirSync(shortsDir, { recursive: true }).filter((f) => /\.tsx?$/.test(String(f))).map((f) => readFileSync(join(shortsDir, String(f)), "utf8")).join("\n") : "";
  if (!/kit\/(Stage|Rich)["']/.test(code)) for (const rel of ["src/kit/Stage.tsx", "src/kit/Rich.tsx"]) {
    const f = join(ENGINE, rel);
    if (existsSync(f) && previous[rel]?.includes(hash(f))) rmSync(f);
  }
  mkdirSync(join(ENGINE, "src", "shorts"), { recursive: true });
  writeFileSync(manifestFile, JSON.stringify(manifest, null, 1) + "\n");
  const version = JSON.parse(readFileSync(join(PLUGIN, ".claude-plugin", "plugin.json"), "utf8")).version;
  writeFileSync(join(ENGINE, ".plugin-version"), version + "\n");
  const note = kept.length ? ` Kept ${kept.length} changed file(s): ${kept.slice(0, 5).join(", ")}${kept.length > 5 ? ", ..." : ""}.` : "";
  done(true, `Work folder ready at ${WORK} (engine ${version}).${note}`);
}

if (step === "npm") {
  needEngine();
  withRetry("npm install", () => sh("npm", ["ci", "--no-audit", "--no-fund", "--loglevel=error"]));
  done(true, "Engine packages installed.");
}

if (step === "browser") {
  needEngine();
  withRetry("Browser download", () => sh("npx", ["remotion", "browser", "ensure"]));
  done(true, "Render browser ready.");
}

if (step === "assets") {
  needEngine();
  const r = sh("node", ["scripts/fetch-assets.mjs"]);
  done(r.ok, r.ok ? "Voices and sounds ready." : `Asset download failed: ${tailOfError(r.err)}`);
}

if (step === "speech") {
  needEngine();
  // Same model and cache folder as engine/scripts/transcribe.mjs.
  const code = `
    import { pipeline, env } from "@huggingface/transformers";
    env.cacheDir = "whisper";
    if (process.env.HF_ENDPOINT) env.remoteHost = process.env.HF_ENDPOINT.replace(/\\/?$/, "/");
    const asr = await pipeline("automatic-speech-recognition", "onnx-community/whisper-small.en_timestamped", { dtype: "q8" });
    const out = await asr(new Float32Array(16000), { return_timestamps: "word" });
    if (!out || typeof out.text !== "string") throw new Error("model gave no text field");
    console.error("SELFTEST_OK");
  `;
  withRetry("Speech model", () => {
    const r = spawnSync(process.execPath, ["--input-type=module", "-e", code], { cwd: ENGINE, stdio: ["ignore", "inherit", "pipe"] });
    const err = r.stderr ? r.stderr.toString() : "";
    return { ok: r.status === 0 && err.includes("SELFTEST_OK"), err };
  });
  done(true, "Speech model ready. self_test ok.");
}

console.log("Usage: node init-workspace.mjs <folders|npm|browser|assets|speech|net> [--work <dir>]");
process.exit(2);
