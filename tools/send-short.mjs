#!/usr/bin/env node
// Sends a finished short from your local foziscribe-Clips work folder to this repo and starts the
// parallel render. It copies the engine source and the short's voice into engine/, commits on a
// branch named render/<slug> and pushes it; the "Render" workflow starts by itself on that push.
//
//   node tools/send-short.mjs <slug> [--engine ~/FoziScribe-Clips/.engine] [--remote origin] [--no-push]
//
// Uses the git login you already have (no token is read or stored here).
// NOTE: in a public repo everything you send, including the voice file, is public.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const slug = args.find((a, i) => !a.startsWith("--") && !["--engine", "--remote"].includes(args[i - 1]));
const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ENGINE = resolve((opt("engine", join(homedir(), "FoziScribe-Clips", ".engine"))).replace(/^~(?=$|\/|\\)/, homedir()));
const remote = opt("remote", "origin");
const fail = (m) => { console.error("send-short: " + m); process.exit(1); };
const git = (...a) => execFileSync("git", a, { cwd: REPO, stdio: ["ignore", "inherit", "inherit"] });

if (!slug || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) fail("usage: node tools/send-short.mjs <slug>   (lowercase words joined by dashes)");
for (const p of [join(ENGINE, "src", "shorts", slug, "Short.tsx"), join(ENGINE, "src", "Root.tsx")]) if (!existsSync(p)) fail(`not found: ${p}`);
if (!readFileSync(join(ENGINE, "src", "Root.tsx"), "utf8").includes(`"Short-${slug}"`)) fail(`src/Root.tsx does not register "Short-${slug}"`);
const voiceDir = join(ENGINE, "public", slug);
if (!existsSync(voiceDir) || !readdirSync(voiceDir).some((f) => f.startsWith("voice."))) fail(`no voice file in ${voiceDir}`);

// Source (kit changes from the asset step included), this short's public files, and the sound effects.
cpSync(join(ENGINE, "src"), join(REPO, "engine", "src"), { recursive: true, force: true });
cpSync(voiceDir, join(REPO, "engine", "public", slug), { recursive: true, force: true });
if (existsSync(join(ENGINE, "public", "sfx"))) cpSync(join(ENGINE, "public", "sfx"), join(REPO, "engine", "public", "sfx"), { recursive: true, force: true });
// The people used by this short: the avatars are big, so only they travel with the render branch.
{
  const cast = readFileSync(join(ENGINE, "src", "kit", "rig", "cast.ts"), "utf8");
  const byName = Object.fromEntries([...cast.matchAll(/\b(\w+): w\("([A-Za-z_0-9]+)"/g)].map((m) => [m[1], m[2]]));
  const text = readdirSync(join(ENGINE, "src", "shorts", slug), { recursive: true }).filter((f) => /\.tsx?$/.test(String(f))).map((f) => readFileSync(join(ENGINE, "src", "shorts", slug, String(f)), "utf8")).join("\n");
  const ids = new Set([...text.matchAll(/\b([A-Z][a-z]+_(?:[A-Z][a-z]+_)?\d\d)\b/g)].map((m) => m[1]));
  for (const [name, id] of Object.entries(byName)) if (new RegExp(`["'\`]${name}["'\`]`).test(text)) ids.add(id);
  const missing = [];
  for (const id of ids) {
    const from = join(ENGINE, "public", "avatars", `${id}.glb`);
    if (!existsSync(from)) { missing.push(id); continue; }
    mkdirSync(join(REPO, "engine", "public", "avatars"), { recursive: true });
    cpSync(from, join(REPO, "engine", "public", "avatars", `${id}.glb`));
  }
  console.log(`avatars sent: ${[...ids].filter((i) => !missing.includes(i)).join(", ") || "none"}`);
  if (missing.length) { console.error(`Missing avatars: ${missing.join(", ")}. Run: node scripts/fetch-avatar.mjs ${missing.join(" ")}`); process.exit(1); }
}
// Props downloaded with fetch-prop.mjs (the avatars are already in this repo).
if (existsSync(join(ENGINE, "public", "props"))) cpSync(join(ENGINE, "public", "props"), join(REPO, "engine", "public", "props"), { recursive: true, force: true });
cpSync(join(ENGINE, "package.json"), join(REPO, "engine", "package.json"), { force: true });
cpSync(join(ENGINE, "package-lock.json"), join(REPO, "engine", "package-lock.json"), { force: true });

git("switch", "-C", `render/${slug}`);
git("add", "-A", "engine");
git("commit", "--allow-empty", "-m", `Render ${slug}`);
if (args.includes("--no-push")) { console.log(`Committed on render/${slug}. Push it to start the render.`); process.exit(0); }
git("push", "--force", "-u", remote, `render/${slug}`);
console.log(`\nPushed render/${slug}. Watch it:   gh run watch\nDownload it:    gh run download --name ${slug}.mp4`);
