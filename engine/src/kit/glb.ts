import * as THREE from "three";
import { useEffect, useLayoutEffect, useState } from "react";
import { useThree } from "@react-three/fiber";
import { cancelRender, continueRender, delayRender, staticFile } from "remotion";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

// Models from Rocketbox, Google Poly, SimReady and 0 A.D. are meshopt-compressed with WebP textures.
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const cache = new Map<string, GLTF>();

/** Texture filtering. "smooth": soft, for main objects. "pixel": hard texels, for retro (PSX) props. */
export const setFilter = (root: THREE.Object3D, mode: "smooth" | "pixel") => {
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | THREE.MeshStandardMaterial[] | undefined;
    for (const x of Array.isArray(m) ? m : m ? [m] : []) {
      if (!x.map) continue;
      x.map.magFilter = mode === "pixel" ? THREE.NearestFilter : THREE.LinearFilter;
      x.map.minFilter = mode === "pixel" ? THREE.NearestFilter : THREE.LinearMipmapLinearFilter;
      x.map.anisotropy = mode === "pixel" ? 1 : 8;
      x.map.needsUpdate = true;
    }
  });
};

/** Loads a model from public/. The frame waits until it is there. */
export const useGLB = (path: string): GLTF | null => {
  const [gltf, setGltf] = useState<GLTF | null>(() => cache.get(path) ?? null);
  const [handle] = useState(() => (cache.has(path) ? null : delayRender(`model ${path}`)));
  const advance = useThree((s) => s.advance);
  useEffect(() => {
    if (gltf) return;
    loader.load(staticFile(path), (g) => { cache.set(path, g); setGltf(g); }, undefined, (e) =>
      cancelRender(new Error(`Cannot load public/${path}: ${(e as Error)?.message ?? e}. If the file is missing: node scripts/fetch-avatar.mjs <id> (avatars) or node scripts/fetch-prop.mjs <dataset>:<id> <name> (props).`)));
  }, [gltf, path]);
  useLayoutEffect(() => {
    if (!gltf || handle === null) return;
    const id = setTimeout(() => { advance(performance.now()); continueRender(handle); }, 120);
    return () => clearTimeout(id);
  }, [gltf, handle, advance]);
  return gltf;
};
