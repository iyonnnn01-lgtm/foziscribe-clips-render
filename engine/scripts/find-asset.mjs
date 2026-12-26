// Looks for a prop in the asset libraries. The lists are downloaded once and kept in .cache/.
//   node scripts/find-asset.mjs "wooden crate" [--set poly|simready|0ad|all] [--max 12] [--max-tris 50000]
// Then:  node scripts/fetch-prop.mjs <dataset>:<id> <name>
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DATASETS, field, hf } from "./assets-common.mjs";

const args = process.argv.slice(2);
const flag = (k, d) => { const i = args.indexOf(`--${k}`); return i < 0 ? d : args[i + 1]; };
const words = args.filter((a, i) => !a.startsWith("--") && !args[i - 1]?.startsWith("--")).join(" ").toLowerCase().split(/\s+/).filter(Boolean);
if (!words.length) { console.error('Usage: node scripts/find-asset.mjs "wooden crate" [--set poly|simready|0ad|all] [--max 12]'); process.exit(1); }
const set = flag("set", "all"), max = Number(flag("max", 12)), maxTris = Number(flag("max-tris", 1e9));

const cache = join(process.cwd(), ".cache", "assets");
mkdirSync(cache, { recursive: true });
const load = async (key) => {
  const file = join(cache, `${key}.jsonl`);
  if (!existsSync(file)) {
    const res = await fetch(hf(DATASETS[key].repo, "metadata.jsonl")).catch((e) => { throw new Error(`cannot reach the site (${e.cause?.code ?? e.message}). Check the network, or set HF_ENDPOINT to a mirror`); });
    if (!res.ok) throw new Error(`${key}: HTTP ${res.status} (${hf(DATASETS[key].repo, "metadata.jsonl")})`);
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  return readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
};

const rows = [];
for (const key of Object.keys(DATASETS)) {
  if (set !== "all" && set !== key) continue;
  try {
    for (const r of await load(key)) {
      const title = String(field.title(r)).toLowerCase(), cat = String(field.category(r)).toLowerCase(), hay = `${title} ${cat} ${field.id(r)}`.toLowerCase();
      if (!words.every((w) => hay.includes(w))) continue;
      const tris = field.tris(r);
      if (tris && tris > maxTris) continue;
      rows.push({ key, id: field.id(r), title: field.title(r), cat: field.category(r), tris, score: (title.includes(words[0]) ? 10 : 0) + (new RegExp(`(^|[^a-z])${words[0]}([^a-z]|$)`).test(title) ? 20 : 0) - title.length * 0.1 + (field.quality(r) ?? 0) });
    }
  } catch (e) { console.error(`skip ${key}: ${e.message}`); }
}
rows.sort((a, b) => b.score - a.score);
for (const r of rows.slice(0, max)) console.log(`${r.key}:${r.id}\t${r.title}\t[${r.cat}]\t${r.tris ? r.tris + " tris" + (r.tris > 60000 ? " (heavy, will be simplified)" : "") : ""}\t${DATASETS[r.key].license}`);
console.log(`${rows.length} found${rows.length > max ? `, showing ${max}` : ""}.`);
