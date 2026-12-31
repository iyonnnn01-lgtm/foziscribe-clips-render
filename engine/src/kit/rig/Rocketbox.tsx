// One Rocketbox avatar, posed from the solved skeleton and with its face shapes set.
import * as THREE from "three";
import { createPortal } from "@react-three/fiber";
import React, { useMemo } from "react";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { setFilter, useGLB } from "../glb";
import { avatarRow, type Wear } from "./cast";
import { SPEECH } from "./expressions";
import type { Skeleton, V } from "./skeleton";

const v3 = (v: V) => new THREE.Vector3(v[0], v[1], v[2]);
const Y = new THREE.Vector3(0, 1, 0);
const name = (side: "L" | "R" | "", part: string) => `Bip01_${side ? side + "_" : ""}${part}`; // three.js turns spaces into underscores

export type RigProps = {
  id: string;
  wear: Wear;
  sk: Skeleton;
  headYaw: number;
  fingers?: [string, string]; // hand shapes [screen left, screen right]: relaxed, open, fist, point
  weights: Record<string, number>; // face shapes by short name, e.g. JawOpen
  speech?: { shape: string; amount: number } | null;
  bones?: boolean;
};

// Make the avatars' materials look modern: sharp textures, a soft warm glow at the skin's edge (a cheap
// stand-in for light scattering under the skin), a little shine on the face, and crisp hair.
const tuned = new WeakSet<THREE.Material>();
const modernize = (m: THREE.MeshStandardMaterial): THREE.Material => {
  for (const t of [m.map, m.normalMap, m.roughnessMap, m.metalnessMap, m.alphaMap]) if (t) { t.anisotropy = 16; t.needsUpdate = true; }
  if (tuned.has(m)) return m;
  if (/opacity/i.test(m.name)) { tuned.add(m); return m; } // hair and lashes keep their own settings
  const skin = /head/i.test(m.name), amount = skin ? 0.16 : 0.04;
  const p = new THREE.MeshPhysicalMaterial({
    name: m.name, map: m.map, normalMap: m.normalMap, normalScale: new THREE.Vector2(1.15, 1.15), roughnessMap: m.roughnessMap, metalness: 0, roughness: 1,
    sheen: skin ? 0.6 : 0.25, sheenRoughness: 0.45, sheenColor: new THREE.Color(skin ? "#ff9a7a" : "#ffffff"), clearcoat: skin ? 0.12 : 0, clearcoatRoughness: 0.35, envMapIntensity: 0.9,
  });
  p.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", `
      float sssEdge = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.0);
      outgoingLight += vec3(1.0, 0.42, 0.3) * diffuseColor.rgb * sssEdge * ${amount.toFixed(3)} * 4.0;
      #include <opaque_fragment>`);
  };
  p.customProgramCacheKey = () => `avatar-${skin ? "skin" : "body"}`;
  tuned.add(p);
  return p;
};

const part = (geo: THREE.BufferGeometry, color: string, rough = 0.7, metal = 0) => (
  <mesh geometry={geo} castShadow receiveShadow>
    <meshStandardMaterial color={color} roughness={rough} metalness={metal} side={THREE.DoubleSide} />
  </mesh>
);

