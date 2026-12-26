// The three Hugging Face datasets by CodePawl. Set HF_ENDPOINT to use a mirror.
export const HF = (process.env.HF_ENDPOINT ?? "https://huggingface.co").replace(/\/$/, "");
export const hf = (repo, path) => `${HF}/datasets/codepawl/${repo}/resolve/main/${path}`;

export const DATASETS = {
  poly: { repo: "google-poly-glb", license: "CC-BY-3.0 (credit the author)", note: "Sizes are NOT real: every model is scaled to 1 unit on its longest side. Give <Prop height>." },
  simready: { repo: "simready-glb", license: "CC-BY-4.0 (credit NVIDIA)", note: "Real-world size in metres." },
  "0ad": { repo: "0ad-art-glb", license: "CC-BY-SA-3.0 (credit, and share-alike: read the licence before publishing)", note: "Ancient-world buildings, units, animals and plants from the game 0 A.D." },
};

// The metadata files differ a little between datasets: read each field from whichever name exists.
const pick = (r, names, d = undefined) => { for (const n of names) if (r[n] !== undefined && r[n] !== null && r[n] !== "") return r[n]; return d; };
export const field = {
  id: (r) => pick(r, ["id", "asset_id", "name", "asset"], ""),
  title: (r) => pick(r, ["title", "name", "asset", "id"], ""),
  category: (r) => pick(r, ["category", "kind", "type", "civ"], ""),
  tris: (r) => pick(r, ["triangles", "tris", "triangle_count"]),
  quality: (r) => pick(r, ["quality_score", "likes"]),
  author: (r) => pick(r, ["authors", "author", "creator", "copyright"], ""),
  license: (r) => pick(r, ["license"], ""),
  sourceUrl: (r) => pick(r, ["poly_url", "source_url", "url"], ""),
  // the web tier GLB, by tier
  path: (r, tier) => {
    const f = r.files ?? {};
    if (tier === "mobile" && f.mobile) return f.mobile;
    if (tier === "lod2" && f.lod2) return f.lod2;
    // SimReady has no file list in its records: the light version sits in mobile/<asset>/<asset>.glb
    const simready = typeof r.glb === "string" && r.glb.startsWith("glb/") ? r.glb.slice(4, -4) : undefined;
    if (tier === "mobile" && simready) return `mobile/${simready}/${simready}.glb`;
    return f.web ?? r.glb ?? r.web ?? r.file ?? (r.file_name && String(r.file_name).endsWith(".glb") && !String(r.file_name).startsWith("engine/") ? r.file_name : undefined);
  },
};
