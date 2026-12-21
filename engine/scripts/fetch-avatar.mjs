// Downloads a Rocketbox avatar (MIT, Microsoft) into public/avatars/<id>.glb.
//   node scripts/fetch-avatar.mjs --cast                          every avatar the cast list (src/kit/rig/cast.ts) uses
//   node scripts/fetch-avatar.mjs Male_Adult_01 [Female_Adult_01 ...]     any avatar; the ids are in src/kit/data/avatars.json
// They come from the project's GitHub repository (see assets.json), so no extra account is needed.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const { base, files } = JSON.parse(readFileSync(join(ROOT, "assets.json"), "utf8"));
let ids = process.argv.slice(2);
if (ids.includes("--cast")) ids = [...new Set([...readFileSync(join(ROOT, "src", "kit", "rig", "cast.ts"), "utf8").matchAll(/\bw\("([A-Za-z_0-9]+)"/g)].map((m) => m[1]))];
if (!ids.length) { console.error("Usage: node scripts/fetch-avatar.mjs <id> [<id> ...]   e.g. Medical_Female_01"); process.exit(1); }
for (const id of ids) {
  const rel = `avatars/${id}.glb`, dest = join(ROOT, "public", rel);
  if (existsSync(dest)) { console.log(`${id}: already there`); continue; }
  const res = await fetch(base + rel);
  if (!res.ok) { console.error(`${id}: HTTP ${res.status}. Check the id and the network.`); process.exit(1); }
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
  console.log(`${id}: saved`);
}
