// A cast member: a flat 2D cartoon person (cast2d/) standing in the 3D world, acted by the same
// poses, faces and walks as before. Clothes come from cast2d/wardrobe.ts and follow the story.
import { useMemo } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { ContactShadow } from "./shapes";
import { easeBack, easeInOut, easeOut, FACE_LEAD, faceAt, type FaceKey, GESTURE_FRAMES, HEAD_TRAIL, keyed, type Key } from "./timeline";
import { POSES, type Pose, type PoseName } from "./poses";
import { Card } from "./cast2d/Card";
import { armShape, drawPerson, geometry, type Arm, type Geo, type P2, type Wear } from "./cast2d/person";
import { WARDROBE, type CastName } from "./cast2d/wardrobe";
import type { FaceSpec } from "./cast2d/base";

export type { CastName, Wear };
export const CAST = WARDROBE;

export type Held = {
  node: React.ReactNode;
  side?: 1 | -1;
  from?: number;
  to?: number;
  offset?: [number, number, number];
  rotation?: [number, number, number];
};

export type CharacterProps = {
  who: CastName | Wear;
  // Change part of the outfit for this story, e.g. { jacket: "#c0353a", peci: "#22202a" }.
  wear?: Wear;
  position?: [number, number, number];
  facing?: number; // radians around Y
  poses?: Key<PoseName | Pose>[];
  faces?: FaceKey[];
  startFace?: FaceKey["face"];
  walk?: { from: [number, number]; to: [number, number]; start: number; end: number };
  // Word frames to nod on: the head dips and the body bounces, so the character reacts to the voice.
  nods?: number[];
  // Breathing, weight shift, gesture bounce and reaction hops. Off = the old dead-still holds.
  alive?: boolean;
  // Props held in a hand (side 1 = right, -1 = left).
  hold?: Held[];
};

const resolveWear = (who: CastName | Wear): Wear => (typeof who === "string" ? (WARDROBE[who] as Wear) : who);

// World size of one drawing unit: an adult stands about 2.6 high, a kid about 2.0.
const UNIT = 2.6 / 777;

// [left arm, right arm] as seen on screen, for each named pose.
const ARMS: Record<PoseName, [string, string]> = {
  idle: ["hang", "hang"], wave: ["hang", "wave"], point: ["hang", "point"], pointUp: ["hang", "up"], shrug: ["shrug", "shrug"],
  armsUp: ["up", "up"], think: ["hang", "cheek"], facepalm: ["hang", "face"], handsOnHips: ["hip", "hip"], present: ["present", "hang"],
  cower: ["cover", "cover"], celebrate: ["up", "wave"], lookUp: ["hang", "hang"], lookDown: ["hang", "hang"], offer: ["hang", "present"],
  water: ["hang", "offer"], holdUp: ["hang", "cheek"], sit: ["knee", "knee"],
};
// A custom Pose object has no name: use the named pose with the closest arms.
const nameOf = (v: PoseName | Pose): PoseName => {
  if (typeof v === "string") return v;
  const keys = ["lShoulder", "rShoulder", "lSwing", "rSwing", "lElbow", "rElbow"] as const;
  const dist = (n: PoseName) => keys.reduce((d, k) => d + (POSES[n][k] - v[k]) ** 2, 0);
  return (Object.keys(ARMS) as PoseName[]).reduce((a, b) => (dist(b) < dist(a) ? b : a));
};

const armsFor = (g: Geo, name: PoseName): [Arm, Arm] => [armShape(g, -1, ARMS[name][0]), armShape(g, 1, ARMS[name][1])];
const mixArm = (a: Arm, b: Arm, t: number) => a.map((p, i) => [p[0] + (b[i][0] - p[0]) * t, p[1] + (b[i][1] - p[1]) * t] as P2) as Arm;

// Arms move from the previous key to the current one over its duration, with the same easing as the body.
const armsAt = (g: Geo, frame: number, keys: Key<PoseName | Pose>[], easing: (t: number) => number): [Arm, Arm] => {
  let out = armsFor(g, "idle");
  for (const k of [...keys].sort((a, b) => a.at - b.at)) {
    if (frame < k.at - (k.dur ?? GESTURE_FRAMES)) break;
    const next = armsFor(g, nameOf(k.value));
    const t = easing(Math.min(1, Math.max(0, (frame - k.at + (k.dur ?? GESTURE_FRAMES)) / (k.dur ?? GESTURE_FRAMES))));
    out = [mixArm(out[0], next[0], t), mixArm(out[1], next[1], t)];
  }
  return out;
};

