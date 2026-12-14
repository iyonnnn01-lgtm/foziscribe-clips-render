// A cast member: a flat 2D cartoon person (cast2d/) standing in the 3D world, acted by the same
// poses, faces and walks as before. Clothes come from cast2d/wardrobe.ts and follow the story.
import { useMemo } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { ContactShadow } from "./shapes";
import { easeBack, easeInOut, easeOut, FACE_LEAD, faceAt, type FaceKey, GESTURE_FRAMES, HEAD_TRAIL, keyed, type Key } from "./timeline";
import { POSES, type Pose, type PoseName } from "./poses";
import { Card } from "./cast2d/Card";
import { drawPerson, type Wear } from "./cast2d/person";
import { solve, view, type Act, type V } from "./cast2d/skeleton";
import { WARDROBE, type CastName } from "./cast2d/wardrobe";
import type { Face } from "./cast2d/face";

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
  // Draw the skeleton over the character (to check a pose).
  bones?: boolean;
};

const resolveWear = (who: CastName | Wear): Wear => (typeof who === "string" ? (WARDROBE[who] as Wear) : who);

// World size of one drawing unit: an adult stands about 2.6 high, a kid about 2.0.
const UNIT = 2.6 / 777;

// Hand gestures [screen left, screen right] for each named pose.
const ARMS: Record<PoseName, [string, string]> = {
  idle: ["hang", "hang"], wave: ["hang", "wave"], point: ["hang", "point"], pointUp: ["hang", "up"], shrug: ["shrug", "shrug"],
  armsUp: ["up", "up"], think: ["hang", "cheek"], facepalm: ["hang", "face"], handsOnHips: ["hip", "hip"], present: ["present", "hang"],
  cower: ["cover", "cover"], celebrate: ["up", "wave"], lookUp: ["hang", "hang"], lookDown: ["hang", "hang"], offer: ["hang", "offer"],
  water: ["hang", "present"], holdUp: ["hang", "cheek"], sit: ["knee", "knee"],
};
// A custom Pose object has no name: use the named pose with the closest arms.
const nameOf = (v: PoseName | Pose): PoseName => {
  if (typeof v === "string") return v;
  const keys = ["lShoulder", "rShoulder", "lSwing", "rSwing", "lElbow", "rElbow"] as const;
  const dist = (n: PoseName) => keys.reduce((d, k) => d + (POSES[n][k] - v[k]) ** 2, 0);
  return (Object.keys(ARMS) as PoseName[]).reduce((a, b) => (dist(b) < dist(a) ? b : a));
};

// The gesture each hand is moving from and to, with the same timing and easing as the body.
const handsAt = (frame: number, keys: Key<PoseName | Pose>[], easing: (t: number) => number): Act["hands"] => {
  let from: PoseName = "idle", to: PoseName = "idle", t = 1;
  for (const k of [...keys].sort((a, b) => a.at - b.at)) {
    const dur = k.dur ?? GESTURE_FRAMES;
    if (frame < k.at - dur) break;
    from = to;
    to = nameOf(k.value);
    t = easing(Math.min(1, Math.max(0, (frame - k.at + dur) / dur)));
  }
  return [0, 1].map((i) => ({ from: ARMS[from][i], to: ARMS[to][i], t })) as Act["hands"];
};

// The engine's 20 faces, drawn big enough to read on a phone.
const FACE: Record<string, Face> = {
  neutral: { eyes: "dot", mouth: "tiny" }, happy: { eyes: "happy", mouth: "laugh", brows: "up", extras: ["blush"] },
  smile: { eyes: "dot", mouth: "smile" }, smug: { eyes: "half", mouth: "smirk", brows: "one" },
  shocked: { eyes: "wide", mouth: "o", brows: "up" }, panic: { eyes: "squeeze", mouth: "laugh", brows: "worried", extras: ["sweat"] },
  scared: { eyes: "wide", mouth: "grit", brows: "worried", extras: ["sweat"] }, confused: { eyes: "dot", mouth: "wavy", brows: "one" },
  thinking: { eyes: "half", mouth: "flat", brows: "one" }, dizzy: { eyes: "spiral", mouth: "wavy", brows: "none" },
  starstruck: { eyes: "star", mouth: "grin", brows: "up", extras: ["sparkle"] }, sad: { eyes: "shiny", mouth: "frown", brows: "worried" },
  crying: { eyes: "closed", mouth: "frown", brows: "worried", extras: ["tear"] }, angry: { eyes: "half", mouth: "grit", brows: "down", extras: ["vein"] },
  annoyed: { eyes: "half", mouth: "flat", brows: "down" }, proud: { eyes: "closed", mouth: "grin", brows: "up", extras: ["sparkle"] },
  embarrassed: { eyes: "happy", mouth: "wavy", brows: "worried", extras: ["blush", "sweat"] }, sleepy: { eyes: "closed", mouth: "o", extras: ["zzz"] },
  knockedOut: { eyes: "x", mouth: "o", brows: "none" }, determined: { eyes: "dot", mouth: "smirk", brows: "down" },
};
const faceFor = (keys: FaceKey[], start: FaceKey["face"] | undefined, frame: number): FaceKey["face"] => {
  let cur = start ?? "neutral";
  for (const k of keys) if (frame >= k.word - FACE_LEAD) cur = k.face;
  return cur;
};

