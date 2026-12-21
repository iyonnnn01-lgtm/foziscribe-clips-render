import * as THREE from "three";
import { useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { setFilter, useGLB } from "./glb";
import { WORLD } from "./rig/cast";
import { toonGradient } from "./toon";

type V3 = [number, number, number];

// A 3D object from the asset libraries (Google Poly, SimReady, 0 A.D., Retro3D ...), standing on the floor.
//
//   node scripts/find-asset.mjs "wooden crate"            look for it
//   node scripts/fetch-prop.mjs simready:<id> crate       download it to public/props/crate.glb
//   <Prop src="props/crate.glb" height={0.8} position={[1.2, 0, 0.5]} rotation={[0, 0.6, 0]} />
//
// height = real height in metres (a table 0.75, a door 2.1). It is multiplied by WORLD like the characters.
// filter: "smooth" for normal objects, "pixel" for retro (PSX) props with hard texels.
// look:   "keep" keeps the model's own textures and materials, "toon" turns it into flat cartoon colour.
// clip:   play an animation of the model, by name ("idle", "walk") or true for the first one.
export const Prop: React.FC<{
  src: string;
  height?: number;
  position?: V3; rotation?: V3; scale?: number;
  filter?: "smooth" | "pixel";
  look?: "keep" | "toon";
  clip?: string | true;
  world?: number;
}> = ({ src, height, position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, filter = "smooth", look = "keep", clip, world = WORLD }) => {
  const gltf = useGLB(src);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const made = useMemo(() => {
    if (!gltf) return null;
    const root = clone(gltf.scene);
    setFilter(root, filter);
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const k = (height ? height / Math.max(size.y, 1e-6) : 1) * scale * world;
    const holder = new THREE.Group();
    holder.add(root);
    root.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
    holder.scale.setScalar(k);
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = true;
      m.receiveShadow = true;
      m.frustumCulled = false;
      if (look === "toon") {
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        const toon = mats.map((x) => {
          const s = x as THREE.MeshStandardMaterial;
          return new THREE.MeshToonMaterial({ color: s.color, map: s.map, gradientMap: toonGradient(), side: s.side, transparent: s.transparent, opacity: s.opacity, alphaTest: s.alphaTest });
        });
        m.material = Array.isArray(m.material) ? toon : toon[0];
      }
    });
    let mixer: THREE.AnimationMixer | null = null;
    let action: THREE.AnimationAction | null = null;
    if (clip && gltf.animations.length) {
      const c = clip === true ? gltf.animations[0] : gltf.animations.find((a) => a.name.toLowerCase().includes(clip.toLowerCase())) ?? gltf.animations[0];
      mixer = new THREE.AnimationMixer(root);
      action = mixer.clipAction(c);
      action.play();
    }
    return { holder, mixer, action, duration: action?.getClip().duration ?? 0 };
  }, [gltf, height, scale, filter, look, clip, world]);

  if (!made) return null;
  if (made.mixer && made.duration > 0) made.mixer.setTime((frame / fps) % made.duration);
  return <primitive object={made.holder} position={position} rotation={rotation} />;
};
