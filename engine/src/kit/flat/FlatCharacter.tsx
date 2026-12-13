import * as THREE from "three";
import { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import { Card } from "../cast2d/Card";
import { armShape, drawPerson, geometry, type Arm, type P2, type Wear } from "../cast2d/person";
import { WARDROBE, type CastName } from "../cast2d/wardrobe";
import type { FaceSpec } from "../cast2d/base";

// The same 2D cast as <Character> (cast2d/), at real size, for the semi-realistic style.
//  - It NEVER hops or bounces. The feet stay on `position` for the whole shot (a fixed mark).
//  - Use the SAME mark for a character in every shot of a scene, and keep the camera on one side.
//  - Size is real: kid ≈ 1.3 m, adult ≈ 1.75 m. Build props at real size around them.
//
// <FlatPerson who="kid" position={[0.9,0,0.2]} facing="left"
//   poses={[{ at: 30, pose: "point" }]} faces={[{ at: 60, face: "wow" }]} talk={[[60, 100]]} />

export type PoseName = "idle" | "point" | "pointUp" | "wave" | "think" | "armsUp" | "shrug" | "hips" | "present" | "reach" | "scared" | "cheer";
export type FaceName = "neutral" | "smile" | "happy" | "wow" | "thinking" | "worried" | "proud";

export type Look = {
  skin: string;
  hair: string;
  shirt: string;
  pants: string;
  shoes: string;
  height: number; // metres
  hat?: string; // hard hat colour
  shorts?: boolean;
  hairStyle?: "tuft" | "short" | "bun";
};
export const LOOKS: Record<string, Look> = {
  kid: { skin: "#f1c19a", hair: "#3b2416", shirt: "#f08a24", pants: "#2e5ea8", shoes: "#2b2b30", height: 1.3, shorts: true, hairStyle: "tuft" },
  girl: { skin: "#d9a07a", hair: "#1f1410", shirt: "#e8496b", pants: "#3a3f8f", shoes: "#2b2b30", height: 1.28, hairStyle: "bun" },
  engineer: { skin: "#c98b62", hair: "#1e1611", shirt: "#3d7fc4", pants: "#27466e", shoes: "#3a2a1e", height: 1.78, hat: "#f6c21c", hairStyle: "short" },
};

export type FlatPersonProps = {
  who?: keyof typeof LOOKS | Look | CastName | Wear; // wardrobe names dress the story, see cast2d/wardrobe.ts
  position: [number, number, number];
  facing?: "left" | "right";
  startPose?: PoseName;
  poses?: { at: number; pose: PoseName }[];
  startFace?: FaceName;
  faces?: { at: number; face: FaceName }[];
  talk?: [number, number][]; // frame ranges where the mouth moves
  lookAt?: "camera" | [number, number, number]; // what the card turns toward (default: camera)
  snap?: number; // frames a pose change takes
  tint?: string; // multiply colour to sit the flat character into the scene's light
  shadow?: number; // contact shadow strength
  seed?: number;
};

// [arm on the facing side, other arm]
const ARMS: Record<PoseName, [string, string]> = {
  idle: ["hang", "hang"], point: ["point", "hang"], pointUp: ["up", "hang"], wave: ["wave", "hang"], think: ["cheek", "hang"],
  armsUp: ["up", "up"], shrug: ["shrug", "shrug"], hips: ["hip", "hip"], present: ["present", "hang"], reach: ["point", "present"],
  scared: ["cover", "cover"], cheer: ["up", "wave"],
};
const FACE: Record<FaceName, FaceSpec> = {
  neutral: { eye: ["dot", "dot"], brow: [0, -1], mouth: "dash" },
  smile: { eye: ["dot", "dot"], brow: [0, -1], mouth: "smile" },
  happy: { eye: ["happy", "happy"], brow: [-3, -3], mouth: "grin" },
  wow: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "O" },
  thinking: { eye: ["lid", "lid"], brow: [-4, -1], mouth: "dash" },
  worried: { eye: ["dot", "dot"], brow: [-4, 2], mouth: "frown" },
  proud: { eye: ["happy", "happy"], brow: [0, -1], mouth: "smile" },
};

