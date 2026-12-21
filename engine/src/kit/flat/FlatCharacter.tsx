import * as THREE from "three";
import { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import { Character, CAST, type CastName, type Wear } from "../Character";
import type { PoseName as EnginePose } from "../poses";
import { FACE_LEAD } from "../timeline";

// The same people as <Character> (Rocketbox avatars), at real size, for the semi-realistic style.
//  - It never hops or bounces: the feet stay on `position` for the whole shot (a fixed mark).
//  - Use the SAME mark for a character in every shot of a scene, and keep the camera on one side.
//  - Size is real: kid about 1.3 m, adult about 1.75 m. Build props at real size around them.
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
  who?: CastName | Wear | keyof typeof LOOKS | Look; // cast names dress the story (kit/rig/cast.ts)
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

const POSE: Record<PoseName, EnginePose> = { idle: "idle", point: "point", pointUp: "pointUp", wave: "wave", think: "think", armsUp: "armsUp", shrug: "shrug", hips: "handsOnHips", present: "present", reach: "offer", scared: "cower", cheer: "celebrate" };
const FACE: Record<FaceName, string> = { neutral: "neutral", smile: "smile", happy: "happy", wow: "shocked", thinking: "thinking", worried: "sad", proud: "proud" };

const castOf = (who: NonNullable<FlatPersonProps["who"]>): CastName | Wear => {
  if (typeof who === "string") return (who in CAST ? who : "adult") as CastName;
  if ("avatar" in who) return who;
  return who.height < 1.5 ? "kid" : "adult"; // an old Look: pick by height
};

export const FlatPerson: React.FC<FlatPersonProps> = ({ who = "kid", position, facing = "right", startPose = "idle", poses = [], startFace = "smile", faces = [], talk = [] }) => (
  <Character
    who={castOf(who)} position={position} facing={facing === "right" ? 0.55 : -0.55} world={1} alive={false} talk={talk}
    poses={[{ at: 0, value: POSE[startPose] }, ...poses.map((p) => ({ at: p.at, value: POSE[p.pose] }))]}
    startFace={FACE[startFace] as "smile"} faces={faces.map((f) => ({ word: f.at + FACE_LEAD, face: FACE[f.face] as "smile" }))}
  />
);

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
