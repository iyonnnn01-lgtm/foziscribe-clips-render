// A cast member: a flat 2D cartoon person (cast2d/) standing in the 3D world, acted by the same
// poses, faces and walks as before. Clothes come from cast2d/wardrobe.ts and follow the story.
import { useMemo } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { ContactShadow } from "./shapes";
import { easeBack, easeInOut, easeOut, FACE_LEAD, faceAt, type FaceKey, GESTURE_FRAMES, HEAD_TRAIL, keyed, type Key } from "./timeline";
import { POSES, type Pose, type PoseName } from "./poses";
import { Rocketbox } from "./rig/Rocketbox";
import { emotion, gesture, still, talking, type Motion } from "./rig/acting";
import { avatarRow, CAST, dimsOf, isChild, resolveWear, WORLD, type CastName, type Wear } from "./rig/cast";
import { EXPR, mixWeights, SPEECH, visemesOf } from "./rig/expressions";
import { solve, type Act } from "./rig/skeleton";

export type { CastName, Wear };
export { CAST, WORLD };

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
  // The words this character says (speechOf(WORDS, first, last)): the mouth follows the letters, in time.
  speech?: { text: string; from: number; to: number }[];
  // Where this character looks: a world position (the other person). The head turns to it, within reason.
  gaze?: [number, number, number];
  // Frame ranges when this character speaks, if you have no words: the mouth moves and the body follows.
  talk?: [number, number][];
  // Size of the acting: 0.5 = subtle, 1 = normal, 1.4 = very big.
  energy?: number;
  // Size of everything: WORLD (1.45) for the toon places, 1 for real size.
  world?: number;
  // Draw the skeleton over the character (to check a pose).
  bones?: boolean;
};

// Hand gestures [screen left, screen right] for each named pose.
const ARMS: Record<PoseName, [string, string]> = {
  idle: ["hang", "hang"], wave: ["hang", "wave"], point: ["hang", "point"], pointUp: ["hang", "up"], shrug: ["shrug", "shrug"],
  armsUp: ["up", "up"], jump: ["up", "up"], clap: ["clap", "clap"], explain: ["explain", "explain"], bow: ["hang", "hang"], think: ["hang", "cheek"], facepalm: ["hang", "face"], handsOnHips: ["hip", "hip"], present: ["present", "hang"],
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
    const x = Math.max(0, (frame - k.at + dur) / dur);
    t = x >= 2.2 ? 1 : 1 - Math.exp(-4.2 * x) * Math.cos(5.2 * x); // spring: past the pose a little, then settle
    void easing;
  }
  return [0, 1].map((i) => ({ from: ARMS[from][i], to: ARMS[to][i], t })) as Act["hands"];
};

/** World position of a hand in a pose, for passing things from one character to another. */
export const handWorld = (who: CastName | Wear, position: [number, number, number], facing: number, pose: PoseName | Pose, side: 1 | -1) => {
  const name = nameOf(pose), wear = resolveWear(who);
  const sk = solve({ dims: dimsOf(wear.avatar), sit: name === "sit", hands: [0, 1].map((i) => ({ from: ARMS[name][i], to: ARMS[name][i], t: 1 })) as Act["hands"] });
  const h = sk.hands[side === 1 ? 1 : 0], k = (wear.scale ?? 1) * WORLD;
  const c = Math.cos(facing), s = Math.sin(facing);
  return [position[0] + (h[0] * c + h[2] * s) * k, position[1] + h[1] * k, position[2] + (-h[0] * s + h[2] * c) * k] as [number, number, number];
};

const bump = (d: number, len: number) => (d >= 0 && d < len ? Math.sin((Math.PI * d) / len) : 0);

const POSE_KEYS = Object.keys(POSES.idle) as (keyof Pose)[];

const poseAt = (frame: number, keys: Key<PoseName | Pose>[], trail = 0, easing = easeOut): Pose => {
  const resolved = keys.map((k) => ({ ...k, value: typeof k.value === "string" ? POSES[k.value] : k.value }));
  const out = {} as Pose;
  for (const p of POSE_KEYS) {
    out[p] = keyed(frame - trail, resolved.map((k) => ({ at: k.at, dur: k.dur, value: k.value[p] })), POSES.idle[p], easing);
  }
  return out;
};

// The expression now showing, how long ago it started, and the one before it.
const faceNow = (keys: FaceKey[], start: FaceKey["face"] | undefined, frame: number) => {
  const name = (f: FaceKey["face"] | undefined) => (typeof f === "string" ? f : "neutral");
  let face = name(start), prev = face, since = 0;
  for (const k of [...keys].sort((x, y) => x.word - y.word)) if (frame >= k.word - FACE_LEAD) { prev = face; face = name(k.face); since = k.word - FACE_LEAD; }
  return { name: face, prev, age: frame - since };
};

