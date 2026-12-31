// A 3D skeleton solver. It knows nothing about a particular model: give it the body's measurements (Dims)
// and it returns where the joints are. x = screen right when facing the camera, y = up, z = toward the camera.
export type V = [number, number, number];
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: V) => Math.hypot(a[0], a[1], a[2]);
const unit = (a: V): V => mul(a, 1 / (len(a) || 1));
export const mix = (a: V, b: V, t: number): V => add(a, mul(sub(b, a), t));

/** Measurements in metres, read from a model's rest pose (see data/avatars.json). */
export type Dims = {
  head: number; // head radius
  neckToHead: number; // neck joint to the middle of the head
  torso: number; // pelvis to neck
  chestK: number; // where the shoulders sit along the torso (0-1)
  hip: number; // pelvis height
  upper: number; fore: number; thigh: number; shin: number;
  shoulder: number; // half shoulder width
  hipW: number; footX: number; ankle: number;
  width: number; // torso width
  /** metres per drawing unit of acting.ts (an adult's arm is 210 units long) */
  unit: number;
};

const joint = (start: V, end: V, a: number, b: number, pole: V): [V, V] => {
  let d = sub(end, start);
  const dist = Math.min(len(d), (a + b) * 0.999);
  d = unit(d);
  const tip = add(start, mul(d, dist));
  const x = (a * a - b * b + dist * dist) / (2 * dist || 1);
  const h = Math.sqrt(Math.max(0, a * a - x * x));
  const side = unit(sub(pole, mul(d, dot(pole, d))));
  return [add(add(start, mul(d, x)), mul(side, h)), tip];
};

export type HandGoal = { at: V; pole: V };
/** Where a named gesture puts one hand. s: -1 = screen-left hand, 1 = screen-right hand. */
export const handGoal = (d: Dims, s: 1 | -1, name: string, sh: V, head: V, pelvis: V): HandGoal => {
  const A = d.upper + d.fore, R = d.head, u = d.unit;
  const rel = (x: number, y: number, z = 0, pole: V = [s, -0.25, -0.5]): HandGoal => ({ at: add(sh, [s * x * A, y * A, z * A]), pole });
  const near = (p: V, x: number, y: number, z: number, pole: V): HandGoal => ({ at: add(p, [s * x, y, z]), pole });
  switch (name) {
    case "point": return rel(0.96, 0.14, 0.18, [0, -1, -0.3]);
    case "up": return rel(0.52, 0.84, 0.1, [s, -0.2, 0]);
    case "wave": return rel(0.82, 0.48, 0.15, [s, -1, 0]);
    case "hip": return near(pelvis, d.width * 0.5, d.torso * 0.22, 14 * u, [s, 0, -0.2]);
    case "shrug": return rel(0.74, -0.18, 0.4, [s, -0.8, -0.3]);
    case "cheek": return near(head, R * 0.42, -R * 0.82, R * 0.8, [s, -1, 0.3]);
    case "face": return near(head, R * 0.16, -R * 0.16, R * 1.06, [s, -1, 0.2]);
    case "present": return rel(0.82, -0.12, 0.42, [0, -1, -0.3]);
    case "cover": return near(head, R * 0.92, -R * 0.42, R * 0.5, [s, -1, 0]);
    case "offer": return rel(0.02, -0.34, 0.86, [s, -0.6, -0.4]);
    case "knee": return near(pelvis, d.hipW + 16 * u, 14 * u, d.thigh * 0.8, [s, 0, -0.5]);
    case "clap": return rel(-0.14, -0.16, 0.6, [s, -0.6, -0.2]);
    case "explain": return rel(0.42, -0.34, 0.56, [s, -0.6, -0.5]);
    default: return rel(0.13, -0.95, 0.09, [s * 0.5, 0, -1]); // hang: close to the body, elbow softly bent
  }
};