const EYES = { open: "dot", wide: "shock", happy: "happy", half: "lid", closed: "dash", angry: "lid", sad: "lid", dizzy: "spiral", star: "dot", x: "squeeze", side: "dot" } as const;
const MOUTHS = { smile: "smile", grin: "grin", o: "O", flat: "dash", frown: "frown", wavy: "wave", smirk: "smirk", shout: "laugh", teeth: "teeth", small: "dash" } as const;
const BROWS = { none: [0, 0], up: [-5, -5], down: [4, -3], worried: [-4, 2], flat: [0, -1], raised1: [-4, -2] } as const;
const faceSpec = (e: { eyes: keyof typeof EYES; mouth: keyof typeof MOUTHS; brows?: keyof typeof BROWS }): FaceSpec => ({
  eye: [EYES[e.eyes], EYES[e.eyes]],
  brow: [...BROWS[e.brows ?? "flat"]] as [number, number],
  mouth: MOUTHS[e.mouth],
});

/** World position of a hand in a pose, for passing things from one character to another. */
export const handWorld = (who: CastName | Wear, position: [number, number, number], _facing: number, pose: PoseName | Pose, side: 1 | -1) => {
  const g = geometry(resolveWear(who), 1, 0, nameOf(pose) === "sit");
  const hand = armsFor(g, nameOf(pose))[side === 1 ? 1 : 0][2];
  return [position[0] + (hand[0] - 300) * UNIT, position[1] + (975 - hand[1]) * UNIT, position[2] + 0.12] as [number, number, number];
};

// Faces big enough to make the whole body jump.
const HOP: Partial<Record<string, number>> = { shocked: 0.14, panic: 0.12, scared: 0.08, starstruck: 0.12, happy: 0.05, proud: 0.04, angry: 0.05 };
// Faces that squash the body flat on the take, then spring it tall.
const SURPRISE = new Set(["shocked", "scared", "panic"]);
// Faces that slump the body: shoulders drop, chest caves, head hangs.
const SLUMP: Partial<Record<string, number>> = { sad: 1, crying: 1, sleepy: 0.6 };

// A 0→1→0 bump over `len` frames starting at `d` = 0.
const bump = (d: number, len: number) => (d >= 0 && d < len ? Math.sin((Math.PI * d) / len) : 0);
const ramp = (d: number, len: number) => (d <= 0 ? 0 : d >= len ? 1 : easeOut(d / len));

const POSE_KEYS = Object.keys(POSES.idle) as (keyof Pose)[];

const poseAt = (frame: number, keys: Key<PoseName | Pose>[], trail = 0, easing = easeOut): Pose => {
  const resolved = keys.map((k) => ({ ...k, value: typeof k.value === "string" ? POSES[k.value] : k.value }));
  const out = {} as Pose;
  for (const p of POSE_KEYS) {
    out[p] = keyed(frame - trail, resolved.map((k) => ({ at: k.at, dur: k.dur, value: k.value[p] })), POSES.idle[p], easing);
  }
  return out;
};

// How slumped the character is right now, eased between face changes.
const slumpAt = (frame: number, faces: FaceKey[], startFace: FaceKey["face"] | undefined) => {
  const amt = (f: FaceKey["face"] | undefined) => (typeof f === "string" ? SLUMP[f] ?? 0 : 0);
  let prev = amt(startFace);
  let cur = prev;
  let since = -1e9;
  for (const f of [...faces].sort((a, b) => a.word - b.word)) {
    const sw = f.word - FACE_LEAD;
    if (frame < sw) break;
    prev = cur;
    cur = amt(f.face);
    since = sw;
  }
  const t = ramp(frame - since, 8);
  return prev + (cur - prev) * t;
};

