// The body of every toon-style character: the CC0 "Universal Base Characters" by Quaternius
// (public/characters/), dressed by a shader and posed from the same Pose angles as before.
import * as THREE from "three";
import { createPortal, useThree } from "@react-three/fiber";
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { cancelRender, continueRender, delayRender, staticFile } from "remotion";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { toonGradient, useToon } from "./toon";
import type { Pose } from "./poses";

// Bind-pose measurements of the two models, in model units (metres).
export const MODEL = {
  male: { hip: 0.95, spine: 1.07, shoulder: 1.455, shoulderX: 0.212, upper: 0.251, fore: 0.25, thigh: 0.43, shin: 0.46, head: [0, 1.7, -0.012], mouth: [1.62, 0.108], collar: 1.515, waist: 1.02 },
  female: { hip: 0.93, spine: 1.055, shoulder: 1.418, shoulderX: 0.152, upper: 0.24, fore: 0.249, thigh: 0.41, shin: 0.46, head: [0, 1.66, -0.01], mouth: [1.582, 0.102], collar: 1.47, waist: 1.0 },
} as const;
export const HEAD_R = 0.105;
export const ARM_OUT = 0.06; // extra lift so the arms clear the torso

const cache = new Map<string, GLTF>();
const useModel = (name: string) => {
  const [gltf, setGltf] = useState<GLTF | null>(() => cache.get(name) ?? null);
  const [handle] = useState(() => (cache.has(name) ? null : delayRender(`character model ${name}`)));
  const advance = useThree((s) => s.advance);
  useEffect(() => {
    if (gltf) return;
    new GLTFLoader().load(staticFile(`characters/${name}.glb`), (g) => {
      cache.set(name, g);
      setGltf(g);
    }, undefined, () => {
      cancelRender(new Error(`Missing public/characters/${name}.glb. Run: node scripts/fetch-assets.mjs`));
    });
  }, [gltf, name]);
  // The canvas only draws when asked, so draw once more after the model has arrived.
  useLayoutEffect(() => {
    if (!gltf || handle === null) return;
    const id = setTimeout(() => {
      advance(performance.now());
      continueRender(handle);
    }, 100);
    return () => clearTimeout(id);
  }, [gltf, handle, advance]);
  return gltf;
};

export type Outfit = {
  shirt: string; pants: string; shoe: string; skin: THREE.Color;
  sleeve: number; // shirt covers |x| below this (0.36 short, 0.68 long)
  cuff: number; // pants cover y above this (0.1 long, 0.55 shorts)
};

// Which parts of the bind-pose body are cloth. The T pose makes this a matter of x and y.
const CLOTH_GLSL = `
uniform vec3 uShirt, uPants, uShoe, uSkin;
uniform float uSleeve, uCuff, uWaist, uCollar;
vec4 clothAt(vec3 p) {
  float x = abs(p.x);
  if (x > 0.19 && p.y > 1.25) return x < uSleeve ? vec4(uShirt, 1.0) : vec4(0.0);
  if (p.y < 0.105) return vec4(uShoe, 1.0);
  if (p.y < uWaist) return p.y < uCuff ? vec4(0.0) : vec4(uPants, 1.0);
  return p.y < uCollar ? vec4(uShirt, 1.0) : vec4(0.0);
}`;

const uniformsFor = (o: Outfit, m: (typeof MODEL)[keyof typeof MODEL]) => ({
  uShirt: { value: new THREE.Color(o.shirt) }, uPants: { value: new THREE.Color(o.pants) },
  uShoe: { value: new THREE.Color(o.shoe) }, uSkin: { value: o.skin },
  uSleeve: { value: o.sleeve }, uCuff: { value: o.cuff }, uWaist: { value: m.waist }, uCollar: { value: m.collar },
});

const bodyMaterial = (map: THREE.Texture | null, u: ReturnType<typeof uniformsFor>) => {
  const mat = new THREE.MeshToonMaterial({ map, gradientMap: toonGradient() });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\n${CLOTH_GLSL}\nvarying vec3 vBind;`)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvBind = position;\ntransformed += normal * 0.008 * clothAt(position).a;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\n${CLOTH_GLSL}\nvarying vec3 vBind;`)
      .replace("#include <map_fragment>", "#include <map_fragment>\nvec4 c = clothAt(vBind);\ndiffuseColor.rgb = c.a > 0.5 ? c.rgb : diffuseColor.rgb * uSkin;");
  };
  return mat;
};