export type Act = {
  dims: Dims;
  lean?: number; tilt?: number; crouch?: number; sit?: boolean;
  step?: number; // walk cycle in radians; only used when `walking`
  walking?: boolean;
  headX?: number; headY?: number; headZ?: number;
  breathe?: number;
  sway?: number; // hips side to side, metres (weight shift)
  twist?: number; // chest turn about the spine, radians
  handShift?: [V, V]; // metres
  footLift?: [number, number]; // metres
  /** [screen-left hand, screen-right hand]: blend from `from` to `to` by `t`. */
  hands: [{ from: string; to: string; t: number }, { from: string; to: string; t: number }];
};

export type Skeleton = {
  twist: number;
  pelvis: V; chest: V; neck: V; head: V;
  shoulders: [V, V]; elbows: [V, V]; hands: [V, V];
  hips: [V, V]; knees: [V, V]; feet: [V, V];
};

export const solve = (act: Act): Skeleton => {
  const d = act.dims, u = d.unit;
  const lean = act.lean ?? 0, tilt = act.tilt ?? 0;
  const walk = act.walking ? act.step ?? 0 : 0;
  const bob = act.walking ? Math.abs(Math.cos(walk)) * 9 * u : 0;
  const hipY = act.sit ? d.shin + d.ankle + 12 * u : d.hip - (act.crouch ?? 0) * 200 * u + bob;
  const pelvis: V = [act.sway ?? 0, hipY, 0];
  const tw = act.twist ?? 0;
  const up = unit([Math.sin(tilt), Math.cos(lean) * Math.cos(tilt), Math.sin(lean)]);
  const chest = add(pelvis, mul(up, d.torso * d.chestK));
  const neck = add(pelvis, mul(up, d.torso + (act.breathe ?? 0) * 3 * u));
  const headDir = unit([up[0] + Math.sin(act.headZ ?? 0) * 0.6, up[1], up[2] + Math.sin(act.headX ?? 0) * 0.5]);
  const head = add(neck, mul(headDir, d.neckToHead));
  const side = (i: number) => (i ? 1 : -1) as 1 | -1;
  const shoulders = [0, 1].map((i) => add(chest, [side(i) * d.shoulder * Math.cos(tw), -side(i) * Math.sin(tilt) * d.shoulder, -side(i) * d.shoulder * Math.sin(tw)])) as [V, V];
  const arms = [0, 1].map((i) => {
    const s = side(i), h = act.hands[i];
    const a = handGoal(d, s, h.from, shoulders[i], head, pelvis), b = handGoal(d, s, h.to, shoulders[i], head, pelvis);
    let goal = mix(a.at, b.at, h.t);
    if (act.walking && h.to === "hang") goal = add(goal, [0, Math.abs(Math.sin(walk)) * 16 * u, Math.sin(walk) * -s * d.fore * 0.75]);
    goal = add(goal, [0, (act.breathe ?? 0) * 3 * u, 0]);
    if (act.handShift) goal = add(goal, act.handShift[i]);
    return joint(shoulders[i], goal, d.upper, d.fore, mix(a.pole, b.pole, h.t));
  });
  const hips = [0, 1].map((i) => add(pelvis, [side(i) * d.hipW, 0, 0])) as [V, V];
  const legs = [0, 1].map((i) => {
    const s = side(i), ph = walk + (i ? Math.PI : 0);
    let foot: V = [s * d.footX, d.ankle, 0];
    if (act.sit) foot = [s * (d.hipW + 16 * u), d.ankle, d.thigh * 0.98];
    else if (act.walking) foot = [s * d.hipW, d.ankle + Math.max(0, Math.cos(ph)) * d.shin * 0.34, (2 / Math.PI) * Math.asin(Math.sin(ph)) * d.thigh * 0.62] /* even speed: the planted foot does not slide */;
    if (act.footLift && !act.sit) foot = [foot[0], foot[1] + act.footLift[i], foot[2] + act.footLift[i] * 0.25];
    return joint(hips[i], foot, d.thigh, d.shin, [s * 0.28, 0, 1]);
  });
  return {
    twist: tw, pelvis, chest, neck, head, shoulders,
    elbows: [arms[0][0], arms[1][0]], hands: [arms[0][1], arms[1][1]],
    hips, knees: [legs[0][0], legs[1][0]], feet: [legs[0][1], legs[1][1]],
  };
};