export const Character: React.FC<CharacterProps> = ({ who, wear, position = [0, 0, 0], facing = 0, poses = [], faces = [], startFace, walk, nods = [], alive = true, hold = [] }) => {
  const frame = useCurrentFrame();
  const o = useMemo(() => ({ ...resolveWear(who), ...wear }) as Wear, [who, wear]);
  const ease = alive ? easeBack : easeOut;
  const pose = { ...poseAt(frame, poses, 0, ease) };
  const headPose = { ...poseAt(frame, poses, HEAD_TRAIL, ease) };
  const { expression, blink } = faceAt(frame, faces, startFace);
  // Life: everything below is a pure function of the frame, offset per character so two people never move in sync.
  let breathe = 0;
  let lift = 0; // whole-body hop
  let squash = 0; // + squash, - stretch
  if (alive) {
    const seed = position[0] * 7.3 + position[2] * 3.1;
    const T = (frame / 30) * Math.PI * 2;
    breathe = Math.sin(T / 2.6 + seed);
    const sway = Math.sin(T / 4.1 + seed * 1.7);
    pose.tilt += sway * 0.035;
    pose.lShoulder += breathe * 0.04;
    pose.rShoulder += breathe * 0.04;
    pose.lElbow += Math.sin(T / 3.3 + seed) * 0.06;
    pose.rElbow += Math.sin(T / 2.9 + seed + 1) * 0.06;
    headPose.headZ += Math.sin(T / 4.1 + seed * 1.7 - 0.6) * 0.05;
    headPose.headY += Math.sin(T / 5.3 + seed) * 0.08;
    headPose.headX += Math.sin(T / 3.7 + seed) * 0.03;
    for (const k of poses) {
      // Each gesture: a small dip as it winds up, then a stretch as it lands.
      const d = frame - k.at;
      squash += bump(d + 5, 5) * 0.05 - bump(d, 7) * 0.04;
      // Anticipation: 2 frames before the move starts, the body sinks and the arms pull in.
      const dur = k.dur ?? GESTURE_FRAMES;
      const a = bump(frame - (k.at - dur - 2), 4);
      pose.crouch += a * 0.03;
      pose.lShoulder -= a * 0.12;
      pose.rShoulder -= a * 0.12;
      headPose.headX += a * 0.06;
    }
    for (const n of nods) {
      const d = frame - (n - 3);
      headPose.headX += bump(d, 9) * 0.22;
      lift -= bump(d, 9) * 0.025;
    }
    for (const f of faces) {
      const name = typeof f.face === "string" ? f.face : "";
      const amt = HOP[name] ?? 0;
      const d = frame - (f.word - FACE_LEAD - 3);
      lift += bump(d, 9) * amt;
      squash += bump(d + 3, 3) * amt * (SURPRISE.has(name) ? 1.8 : 0.6);
    }
    // Sadness weighs the body down.
    const slump = slumpAt(frame, faces, startFace);
    pose.lShoulder -= slump * 0.1;
    pose.rShoulder -= slump * 0.1;
    pose.lean += slump * 0.08;
    headPose.headX += slump * 0.15;
    lift -= slump * 0.02;
  }

  // Walking: legs swing with distance travelled, so feet never slide.
  let pos: [number, number, number] = position;
  let face = facing;
  let walkPhase = 0;
  let walking = false;
  if (walk) {
    const t = Math.min(1, Math.max(0, (frame - walk.start) / (walk.end - walk.start)));
    const x = walk.from[0] + (walk.to[0] - walk.from[0]) * t;
    const z = walk.from[1] + (walk.to[1] - walk.from[1]) * t;
    pos = [x, position[1], z];
    const dist = Math.hypot(walk.to[0] - walk.from[0], walk.to[1] - walk.from[1]) * t;
    const stride = 1.0 * (o.build === "kid" ? 0.75 : 1);
    walkPhase = (dist / stride) * Math.PI;
    walking = frame > walk.start && frame < walk.end;
    // Face the way you walk; after arriving, turn to `facing` over 6 frames.
    const heading = Math.atan2(walk.to[0] - walk.from[0], walk.to[1] - walk.from[1]);
    face = frame <= walk.end ? heading : interpolate(frame, [walk.end, walk.end + 6], [heading, facing], { extrapolateRight: "clamp", easing: easeOut });
  }
  const sit = pose.rHip < -1;
  const seed = Math.abs(Math.round(position[0] * 7 + position[2] * 3)) + 1;
  const facing3 = (Math.sin(face) > 0.25 ? 1 : Math.sin(face) < -0.25 ? -1 : 0) as -1 | 0 | 1;
  const g = geometry(o, seed, facing3, sit);
  const arms = armsAt(g, frame, poses, ease);
  const swing = walking ? Math.sin(walkPhase) * 14 : 0;
  if (walking) for (const [i, a] of arms.entries()) a[2] = [a[2][0] + swing * (i ? 1 : -1), a[2][1] - Math.abs(swing) * 0.6];
  if (breathe) for (const a of arms) a[2] = [a[2][0], a[2][1] + breathe * 2.5];
  const bob = walking ? Math.abs(Math.cos(walkPhase)) * 0.04 : 0;
  const e = expression as unknown as Parameters<typeof faceSpec>[0] & { extras?: string[] };

  const held = hold.filter((x) => frame >= (x.from ?? -1e9) && frame < (x.to ?? 1e9));
  return (
    <>
      <ContactShadow r={0.42} position={[pos[0], position[1], pos[2]]} />
      <group position={[pos[0], position[1] + bob + Math.max(0, lift) - (sit ? 0 : pose.crouch), pos[2]]} scale={[1 + squash * 0.5, 1 - squash, 1]}>
        <Card
          unit={UNIT}
          draw={(p) =>
            drawPerson(p, o, {
              expr: faceSpec(e), blink, facing: facing3, seed, sit, walking, phase: walkPhase / (Math.PI * 2),
              arms, tilt: (pose.tilt + pose.lean * 0.5 * facing3) * 30, headTilt: (headPose.headZ + headPose.headX * 0.35 * (facing3 || 1)) * 30,
              extras: e.extras,
            })
          }
        >
          {held.map((x, i) => {
            const k = x.from === undefined ? 1 : interpolate(frame, [x.from, x.from + 3], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeBack });
            const hand = arms[(x.side ?? 1) === 1 ? 1 : 0][2];
            const off = x.offset ?? [0, 0, 0];
            return (
              <group key={i} position={[(hand[0] - 300) * UNIT + off[0], (975 - hand[1]) * UNIT + off[1], 0.12 + off[2]]} rotation={x.rotation ?? [0, 0, 0]} scale={[k, k, k]}>
                {x.node}
              </group>
            );
          })}
        </Card>
      </group>
    </>
  );
};