const outlineMaterial = (width: number, u?: ReturnType<typeof uniformsFor>) => {
  const mat = new THREE.MeshBasicMaterial({ color: "#1d1a24", side: THREE.BackSide });
  mat.onBeforeCompile = (s) => {
    if (u) Object.assign(s.uniforms, u);
    if (u) s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${CLOTH_GLSL}`);
    s.vertexShader = s.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>\ntransformed += normal * (${width.toFixed(4)}${u ? " + 0.008 * clothAt(position).a" : ""});`,
    );
  };
  mat.customProgramCacheKey = () => `outline-${width}-${!!u}`;
  return mat;
};

/** Children are placed in bind-pose coordinates and follow the bone. */
const Attach: React.FC<{ bone: { obj: THREE.Object3D; inverse: THREE.Matrix4 }; children: React.ReactNode }> = ({ bone, children }) =>
  createPortal(
    <group matrixAutoUpdate={false} matrix={bone.inverse}>
      {children}
    </group>,
    bone.obj,
  ) as unknown as React.ReactElement;

const Hair: React.FC<{ name: string; color: string }> = ({ name, color }) => {
  const gltf = useModel(`hair_${name}`);
  const mat = useToon(color);
  const ink = useMemo(() => outlineMaterial(0.0045), []);
  const geo = useMemo(() => {
    let g: THREE.BufferGeometry | null = null;
    gltf?.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) g = (o as THREE.Mesh).geometry; });
    return g as THREE.BufferGeometry | null;
  }, [gltf]);
  if (!geo) return null;
  return (
    <>
      <mesh geometry={geo} material={mat} />
      <mesh geometry={geo} material={ink} />
    </>
  );
};

// One eyebrow (left or right half of the brow mesh), pivoting about its own centre.
const halfOf = (geo: THREE.BufferGeometry, side: 1 | -1) => {
  const pos = geo.getAttribute("position");
  const idx = Array.from(geo.index!.array);
  const keep: number[] = [];
  for (let i = 0; i < idx.length; i += 3) if (Math.sign(pos.getX(idx[i])) === side) keep.push(idx[i], idx[i + 1], idx[i + 2]);
  const g = geo.clone();
  g.setIndex(keep);
  const box = new THREE.Box3();
  for (const i of keep) box.expandByPoint(new THREE.Vector3().fromBufferAttribute(pos, i));
  const c = box.getCenter(new THREE.Vector3());
  g.translate(-c.x, -c.y, -c.z);
  return { g, c };
};

// [lift, tilt] per brow: index 0 = the +x brow, 1 = the -x brow. Positive tilt lowers the inner end.
const BROWS: Record<string, [number, number][]> = {
  none: [[0, 0], [0, 0]], flat: [[0, 0], [0, 0]], up: [[0.009, 0], [0.009, 0]], down: [[-0.004, 0.32], [-0.004, -0.32]],
  worried: [[0.004, -0.3], [0.004, 0.3]], raised1: [[0.012, -0.08], [-0.001, 0]],
};