export const Character: React.FC<CharacterProps> = ({ who, wear, position = [0, 0, 0], facing = 0, poses = [], faces = [], startFace, walk, nods = [], alive = true, hold = [], bones, talk = [], speech: said = [], gaze, energy = 1, world = WORLD }) => {
  const frame = useCurrentFrame();
  const o = useMemo(() => ({ ...resolveWear(who), ...wear }) as Wear, [who, wear]);
  const dims = useMemo(() => dimsOf(o.avatar), [o.avatar]);
  const child = isChild(o.avatar);
  const ease = alive ? easeBack : easeOut;
  const pose = { ...poseAt(frame, poses, 0, ease) };
  const headPose = { ...poseAt(frame, poses, HEAD_TRAIL, ease) };
  const { blink } = faceAt(frame, faces, startFace);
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
  }

  // The body acts out the expression, the gesture and the speech.
  const mood = faceNow(faces, startFace, frame);
  const hands = handsAt(frame, poses, ease);
  const motion: Motion = still();
  const word = said.find((s) => frame >= s.from && frame < s.to + 2);
  const speaking = !!word || talk.some(([a, b]) => frame >= a && frame < b);
  const offset = frame + Math.abs(position[0] * 17 + position[2] * 11);
  if (alive) {
    emotion(motion, mood.name, mood.age, offset);
    let last: Key<PoseName | Pose> | undefined;
    for (const k of [...poses].sort((x, y) => x.at - y.at)) if (frame >= k.at - (k.dur ?? GESTURE_FRAMES)) last = k;
    if (last) gesture(motion, nameOf(last.value), Math.max(0, frame - last.at), offset, hands[1].t);
    if (speaking) talking(motion, offset);
    // A hand that is at the face stays where the gesture puts it: the expression must not push it over the eyes.
    if (last && ["think", "facepalm", "holdUp"].includes(nameOf(last.value))) motion.hands = still().hands;
    // energy scales how big the acting is
    motion.lift *= energy; motion.dx *= energy; motion.squash *= energy;
    for (const key of ["lean", "tilt", "crouch", "headX", "headY", "headZ"] as const) motion[key] *= energy;
    motion.hands = motion.hands.map((h) => h.map((v) => v * energy)) as Motion["hands"];
    motion.feet = motion.feet.map((v) => v * energy) as Motion["feet"];
    pose.lean += motion.lean; pose.tilt += motion.tilt; pose.crouch += motion.crouch;
    headPose.headX += motion.headX; headPose.headY += motion.headY; headPose.headZ += motion.headZ;
    lift += motion.lift; squash += motion.squash;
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
    const stride = 1.24 * dims.thigh * (o.scale ?? 1) * world; // the length of one step of the walk cycle
    walkPhase = (dist / stride) * Math.PI;
    walking = frame > walk.start && frame < walk.end;
    // Face the way you walk; after arriving, turn to `facing` over 6 frames.
    const heading = Math.atan2(walk.to[0] - walk.from[0], walk.to[1] - walk.from[1]);
    face = frame <= walk.end ? heading : interpolate(frame, [walk.end, walk.end + 6], [heading, facing], { extrapolateRight: "clamp", easing: easeOut });
  }
  const sit = pose.rHip < -1;
  if (gaze) { // head turns toward what it looks at, up to about 50 degrees from the body's direction
    const want = Math.atan2(gaze[0] - pos[0], gaze[2] - pos[2]);
    const diff = Math.atan2(Math.sin(want - face), Math.cos(want - face));
    headPose.headY += Math.max(-0.9, Math.min(0.9, diff)) * 0.85;
  }
  const k = dims.unit; // acting is written in drawing units
  const seed = position[0] * 7.3 + position[2] * 3.1;
  const act: Act = {
    dims, sit,
    lean: pose.lean, tilt: pose.tilt, crouch: sit ? 0 : pose.crouch,
    walking, step: walkPhase,
    // never frozen: the weight moves from foot to foot and the chest turns a little; more so while walking
    sway: !alive || sit ? 0 : walking ? Math.sin(walkPhase) * 0.028 : Math.sin(frame / 41 + seed) * 0.022,
    twist: !alive ? 0 : walking ? Math.sin(walkPhase) * 0.13 : Math.sin(frame / 57 + seed * 2) * 0.05 + (motion.hands[1][1] - motion.hands[0][1]) * 0.0012,
    headX: headPose.headX, headZ: headPose.headZ, headY: 0,
    breathe: alive ? Math.sin((frame / 30) * Math.PI * 0.77 + seed) : 0,
    hands,
    handShift: motion.hands.map((h) => [h[0] * k, h[1] * k, h[2] * k]) as Act["handShift"],
    footLift: [motion.feet[0] * k, motion.feet[1] * k],
  };
  const late = handsAt(frame - 2, poses, ease);
  act.hands = [act.hands[0], late[1]];
  // hands travel on an arc, not a straight line
  act.handShift = act.handShift!.map((v, i) => {
    const h = act.hands[i], arc = h.from === h.to ? 0 : Math.sin(Math.PI * Math.min(1, Math.max(0, h.t)));
    return [v[0] + (i ? 1 : -1) * arc * 0.07, v[1], v[2] + arc * 0.09];
  }) as Act["handShift"];
  const sk = solve(act);
  const shapeOf = (i: number) => {
    const g = act.hands[i].to;
    if (g === "point" || g === "up") return "point";
    if (mood.name === "angry" || mood.name === "determined") return "fist";
    return g === "hang" || g === "knee" || g === "hip" ? "relaxed" : "open";
  };

  // face: ease from the previous expression into the new one, then add speech
  const rest = EXPR[mood.name === "neutral" || mood.name === "smile" ? (o.face ?? mood.name) : mood.name] ?? {};
  const before = EXPR[mood.prev] ?? {};
  const weights = mixWeights(before, rest, Math.min(1, (mood.age + 1) / 6));
  for (const key of Object.keys(weights)) weights[key] *= 1.45; // the avatars' faces are subtle: cartoon acting needs more
  const closed = blink > 0.5 ? 1 : 0;
  weights.EyeBlinkLeft = Math.max(weights.EyeBlinkLeft ?? 0, closed);
  weights.EyeBlinkRight = Math.max(weights.EyeBlinkRight ?? 0, closed);
  // eyes are never quite still: a small glance every second or so, blended in over 3 frames
  if (alive && !closed) {
    const slot = Math.floor(offset / 34), rnd = (n: number) => { const x = Math.sin(n * 91.7 + seed * 13.3) * 43758.5; return x - Math.floor(x); };
    const k = Math.min(1, (offset % 34) / 3), at = (n: number) => [(rnd(n) - 0.5) * 0.7, (rnd(n + 7) - 0.5) * 0.3];
    const [ax, ay] = at(slot - 1), [bx, by] = at(slot);
    const x = ax + (bx - ax) * k, y = ay + (by - ay) * k; // x > 0: toward the character's left
    const add = (name: string, v: number) => { weights[name] = Math.max(weights[name] ?? 0, v); };
    add("EyeLookOutLeft", x); add("EyeLookInRight", x); add("EyeLookInLeft", -x); add("EyeLookOutRight", -x);
    add("EyeLookUpLeft", y); add("EyeLookUpRight", y); add("EyeLookDownLeft", -y); add("EyeLookDownRight", -y);
  }
  let speech: { shape: string; amount: number } | null = null;
  if (word) {
    // each letter group gets an equal slice of the word; the mouth opens and closes inside its slice
    const vs = visemesOf(word.text), span = Math.max(2, word.to - word.from), at = (frame - word.from) / span;
    const i = Math.min(vs.length - 1, Math.max(0, Math.floor(at * vs.length))), f = Math.min(1, Math.max(0, at * vs.length - i));
    const env = frame >= word.to ? Math.max(0, 1 - (frame - word.to) / 2) : Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0.12, f))), 0.6);
    speech = { shape: vs[i].shape, amount: vs[i].weight * env };
    weights.JawOpen = Math.max(weights.JawOpen ?? 0, vs[i].weight * env * 0.32);
  } else if (speaking) {
    const step = Math.floor(offset / 3);
    const open = Math.sin(offset * 0.9) * 0.5 + 0.5;
    speech = { shape: SPEECH[step % SPEECH.length], amount: 0.35 + 0.55 * open };
    weights.JawOpen = Math.max(weights.JawOpen ?? 0, 0.1 + 0.25 * open);
  }

  const held = hold.filter((x) => frame >= (x.from ?? -1e9) && frame < (x.to ?? 1e9));
  const sc = (o.scale ?? 1) * world;
  const rotY = (v: [number, number, number]): [number, number, number] => { const c = Math.cos(face), s = Math.sin(face); return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; };
  return (
    <>
      <ContactShadow r={child ? 0.4 : 0.55} position={[pos[0], position[1], pos[2]]} />
      <group position={[pos[0] + motion.dx, position[1] + Math.max(0, lift), pos[2]]} rotation={[0, face, 0]} scale={[sc * (1 + squash * 0.5), sc * (1 - squash), sc * (1 + squash * 0.5)]}>
        <Rocketbox id={o.avatar} wear={o} sk={sk} headYaw={headPose.headY} fingers={[shapeOf(0), shapeOf(1)]} weights={weights} speech={speech} bones={bones} />
      </group>
      {held.map((x, i) => {
        const kk = x.from === undefined ? 1 : interpolate(frame, [x.from, x.from + 3], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeBack });
        const hand = rotY(sk.hands[(x.side ?? 1) === 1 ? 1 : 0].map((v) => v * sc) as [number, number, number]);
        const off = x.offset ?? [0, 0, 0];
        return (
          <group key={i} position={[pos[0] + hand[0] + off[0], position[1] + hand[1] + off[1], pos[2] + hand[2] + off[2]]} rotation={x.rotation ?? [0, 0, 0]} scale={[kk, kk, kk]}>
            {x.node}
          </group>
        );
      })}
    </>
  );
};
