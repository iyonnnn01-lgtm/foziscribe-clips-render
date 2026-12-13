// Downloads the files listed in assets.json (voices, sounds, character models) into public/.
// They live on GitHub so the plugin zip stays small. Files already there and intact are skipped.
//   node scripts/fetch-assets.mjs
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { explainNetworkError, tailOfError } from "./net-error.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const { base, files } = JSON.parse(readFileSync(join(ROOT, "assets.json"), "utf8"));
const sha = (data) => createHash("sha1").update(data).digest("hex");

let fetched = 0;
for (const [path, hash] of Object.entries(files)) {
  const dest = join(ROOT, "public", path);
  if (existsSync(dest) && sha(readFileSync(dest)) === hash) continue;
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(base + path, { signal: AbortSignal.timeout(60000) });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${base + path}`);
      const data = Buffer.from(await res.arrayBuffer());
      if (sha(data) !== hash) throw new Error(`checksum mismatch for ${path}`);
      mkdirSync(dirname(dest), { recursive: true });
      writeFileSync(dest, data);
      fetched++;
      break;
    } catch (e) {
      if (attempt === 3) {
        const text = `${e?.message ?? e} ${e?.cause?.code ?? ""} ${e?.cause?.message ?? ""}`;
        console.error(explainNetworkError(text)?.message ?? tailOfError(text));
        process.exit(1);
      }
      await new Promise((r) => setTimeout(r, attempt * 3000));
    }
  }
}
console.log(`assets ok: ${fetched} downloaded, ${Object.keys(files).length - fetched} already there`);