const drawMouth = (ctx: CanvasRenderingContext2D, mouth: string) => {
  ctx.clearRect(0, 0, 128, 64);
  ctx.lineWidth = 8;
  ctx.lineCap = "round";
  ctx.strokeStyle = "#3a1c1c";
  ctx.fillStyle = "#4a1f24";
  ctx.beginPath();
  if (mouth === "smile") { ctx.moveTo(34, 26); ctx.quadraticCurveTo(64, 48, 94, 26); ctx.stroke(); }
  else if (mouth === "smirk") { ctx.moveTo(40, 36); ctx.quadraticCurveTo(70, 42, 96, 22); ctx.stroke(); }
  else if (mouth === "frown") { ctx.moveTo(38, 42); ctx.quadraticCurveTo(64, 18, 90, 42); ctx.stroke(); }
  else if (mouth === "flat") { ctx.moveTo(40, 32); ctx.lineTo(88, 32); ctx.stroke(); }
  else if (mouth === "wavy") { ctx.moveTo(34, 34); ctx.bezierCurveTo(52, 16, 74, 52, 94, 30); ctx.stroke(); }
  else if (mouth === "o") { ctx.ellipse(64, 34, 17, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  else if (mouth === "shout") { ctx.ellipse(64, 34, 30, 26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  else if (mouth === "grin" || mouth === "teeth") {
    ctx.moveTo(28, 20); ctx.lineTo(100, 20); ctx.quadraticCurveTo(64, 70, 28, 20); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.fillRect(40, 23, 48, 10);
  }
};

const Mouth: React.FC<{ mouth: string; m: (typeof MODEL)[keyof typeof MODEL] }> = ({ mouth, m }) => {
  const { tex, geo } = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 64;
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    const g = new THREE.PlaneGeometry(0.064, 0.032, 8, 1);
    const p = g.getAttribute("position");
    for (let i = 0; i < p.count; i++) p.setZ(i, -9 * p.getX(i) ** 2); // wrap round the face
    return { tex: t, geo: g };
  }, []);
  drawMouth((tex.image as HTMLCanvasElement).getContext("2d")!, mouth);
  tex.needsUpdate = true;
  if (mouth === "small") return null; // the painted lips
  return (
    <mesh geometry={geo} position={[0, m.mouth[0], m.mouth[1] + 0.008]} renderOrder={2}>
      <meshBasicMaterial map={tex} transparent depthWrite={false} />
    </mesh>
  );
};

export type BodyProps = {
  sex: "male" | "female";
  scale: [number, number, number];
  headScale: number;
  outfit: Outfit;
  hair?: string; // a hair_<name>.glb
  hairColor: string;
  beard?: boolean;
  brows: string;
  mouth: string;
  pose: Pose;
  head: Pose; // head angles trail the body
  arms: { l: [number, number, number]; r: [number, number, number] }; // [shoulder, swing, elbow]
  legs: { l: [number, number]; r: [number, number] }; // [hip, knee]
  headExtras?: React.ReactNode; // hats, glasses, tears: in bind coordinates
  hipExtras?: React.ReactNode;
  chestExtras?: React.ReactNode;
  held?: { l?: React.ReactNode; r?: React.ReactNode };
};

const DOWN = new THREE.Vector3(0, -1, 0);
const q = (x: number, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));

const Rigged: React.FC<BodyProps & { gltf: GLTF }> = (props) => {
  const { gltf, sex, outfit, pose, head, arms, legs } = props;
  const m = MODEL[sex];
  const hairInk = useMemo(() => outlineMaterial(0.0025), []);
  const hairMat = useToon(props.hairColor);

  const rigged = useMemo(() => {
    const scene = clone(gltf.scene) as THREE.Group;
    const skinned: THREE.SkinnedMesh[] = [];
    scene.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) skinned.push(o as THREE.SkinnedMesh); });
    const u = uniformsFor(outfit, m);
    let brows: THREE.BufferGeometry | null = null;
    let eyes: { geo: THREE.BufferGeometry; map: THREE.Texture | null } | null = null;
    for (const mesh of skinned) {
      mesh.frustumCulled = false;
      const src = mesh.material as THREE.MeshStandardMaterial;
      if (src.name.startsWith("MI_Hair")) { brows = mesh.geometry; mesh.visible = false; continue; }
      if (src.name === "MI_Eyes") { eyes = { geo: mesh.geometry, map: src.map }; mesh.visible = false; continue; }
      mesh.material = bodyMaterial(src.map, u);
      const ink = new THREE.SkinnedMesh(mesh.geometry, outlineMaterial(0.0065, u));
      ink.bind(mesh.skeleton, mesh.bindMatrix);
      ink.frustumCulled = false;
      mesh.parent!.add(ink);
    }
    scene.updateMatrixWorld(true);
    const skeleton = skinned[0].skeleton;
    const rest = new Map(skeleton.bones.map((b) => [b.name, { bone: b, local: b.quaternion.clone(), world: b.getWorldQuaternion(new THREE.Quaternion()), at: b.getWorldPosition(new THREE.Vector3()) }]));
    const attach = (name: string) => ({ obj: rest.get(name)!.bone as THREE.Object3D, inverse: skeleton.boneInverses[skeleton.bones.indexOf(rest.get(name)!.bone)] });
    return { scene, rest, attach, brows: brows ? [halfOf(brows, 1), halfOf(brows, -1)] : [], eyes };
  }, [gltf, m, outfit]);

  // Pose: every frame starts from the bind pose, parents before children.
  const { scene, rest } = rigged;
  for (const r of rest.values()) r.bone.quaternion.copy(r.local);
  const worldOf = (o: THREE.Object3D): THREE.Quaternion => (o === scene || !o.parent ? new THREE.Quaternion() : worldOf(o.parent).multiply(o.quaternion));
  const set = (name: string, target: THREE.Quaternion) => {
    const bone = rest.get(name)!.bone;
    bone.quaternion.copy(worldOf(bone.parent!).invert().multiply(target));
  };
  const aim = (name: string, child: string, seg: THREE.Quaternion) => {
    const a = rest.get(name)!, b = rest.get(child)!;
    const align = new THREE.Quaternion().setFromUnitVectors(b.at.clone().sub(a.at).normalize(), DOWN);
    set(name, seg.clone().multiply(align).multiply(a.world));
  };
  const body = q(pose.lean, 0, pose.tilt);
  set("spine_01", body.clone().multiply(rest.get("spine_01")!.world));
  set("Head", body.clone().multiply(q(head.headX, head.headY, head.headZ)).multiply(rest.get("Head")!.world));
  for (const [s, side] of [["l", 1], ["r", -1]] as const) {
    // The model's left is +x, which the Pose calls "r" (screen right).
    const [shoulder, swing, elbow] = s === "l" ? arms.r : arms.l;
    const upper = body.clone().multiply(q(swing, 0, side * (shoulder + ARM_OUT)));
    aim(`upperarm_${s}`, `lowerarm_${s}`, upper);
    aim(`lowerarm_${s}`, `hand_${s}`, upper.clone().multiply(q(-elbow)));
    const [hip, knee] = s === "l" ? legs.r : legs.l;
    aim(`thigh_${s}`, `calf_${s}`, q(hip));
    aim(`calf_${s}`, `foot_${s}`, q(hip).multiply(q(knee)));
  }
  rest.get("Head")!.bone.scale.setScalar(props.headScale);
  scene.updateWorldMatrix(true, true);
  const handAt = (s: "l" | "r") => {
    const v = scene.worldToLocal(rest.get(`hand_${s}`)!.bone.getWorldPosition(new THREE.Vector3()));
    return [v.x * props.scale[0], v.y * props.scale[1], v.z * props.scale[2]] as [number, number, number];
  };

  const headBone = rigged.attach("Head");
  const look = BROWS[props.brows] ?? BROWS.flat;
  return (
    <>
      <group scale={props.scale}>
        <primitive object={scene} />
      </group>
      <Attach bone={headBone}>
        {rigged.brows.map((b, i) => (
          <group key={i} position={[b.c.x, b.c.y + look[i][0] + 0.004, b.c.z + 0.002]} rotation={[0, 0, look[i][1]]}>
            <mesh geometry={b.g} material={hairMat} />
            <mesh geometry={b.g} material={hairInk} />
          </group>
        ))}
        {rigged.eyes && (
          <mesh geometry={rigged.eyes.geo}>
            <meshBasicMaterial map={rigged.eyes.map} />
          </mesh>
        )}
        <Mouth mouth={props.mouth} m={m} />
        {props.hair && <Hair name={props.hair} color={props.hairColor} />}
        {props.beard && <Hair name="Beard" color={props.hairColor} />}
        {props.headExtras}
      </Attach>
      {props.hipExtras && <Attach bone={rigged.attach("pelvis")}>{props.hipExtras}</Attach>}
      {props.chestExtras && <Attach bone={rigged.attach("spine_03")}>{props.chestExtras}</Attach>}
      {props.held?.r && <group position={handAt("l")}>{props.held.r}</group>}
      {props.held?.l && <group position={handAt("r")}>{props.held.l}</group>}
    </>
  );
};

export const RealBody: React.FC<BodyProps> = (props) => {
  const gltf = useModel(props.sex);
  return gltf ? <Rigged key={props.sex} gltf={gltf} {...props} /> : null;
};