const wearOf = (who: NonNullable<FlatPersonProps["who"]>): Wear & { height?: number } => {
  if (typeof who === "string" && !(who in LOOKS)) return WARDROBE[who as CastName];
  const L = typeof who === "string" ? LOOKS[who] : who;
  if (!("shirt" in L)) return L as Wear;
  return {
    jacket: L.shirt, pants: L.pants, boots: L.shoes, skin: L.skin, hair: L.hair, shorts: L.shorts, hardhat: L.hat,
    bun: L.hairStyle === "bun", build: L.height < 1.5 ? "kid" : "adult", height: L.height,
  };
};

export const FlatPerson: React.FC<FlatPersonProps> = ({ who = "kid", position, facing = "right", startPose = "idle", poses = [], startFace = "smile", faces = [], talk = [], snap = 7, tint = "#cccccc", shadow = 0.55, seed = 1 }) => {
  const frame = useCurrentFrame();
  const o = useMemo(() => wearOf(who), [who]);
  const right = facing === "right";
  const g = geometry(o, seed, right ? 1 : -1);
  const armsFor = (name: PoseName): [Arm, Arm] => {
    const [front, back] = ARMS[name];
    return right ? [armShape(g, -1, back), armShape(g, 1, front)] : [armShape(g, -1, front), armShape(g, 1, back)];
  };
  // Hold the last key, blend from the previous one over `snap` frames (no overshoot).
  let prev = startPose, cur = startPose, t0 = -999;
  for (const k of [...poses].sort((a, b) => a.at - b.at)) if (frame >= k.at) { prev = cur; cur = k.pose; t0 = k.at; }
  const t = Math.min(1, Math.max(0, (frame - t0) / snap));
  const k = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const from = armsFor(prev), to = armsFor(cur);
  const breathe = Math.sin((frame + seed * 13) / 22);
  const arms = from.map((a, i) => a.map((p, j) => [p[0] + (to[i][j][0] - p[0]) * k, p[1] + (to[i][j][1] - p[1]) * k + (j === 2 ? breathe * 2.5 : 0)] as P2)) as [Arm, Arm];
  let face = startFace;
  for (const f of faces) if (frame >= f.at) face = f.face;
  const talking = talk.some(([a, b]) => frame >= a && frame < b);
  const spec = talking && Math.floor(frame / 3) % 2 === 0 ? { ...FACE[face], mouth: "O" as const } : FACE[face];
  const blink = (frame + seed * 41) % 97 < 3 ? 1 : 0;

  // Real size: the drawing is 777 units tall for an adult and 600 for a kid.
  const child = o.build === "kid";
  const unit = (o.height ?? (child ? 1.3 : 1.75)) / (child ? 600 : 777);

  return (
    <group position={position}>
      <Card unit={unit} tint={tint} draw={(p) => drawPerson(p, o, { expr: spec, blink, facing: right ? 1 : -1, seed, arms })} />
      <ContactShadow radius={0.32 * (child ? 0.85 : 1)} strength={shadow} />
    </group>
  );
};

// Soft dark disc on the floor under feet / prop bases. Grounds anything.
export const ContactShadow: React.FC<{ radius?: number; strength?: number; position?: [number, number, number]; stretch?: number }> = ({ radius = 0.4, strength = 0.5, position = [0, 0.004, 0], stretch = 1 }) => {
  const map = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, "rgba(0,0,0,1)");
    grd.addColorStop(0.45, "rgba(0,0,0,0.6)");
    grd.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} scale={[stretch, 1, 1]} renderOrder={1}>
      <planeGeometry args={[radius * 2, radius * 2 * 0.7]} />
      <meshBasicMaterial map={map} transparent opacity={strength} depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
    </mesh>
  );
};