// Costume pieces, in the avatar's rest-pose coordinates (metres).
const Hat: React.FC<{ hat: NonNullable<Wear["hat"]>; color: string; trim: string; c: V; r: number }> = ({ hat, color, trim, c, r }) => {
  const top = c[1] + r * 0.95;
  const at = (y: number, z = 0): [number, number, number] => [0, y, c[2] + z];
  switch (hat) {
    case "hijab": {
      const hole = Math.PI * 0.3;
      // the cloth falls from under the chin over the shoulders and chest
      const drape = new THREE.LatheGeometry([[0.9, -0.8], [1.3, -1.4], [1.95, -2.3], [1.9, -3.1], [1.5, -3.6]].map(([x, y]) => new THREE.Vector2(x * r, y * r)), 40);
      return (
        <group position={[0, c[1] + r * 0.05, c[2] - r * 0.12]}>
          <group rotation={[Math.PI / 2 + 0.22, 0, 0]}>
            <mesh castShadow><sphereGeometry args={[r * 1.3, 40, 28, 0, Math.PI * 2, hole, Math.PI - hole]} /><meshStandardMaterial color={color} roughness={0.85} side={THREE.DoubleSide} /></mesh>
          </group>
          <mesh geometry={drape} scale={[1, 1, 0.78]} position={[0, 0, -r * 0.05]} castShadow><meshStandardMaterial color={color} roughness={0.9} side={THREE.DoubleSide} /></mesh>
        </group>
      );
    }
    case "peci": return <mesh position={at(top - r * 0.2, -r * 0.04)} rotation={[-0.08, 0, 0]} castShadow><cylinderGeometry args={[r * 0.78, r * 0.9, r * 0.62, 36]} /><meshStandardMaterial color={color} roughness={0.9} /></mesh>;
    case "crown": return (
      <group position={at(top - r * 0.12)}>
        <mesh castShadow><cylinderGeometry args={[r * 0.9, r * 0.9, r * 0.3, 36, 1, true]} /><meshStandardMaterial color={trim} metalness={0.85} roughness={0.28} side={THREE.DoubleSide} /></mesh>
        {Array.from({ length: 7 }, (_, i) => <mesh key={i} position={[Math.cos((i / 7) * 6.283) * r * 0.9, r * 0.32, Math.sin((i / 7) * 6.283) * r * 0.9]} castShadow><coneGeometry args={[r * 0.16, r * 0.42, 6]} /><meshStandardMaterial color={trim} metalness={0.85} roughness={0.28} /></mesh>)}
        <mesh position={[0, 0, r * 0.9]}><sphereGeometry args={[r * 0.1, 12, 10]} /><meshStandardMaterial color="#d6313b" roughness={0.2} /></mesh>
      </group>
    );
    case "straw": return (
      <group position={at(top - r * 0.2)}>
        <mesh castShadow><cylinderGeometry args={[r * 2.25, r * 2.25, 0.008, 40]} /><meshStandardMaterial color={color} roughness={0.9} /></mesh>
        <mesh position={[0, r * 0.38, 0]} castShadow><cylinderGeometry args={[r * 1.05, r * 1.18, r * 0.9, 36]} /><meshStandardMaterial color={color} roughness={0.9} /></mesh>
        <mesh position={[0, r * 0.12, 0]}><cylinderGeometry args={[r * 1.19, r * 1.19, r * 0.16, 36]} /><meshStandardMaterial color={trim} roughness={0.8} /></mesh>
      </group>
    );
    case "wizard": return (
      <group position={at(top - r * 0.35)}>
        <mesh castShadow><cylinderGeometry args={[r * 1.8, r * 1.8, 0.01, 40]} /><meshStandardMaterial color={color} roughness={0.9} /></mesh>
        <mesh position={[0, r * 1.5, -r * 0.2]} rotation={[-0.3, 0, 0]} castShadow><coneGeometry args={[r * 1.0, r * 3.2, 32]} /><meshStandardMaterial color={color} roughness={0.9} /></mesh>
        <mesh position={[0, r * 0.12, 0]}><cylinderGeometry args={[r * 1.02, r * 1.05, r * 0.2, 32]} /><meshStandardMaterial color={trim} roughness={0.6} /></mesh>
      </group>
    );
    case "helmet": return (
      <group position={at(top - r * 0.62)}>
        <mesh castShadow><sphereGeometry args={[r * 1.12, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.62]} /><meshStandardMaterial color={color} metalness={0.8} roughness={0.35} /></mesh>
        <mesh position={[0, r * 1.1, 0]} scale={[0.28, 0.62, 1.25]} castShadow><sphereGeometry args={[r, 20, 14]} /><meshStandardMaterial color={trim} roughness={0.8} /></mesh>
      </group>
    );
    case "turban": return (
      <group position={at(top - r * 0.5)}>
        <mesh scale={[1, 0.8, 1]} castShadow><torusGeometry args={[r * 0.98, r * 0.42, 18, 40]} /><meshStandardMaterial color={color} roughness={0.9} /></mesh>
        <mesh position={[0, r * 0.3, 0]} castShadow><sphereGeometry args={[r * 0.95, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color={color} roughness={0.9} /></mesh>
        <mesh position={[0, 0, r * 1.2]}><sphereGeometry args={[r * 0.14, 12, 10]} /><meshStandardMaterial color="#d6313b" roughness={0.2} /></mesh>
      </group>
    );
    case "cap": return (
      <group position={at(top - r * 0.52)}>
        <mesh castShadow><sphereGeometry args={[r * 1.07, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.5]} /><meshStandardMaterial color={color} roughness={0.85} /></mesh>
        <mesh position={[0, -r * 0.02, r * 1.05]} rotation={[0.1, 0, 0]} castShadow><cylinderGeometry args={[r * 0.78, r * 0.78, 0.012, 24, 1, false, -Math.PI / 2, Math.PI]} /><meshStandardMaterial color={color} roughness={0.85} /></mesh>
      </group>
    );
    case "beanie": return (
      <group position={at(top - r * 0.5)}>
        <mesh castShadow><sphereGeometry args={[r * 1.08, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.55]} /><meshStandardMaterial color={color} roughness={0.95} /></mesh>
        <mesh position={[0, r * 1.1, 0]}><sphereGeometry args={[r * 0.22, 14, 10]} /><meshStandardMaterial color={trim} roughness={0.95} /></mesh>
      </group>
    );
    case "tophat": return (
      <group position={at(top - r * 0.05)}>
        <mesh castShadow><cylinderGeometry args={[r * 1.5, r * 1.5, 0.012, 36]} /><meshStandardMaterial color={color} roughness={0.5} /></mesh>
        <mesh position={[0, r * 0.95, 0]} castShadow><cylinderGeometry args={[r * 0.88, r * 0.92, r * 1.9, 36]} /><meshStandardMaterial color={color} roughness={0.5} /></mesh>
      </group>
    );
    case "chef": return (
      <group position={at(top + r * 0.1)}>
        <mesh castShadow><cylinderGeometry args={[r * 0.85, r * 0.85, r * 0.7, 32]} /><meshStandardMaterial color="#f7f6f2" roughness={0.9} /></mesh>
        <mesh position={[0, r * 0.55, 0]} castShadow><sphereGeometry args={[r * 1.0, 24, 16]} /><meshStandardMaterial color="#f7f6f2" roughness={0.9} /></mesh>
      </group>
    );
  }
};

const Attach: React.FC<{ bone: THREE.Bone; inverse: THREE.Matrix4; children: React.ReactNode }> = ({ bone, inverse, children }) =>
  createPortal(<group matrixAutoUpdate={false} matrix={inverse}>{children}</group>, bone) as unknown as React.ReactElement;

export const Rocketbox: React.FC<RigProps> = ({ id, wear, sk, headYaw, fingers = ["relaxed", "relaxed"], weights, speech, bones }) => {
  const gltf = useGLB(`avatars/${id}.glb`);

  const rig = useMemo(() => {
    if (!gltf) return null;
    const scene = clone(gltf.scene) as THREE.Group;
    setFilter(scene, "smooth");
    const skinned: THREE.SkinnedMesh[] = [];
    scene.traverse((o) => {
      const m = o as THREE.SkinnedMesh;
      if (m.isSkinnedMesh || (o as THREE.Mesh).isMesh) {
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        const next = mats.map((x) => modernize(x as THREE.MeshStandardMaterial));
        m.material = Array.isArray(m.material) ? next : next[0];
      }
      if (m.isSkinnedMesh) {
        skinned.push(m); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true;
        // Hair cards are flat squares: as shadow casters they would darken the scalp under them. Cast the shadow
        // from a copy of the mesh without the hair instead (invisible in the picture, present in the shadow map).
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        const hair = mats.findIndex((x) => /opacity/i.test(x.name));
        if (hair >= 0 && Array.isArray(m.material)) {
          const g2 = m.geometry.clone();
          g2.groups = g2.groups.filter((gr) => gr.materialIndex !== hair);
          const hidden = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
          const proxy = new THREE.SkinnedMesh(g2, mats.map(() => hidden));
          proxy.frustumCulled = false; proxy.castShadow = true; proxy.receiveShadow = false;
          m.userData.shadowProxy = proxy;
          m.castShadow = false;
        }
      }
    });
    for (const m of skinned) { // the shadow copies share the skeleton
      const proxy = m.userData.shadowProxy as THREE.SkinnedMesh | undefined;
      if (proxy) { m.parent!.add(proxy); proxy.bind(m.skeleton, m.bindMatrix); }
    }
    scene.updateMatrixWorld(true);
    const skeleton = skinned[0].skeleton;
    const rest = new Map(skeleton.bones.map((b) => [b.name, { bone: b, local: b.quaternion.clone(), localPos: b.position.clone(), world: b.getWorldQuaternion(new THREE.Quaternion()), at: b.getWorldPosition(new THREE.Vector3()), matrix: b.matrixWorld.clone() }]));
    // costume pieces are placed in rest-pose world coordinates, so they follow the bone from there
    const inverse = (n: string) => rest.get(n)!.matrix.clone().invert();
    // face shapes by short name ("JawOpen", "aa") for every mesh that has them
    const shapes: { mesh: THREE.Mesh; index: Record<string, number> }[] = [];
    for (const m of skinned) {
      const dict = m.morphTargetDictionary;
      if (!dict) continue;
      const index: Record<string, number> = {};
      for (const [key, i] of Object.entries(dict)) index[key.replace(/^(AK|AA_VI)_\d+_/, "")] = i;
      shapes.push({ mesh: m, index });
    }
    const row = avatarRow(id);
    return { scene, rest, inverse, shapes, row };
  }, [gltf, id]);

  const helper = useMemo(() => (rig && bones ? new THREE.SkeletonHelper(rig.scene) : null), [rig, bones]);
  if (!rig) return null;
  const { scene, rest, shapes } = rig;

  // ---- pose: every frame starts from the rest pose; parents before children ----
  for (const r of rest.values()) { r.bone.quaternion.copy(r.local); r.bone.position.copy(r.localPos); }
  const pelvis = rest.get(name("", "Pelvis"))!;
  pelvis.bone.position.y += sk.pelvis[1] - pelvis.at.y;
  pelvis.bone.position.x += sk.pelvis[0];
  scene.updateMatrixWorld(true);
  const worldOf = (o: THREE.Object3D): THREE.Quaternion => (o === scene || !o.parent ? new THREE.Quaternion() : worldOf(o.parent).multiply(o.quaternion));
  const setWorld = (n: string, q: THREE.Quaternion) => { const b = rest.get(n)!.bone; b.quaternion.copy(worldOf(b.parent!).invert().multiply(q)); };
  const dirOf = (a: string, b: string) => rest.get(b)!.at.clone().sub(rest.get(a)!.at).normalize();
  const aim = (n: string, child: string, from: V, to: V) => {
    const q = new THREE.Quaternion().setFromUnitVectors(dirOf(n, child), v3(to).sub(v3(from)).normalize());
    setWorld(n, q.multiply(rest.get(n)!.world));
  };

  const spineUp = v3(sk.neck).sub(v3(sk.pelvis)).normalize();
  setWorld(name("", "Spine"), new THREE.Quaternion().setFromAxisAngle(spineUp, sk.twist).multiply(new THREE.Quaternion().setFromUnitVectors(Y, spineUp)).multiply(rest.get(name("", "Spine"))!.world));
  scene.updateMatrixWorld(true);
  for (const [i, s] of [[0, "R"], [1, "L"]] as const) {
    aim(name(s, "UpperArm"), name(s, "Forearm"), sk.shoulders[i], sk.elbows[i]);
    aim(name(s, "Forearm"), name(s, "Hand"), sk.elbows[i], sk.hands[i]);
    aim(name(s, "Thigh"), name(s, "Calf"), sk.hips[i], sk.knees[i]);
    aim(name(s, "Calf"), name(s, "Foot"), sk.knees[i], sk.feet[i]);
    setWorld(name(s, "Foot"), rest.get(name(s, "Foot"))!.world.clone()); // feet stay flat
  }
  const headDir = v3(sk.head).sub(v3(sk.neck)).normalize();
  // turn from "straight up" to the wanted direction, on top of the head's own rest pose (it tilts a little forward)
  const hq = new THREE.Quaternion().setFromAxisAngle(headDir, headYaw).multiply(new THREE.Quaternion().setFromUnitVectors(Y, headDir));
  setWorld(name("", "Head"), hq.multiply(rest.get(name("", "Head"))!.world));
  scene.updateMatrixWorld(true);

  // ---- fingers: curled about the line of the knuckles; flat open hands look like a shop dummy ----
  for (const [i, s] of [[0, "R"], [1, "L"]] as const) {
    const a = rest.get(name(s, "Finger1")), z = rest.get(name(s, "Finger4")), tip = rest.get(name(s, "Finger21"));
    if (!a || !z || !tip) continue;
    const axis = z.at.clone().sub(a.at).normalize();
    const along = tip.at.clone().sub(rest.get(name(s, "Finger2"))!.at);
    const inward = new THREE.Vector3(s === "L" ? -1 : 1, 0, 0); // toward the body in the rest pose
    const sign = along.clone().applyAxisAngle(axis, 0.3).dot(inward) > along.dot(inward) ? 1 : -1;
    const shape = fingers[i];
    for (const f of [1, 2, 3, 4]) {
      const curl = shape === "fist" ? 1.25 : shape === "open" ? 0.1 : shape === "point" ? (f === 1 ? 0.04 : 1.2) : 0.22 + f * 0.07;
      for (const j of ["", "1", "2"]) {
        const b = rest.get(name(s, `Finger${f}${j}`));
        if (!b) continue;
        const turn = new THREE.Quaternion().setFromAxisAngle(axis, sign * curl * (j === "" ? 0.8 : 1));
        b.bone.quaternion.copy(b.local).multiply(b.world.clone().invert().multiply(turn).multiply(b.world));
      }
    }
  }
  scene.updateMatrixWorld(true);

  // ---- face ----
  const all: Record<string, number> = { ...weights };
  if (speech) all[speech.shape] = Math.max(all[speech.shape] ?? 0, speech.amount);
  for (const { mesh, index } of shapes) {
    const inf = mesh.morphTargetInfluences!;
    inf.fill(0);
    for (const [k, w] of Object.entries(all)) if (index[k] !== undefined) inf[index[k]] = Math.max(0, Math.min(1, w));
  }

  // ---- costume ----
  const headBone = rest.get(name("", "Head"))!;
  const r = (rig.row.d[0] ? (rig.row.d[12] - rig.row.d[1]) * 0.64 : 0.105);
  const hc: V = [0, rig.row.d[12] + 0.005, headBone.at.z - 0.005];
  const [pelY, neckY, , shY, , , , , , , , ankY] = rig.row.d;
  const L = (pts: [number, number][]) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 40);
  const upperRobe = L([[0.1, neckY + 0.02], [0.225, shY + 0.03], [0.215, (shY + pelY) / 2 + 0.1], [0.19, pelY + 0.14], [0.22, pelY - 0.02]]);
  const lowerRobe = L([[0.22, pelY], [0.26, pelY - 0.3], [0.33, ankY + 0.14], [0.37, ankY + 0.03]]);
  return (
    <>
      <primitive object={scene} />
      {helper && <primitive object={helper} />}
      {wear.hat && <Attach bone={headBone.bone} inverse={rig.inverse(name("", "Head"))}><Hat hat={wear.hat} color={wear.hatColor ?? "#444"} trim={wear.trim ?? "#e8b830"} c={hc} r={r} /></Attach>}
      {wear.robe && (
        <>
          <Attach bone={rest.get(name("", "Spine"))!.bone} inverse={rig.inverse(name("", "Spine"))}>
            <mesh geometry={upperRobe} scale={[1, 1, 0.95]} castShadow receiveShadow><meshStandardMaterial color={wear.robe} roughness={0.8} side={THREE.DoubleSide} /></mesh>
          </Attach>
          <Attach bone={pelvis.bone} inverse={rig.inverse(name("", "Pelvis"))}>
            <mesh geometry={lowerRobe} scale={[1, 1, 0.9]} castShadow receiveShadow><meshStandardMaterial color={wear.robe} roughness={0.8} side={THREE.DoubleSide} /></mesh>
          </Attach>
        </>
      )}
      {wear.cape && (
        <Attach bone={rest.get(name("", "Spine2"))!.bone} inverse={rig.inverse(name("", "Spine2"))}>
          <mesh position={[0, rig.row.d[1] - 0.5, -0.17]} rotation={[0.07, 0, 0]} castShadow><boxGeometry args={[0.5, 1.0, 0.018]} /><meshStandardMaterial color={wear.cape} roughness={0.75} /></mesh>
        </Attach>
      )}
      {wear.sash && (
        <Attach bone={rest.get(name("", "Spine1"))!.bone} inverse={rig.inverse(name("", "Spine1"))}>
          <mesh position={[0, rig.row.d[3] - 0.22, 0.02]} rotation={[0, 0, 0.78]} castShadow><boxGeometry args={[0.62, 0.075, 0.28]} /><meshStandardMaterial color={wear.sash} roughness={0.7} /></mesh>
        </Attach>
      )}
    </>
  );
};
export { SPEECH };