/** World position of a hand in a pose, for passing things from one character to another. */
export const handWorld = (who: CastName | Wear, position: [number, number, number], facing: number, pose: PoseName | Pose, side: 1 | -1) => {
  const name = nameOf(pose);
  const sk = solve({ size: resolveWear(who).size ?? "adult", sit: name === "sit", hands: [0, 1].map((i) => ({ from: ARMS[name][i], to: ARMS[name][i], t: 1 })) as Act["hands"] });
  const [x, y, z] = view(sk.hands[side === 1 ? 1 : 0], facing);
  return [position[0] + x * UNIT, position[1] + y * UNIT, position[2] + z * UNIT] as [number, number, number];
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

export const Character: React.FC<CharacterProps> = ({ who, wear, position = [0, 0, 0], facing = 0, poses = [], faces = [], startFace, walk, nods = [], alive = true, hold = [], bones }) => {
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
    const stride = o.size === "kid" ? 0.62 : 0.9;
    walkPhase = (dist / stride) * Math.PI;
    walking = frame > walk.start && frame < walk.end;
    // Face the way you walk; after arriving, turn to `facing` over 6 frames.
    const heading = Math.atan2(walk.to[0] - walk.from[0], walk.to[1] - walk.from[1]);
    face = frame <= walk.end ? heading : interpolate(frame, [walk.end, walk.end + 6], [heading, facing], { extrapolateRight: "clamp", easing: easeOut });
  }
  const sit = pose.rHip < -1;
  const size = o.size ?? "adult";
  const raw = faceFor(faces, startFace, frame);
  const named = typeof raw === "string" ? FACE[raw] ?? FACE.neutral : FACE.neutral;
  const resting = typeof raw !== "string" || raw === "neutral" || raw === "smile";
  const shown: Face = { ...named, ...(resting ? o.face : {}) };
  const seed = position[0] * 7.3 + position[2] * 3.1;
  const act: Act = {
    size, sit,
    lean: pose.lean, tilt: pose.tilt, crouch: sit ? 0 : pose.crouch,
    walking, step: walkPhase,
    headX: headPose.headX, headZ: headPose.headZ, headY: headPose.headY,
    breathe: alive ? Math.sin((frame / 30) * Math.PI * 0.77 + seed) : 0,
    hands: handsAt(frame, poses, ease),
  };
  const sk = solve(act);
  const extra = (side: 1 | -1) => sk.hands[side === 1 ? 1 : 0];

  const held = hold.filter((x) => frame >= (x.from ?? -1e9) && frame < (x.to ?? 1e9));
  return (
    <>
      <ContactShadow r={size === "kid" ? 0.34 : 0.45} position={[pos[0], position[1], pos[2]]} />
      <group position={[pos[0], position[1] + Math.max(0, lift), pos[2]]} scale={[1 + squash * 0.5, 1 - squash, 1]}>
        <Card
          unit={UNIT}
          draw={(g, cameraYaw) => {
            // how far the character is turned away from the camera
            const yaw = Math.atan2(Math.sin(face - cameraYaw), Math.cos(face - cameraYaw));
            drawPerson(g, o, sk, { bones, face: shown, blink, yaw, headYaw: headPose.headY, headPitch: headPose.headX, headRoll: headPose.headZ * 0.8 });
          }}
        >
          {held.map((x, i) => {
            const k = x.from === undefined ? 1 : interpolate(frame, [x.from, x.from + 3], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeBack });
            const hand = view(extra(x.side ?? 1) as V, face);
            const off = x.offset ?? [0, 0, 0];
            return (
              <group key={i} position={[hand[0] * UNIT + off[0], hand[1] * UNIT + off[1], Math.max(0.1, hand[2] * UNIT) + off[2]]} rotation={x.rotation ?? [0, 0, 0]} scale={[k, k, k]}>
                {x.node}
              </group>
            );
          })}
        </Card>
      </group>
    </>
  );
};
