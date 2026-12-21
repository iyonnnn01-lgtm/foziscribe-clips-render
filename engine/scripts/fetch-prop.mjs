// Downloads one prop into public/props/<name>.glb and records its credit.
//   node scripts/fetch-prop.mjs poly:<id> <name> [--tier web|mobile|lod2]
//   node scripts/fetch-prop.mjs <dataset>:<id> <name> --path <path in the dataset>     (if the path is not found)
//   node scripts/fetch-prop.mjs --url <https://...glb> <name> [--credit "Author, licence, link"]
// Use it with <Prop src="props/<name>.glb" height={...} />. Credits go to public/props/CREDITS.json:
// CC-BY needs the author named wherever the video is published (node scripts/credits.mjs prints the text).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { DATASETS, field, hf } from "./assets-common.mjs";

const args = process.argv.slice(2);
const flag = (k) => { const i = args.indexOf(`--${k}`); return i < 0 ? undefined : args[i + 1]; };
const pos = args.filter((a, i) => !a.startsWith("--") && !args[i - 1]?.startsWith("--"));
const direct = flag("url");
const [spec, name] = direct ? [undefined, pos[0]] : pos;
if (!name || (!direct && !spec)) { console.error("Usage: node scripts/fetch-prop.mjs <dataset>:<id> <name>   (dataset: poly | simready | 0ad)"); process.exit(1); }

const dir = join(process.cwd(), "public", "props");
mkdirSync(dir, { recursive: true });
let url = direct, credit = { name, source: direct, credit: flag("credit") ?? "" };
if (!direct) {
  const [key, ...rest] = spec.split(":"), id = rest.join(":");
  const ds = DATASETS[key];
  if (!ds) { console.error(`Unknown dataset "${key}". Use poly, simready or 0ad.`); process.exit(1); }
  const cache = join(process.cwd(), ".cache", "assets", `${key}.jsonl`);
  let rec;
  if (existsSync(cache)) rec = readFileSync(cache, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)).find((r) => String(field.id(r)) === id);
  if (!rec && !flag("path")) { console.error(`"${id}" is not in the list. Run: node scripts/find-asset.mjs <words> --set ${key}`); process.exit(1); }
  const path = flag("path") ?? field.path(rec ?? {}, flag("tier") ?? "web");
  if (!path) { console.error(`No file path in the record. Fields: ${Object.keys(rec).join(", ")}. Pass --path <path>.`); process.exit(1); }
  url = hf(ds.repo, path);
  credit = { name, dataset: key, id, title: rec ? field.title(rec) : id, author: rec ? field.author(rec) : "", license: rec ? field.license(rec) || ds.license : ds.license, link: rec ? field.sourceUrl(rec) : "", source: url };
}
const res = await fetch(url).catch((e) => { console.error(`Cannot reach ${new URL(url).host}: ${e.cause?.code ?? e.message}. Check the network, or set HF_ENDPOINT to a mirror.`); process.exit(1); });
if (!res.ok) { console.error(`Download failed: HTTP ${res.status} ${url}`); process.exit(1); }
const out = join(dir, `${name}.glb`);
writeFileSync(out, Buffer.from(await res.arrayBuffer()));

const log = join(dir, "CREDITS.json");
const list = existsSync(log) ? JSON.parse(readFileSync(log, "utf8")) : [];
writeFileSync(log, JSON.stringify([...list.filter((c) => c.name !== name), credit], null, 1));
console.log(`public/props/${name}.glb saved. ${credit.author ? `Author: ${credit.author}. ` : ""}${credit.license ? `Licence: ${credit.license}.` : ""}`);
console.log(`use: <Prop src="props/${name}.glb" height={1} position={[0, 0, 0]} />`);
