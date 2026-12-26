// Gets a 3D model (from TRELLIS, Hunyuan3D, Tripo, Poly Haven, Sketchfab, ...) ready for the cartoon
// world: fewer triangles, real size, feet on the floor, centred, and only the colour texture kept.
//
//   node scripts/prep-asset.mjs <input.glb> <name> [--height 0.9] [--tris 3000] [--flat]
//
//   --height   real height in metres (a chair 0.9, a barrel 0.9, a door 2.1). Default: keep the size.
//   --tris     triangles to keep. Cartoon props look right at 1500-6000. Default 4000.
//   --flat     also drop the colour texture (the <Asset> then uses one flat colour per material)
// Writes public/assets/<name>.glb; use it with <Asset src="assets/<name>.glb" height={0.9} />.
import { mkdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, flatten, getBounds, prune, simplify, weld } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const [input, name, ...rest] = process.argv.slice(2);
const opt = (k, d) => { const i = rest.indexOf(`--${k}`); return i < 0 ? d : Number(rest[i + 1]); };
if (!input || !name) {
  console.error("Usage: node scripts/prep-asset.mjs <input.glb> <name> [--height 0.9] [--tris 3000] [--flat]");
  process.exit(1);
}
const wantTris = opt("tris", 4000), height = opt("height", 0), flat = rest.includes("--flat");

// the libraries' files are meshopt-compressed: the reader needs the decoder, the writer the encoder
await MeshoptDecoder.ready;
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const doc = await io.read(resolve(input));
const triCount = () => doc.getRoot().listMeshes().reduce((n, m) => n + m.listPrimitives().reduce((k, p) => k + (p.getIndices()?.getCount() ?? p.getAttribute("POSITION").getCount()) / 3, 0), 0);
const before = triCount();

await MeshoptSimplifier.ready;
await doc.transform(
  flatten(),
  weld(),
  simplify({ simplifier: MeshoptSimplifier, ratio: Math.min(1, wantTris / Math.max(before, 1)), error: before > 100000 ? 0.08 : 0.02, lockBorder: false }),
  dedup(),
);

// Only the colour texture is useful for a cartoon look: lighting comes from the scene.
for (const m of doc.getRoot().listMaterials()) {
  if (rest.includes("--keep-textures")) continue;
  m.setNormalTexture(null).setOcclusionTexture(null).setMetallicRoughnessTexture(null).setEmissiveTexture(null);
  m.setMetallicFactor(0).setRoughnessFactor(0.6);
  if (flat) m.setBaseColorTexture(null);
}

// Real size, centred, standing on y = 0.
const scene = doc.getRoot().listScenes()[0];
const b = getBounds(scene);
const h = b.max[1] - b.min[1];
const s = height > 0 ? height / h : 1;
const wrap = doc.createNode("asset").setScale([s, s, s]).setTranslation([-((b.min[0] + b.max[0]) / 2) * s, -b.min[1] * s, -((b.min[2] + b.max[2]) / 2) * s]);
for (const c of scene.listChildren()) { scene.removeChild(c); wrap.addChild(c); }
scene.addChild(wrap);
await doc.transform(prune());

const out = join(ROOT, "public", rest.includes("--props") ? "props" : "assets", `${name}.glb`);
mkdirSync(dirname(out), { recursive: true });
await io.write(out, doc);
const size = (f) => `${(statSync(f).size / 1048576).toFixed(2)} MB`;
console.log(`${name}: ${Math.round(before)} -> ${Math.round(triCount())} triangles, ${size(resolve(input))} -> ${size(out)}, ${(h * s).toFixed(2)} m tall`);
console.log(`use: <Prop src="${rest.includes("--props") ? "props" : "assets"}/${name}.glb"${height ? ` height={${height}}` : ""} position={[0, 0, 0]} />`);
