// One cartoon person, standing or sitting, seen from the front. Built from the same parts as base.ts
// (bodyFront), with free arm positions and the extra clothes a story needs.
import {
  Pen, Outfit, Expr, FaceSpec, INK, SKIN, SH_SKIN, SH_CLOTH, mul, mix, rad, rotAbout, curve, ellPts, rrect,
  blobPts, headBlob, thickAngle, faceFront, hatOn, lidOf, Blob,
} from "./base";
import { romanFront } from "./roman";

export type P2 = [number, number];
export type Arm = [P2, P2, P2]; // shoulder, elbow, hand in design units (600 x 1000, soles at 975)

/** What a character wears. jacket/pants/boots/hat/... come from base.ts; the rest are story extras. */
export type Wear = Partial<Outfit> & {
  hijab?: string; peci?: string; apron?: string; tie?: string; towel?: string; glasses?: boolean; beard?: string;
  skirt?: string; shorts?: boolean; hardhat?: string; strawhat?: boolean; cane?: boolean; bun?: boolean; pigtails?: boolean;
  /** drawn by roman.ts: tunic, cape, armor, helmet, crown, toga ... (see wardrobe.ts) */
  roman?: Record<string, any>;
};

const BUILD = { adult: { a: 118, torso: 1.1, legs: 1.4, tw: 0.8 }, stout: { a: 118, torso: 1.15, legs: 1.32, tw: 0.92 }, kid: { a: 112, torso: 0.85, legs: 1.0, tw: 0.72 } };

/** The measurements every drawing and hand position share. */
export const geometry = (o: Wear, seed = 1, facing = 0, sit = false) => {
  const stout = o.build === "stout" || !!o.roman?.stout;
  const Bd = BUILD[o.roman ? (stout ? "stout" : "adult") : o.build ?? "adult"];
  const H = headBlob(seed, o.roman ? 118 : Bd.a, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const torsoBot = sit ? 975 - 0.42 * HH : 975 - Bd.legs * HH;
  const chin = torsoBot - Bd.torso * HH, hc = chin - H.b, hipY = torsoBot - 0.12 * HH;
  const Ta = ((Bd.tw / 2) * W) / 1.06, tcx = 300 + 3 * u * facing;
  return { Bd, H, W, HH, u, torsoBot, chin, hc, hipY, Ta, tcx, crown: hc - H.b };
};
export type Geo = ReturnType<typeof geometry>;

/** Arm shapes by name. side: -1 = screen left, 1 = screen right. */
export const armShape = (g: Geo, side: 1 | -1, name: string): Arm => {
  const { HH, u, Ta, tcx, H, hc, chin, torsoBot } = g;
  const s: P2 = [tcx + side * 0.85 * Ta, chin + 0.12 * HH];
  const X = (k: number) => tcx + side * (Ta * 1.1 + k * u);
  const to = (e: P2, h: P2): Arm => [s, e, h];
  switch (name) {
    case "point": return to([X(28), s[1] - 0.02 * HH], [X(62), s[1] - 0.1 * HH]);
    case "up": return to([X(14), s[1] - 0.3 * HH], [X(22), s[1] - 0.75 * HH]);
    case "wave": return to([X(16), s[1] - 0.2 * HH], [X(34), s[1] - 0.62 * HH]);
    case "hip": return to([X(22), s[1] + 0.3 * HH], [tcx + side * Ta * 0.95, torsoBot - 0.3 * HH]);
    case "shrug": return to([X(12), s[1] + 0.34 * HH], [X(40), s[1] + 0.12 * HH]);
    case "cheek": return to([X(16), s[1] + 0.2 * HH], [300 + side * H.a * 0.62, hc + 0.75 * H.b]);
    case "face": return to([X(10), s[1] + 0.22 * HH], [300 + side * H.a * 0.2, hc - 0.1 * H.b]);
    case "present": return to([X(20), s[1] + 0.22 * HH], [X(52), s[1] + 0.02 * HH]);
    case "cover": return to([X(14), s[1] + 0.12 * HH], [300 + side * H.a * 0.8, hc + 0.2 * H.b]);
    case "offer": return to([X(4), s[1] + 0.42 * HH], [tcx + side * Ta * 0.45, s[1] + 0.34 * HH]);
    case "knee": return to([X(8), s[1] + 0.42 * HH], [300 + side * 40 * u, torsoBot + 0.08 * HH]);
    default: return to([X(4), s[1] + 0.48 * HH], [X(3), chin + 1.04 * HH]); // hang
  }
};
/** Items in front of the body need the arm drawn after the torso. */
export const isFront = (g: Geo, a: Arm) => Math.abs(a[2][0] - g.tcx) < g.Ta * 1.05;

export type DrawOpts = {
  expr: Expr | FaceSpec; blink?: number; facing?: -1 | 0 | 1; seed?: number; sit?: boolean; phase?: number; walking?: boolean;
  arms: [Arm, Arm]; tilt?: number; headTilt?: number; extras?: string[];
};

export const drawPerson = (p: Pen, o: Wear, opts: DrawOpts) => {
  const { expr, blink = 0, facing = 0, seed = 1, sit = false, walking = false, phase = 0, arms, tilt = 0, headTilt = 0, extras = [] } = opts;
  p.rot = null;
  const g = geometry(o, seed, facing, sit && !o.roman);
  const { H, W, HH, u, torsoBot, chin, hc, hipY, Ta, tcx } = g;
  const light = rad(-120), thick = thickAngle(light), ow = 5 * u, two = Math.PI * 2;

  if (o.roman) {
    const L = arms[0], R = arms[1];
    const idle = (a: Arm) => Math.abs(a[2][0] - tcx) < Ta * 1.6 && a[2][1] > chin + 0.8 * HH;
    romanFront(p, o.roman, {
      expr, blink, facing, seed, tilt, headTilt, step: walking ? phase || 0.001 : 0,
      L: o.roman.shield && idle(L) ? "shield" : L,
      R: (o.roman.spear || o.roman.scepter) && idle(R) ? "spear" : R,
    });
    drawExtras(p, g, extras);
    return;
  }

  const skin = o.skin ?? SKIN, jacket = o.jacket ?? "#4f7fb8", pants = o.pants ?? "#3b3f52", boots = o.boots ?? "#4a3426";
  const legCol = mix(pants, INK, 0.3), armCol = mix(jacket, INK, 0.28), legW = 5.8 * u;
  const skinLine = mul(skin, SH_SKIN);
  const foot = (x: number, y: number, side: number) => {
    const a: P2 = [x - side * 3 * u, y], b: P2 = [x + side * 13 * u, y + 0.5 * u];
    p.stroke([a, b], 7.5 * u + 3, INK);
    p.stroke([a, b], 7.5 * u, boots);
  };
  const limb = (pts: P2[], col: string) => { p.stroke(pts, legW + 3 * u, INK); p.stroke(pts, legW + u, col); };

  // hijab cloth that falls behind the head
  if (o.hijab) {
    const bp = blobPts(300, hc + 0.3 * H.b, { ...H, a: H.a * 1.16, b: H.b * 1.42, egg: 0.16, asym: 0, rot: 0 });
    p.shadedFill(bp, o.hijab, mul(o.hijab, SH_CLOTH), light, H.a * 1.2);
    p.inkRing(bp, ow, thick);
  }
  if (o.pigtails) for (const s of [-1, 1]) p.ell(300 + s * H.a * 1.05, hc + 0.1 * H.b, 0.24 * H.a, 0.36 * H.b, o.hair ?? "#2b211c", 3 * u);
  if (o.bun) p.ell(300, hc - H.b * 1.02, 0.3 * H.a, 0.26 * H.b, o.hair ?? "#e8e4dc", 3 * u);

  // legs
  const longRobe = !!o.dress;
  for (const side of [-1, 1] as const) {
    if (sit) {
      const h: P2 = [300 + side * 15 * u, hipY], k: P2 = [300 + side * 36 * u, hipY + 0.2 * HH], f: P2 = [300 + side * 42 * u, 967];
      limb(curve(h, k, f), o.shorts || o.skirt ? skinLine : legCol);
      if (o.shorts) limb([h, k], legCol);
      foot(f[0], f[1], side);
      continue;
    }
    const up = walking ? Math.max(0, Math.sin(two * (phase + (side > 0 ? 0.5 : 0)))) * 34 : 0;
    const hx = 300 + side * 15 * u, fx = 300 + side * 22 * u, fy = 975 - 4 * u - up;
    const k: P2 = [(hx + fx) / 2 + side * (1.5 * u + up * 0.16), (hipY + fy) / 2 - up * 0.08];
    const leg = curve([hx, hipY], k, [fx, fy]);
    limb(leg, o.shorts || o.skirt ? skinLine : legCol);
    if (o.shorts) limb(leg.slice(0, 6), legCol);
    foot(fx, fy, side);
  }

  p.rot = tilt ? [rad(tilt), 300, hipY] : null;
  const drawArm = (a: Arm) => {
    const line = curve(a[0], a[1], a[2]);
    p.stroke(line, 5.2 * u + 3 * u, INK);
    p.stroke(line, 5.2 * u + u, armCol);
    p.dot(a[2][0], a[2][1], 6.5 * u);
    p.dot(a[2][0], a[2][1], 5 * u, skin);
  };
  for (const a of arms) if (!isFront(g, a)) drawArm(a);

  // skirt, torso or long dress
  if (o.skirt) {
    const sk: P2[] = [[tcx - 0.85 * Ta, torsoBot - 0.2 * HH], [tcx + 0.85 * Ta, torsoBot - 0.2 * HH], [tcx + 1.2 * Ta, torsoBot + 0.42 * HH], [tcx - 1.2 * Ta, torsoBot + 0.42 * HH]];
    p.gradFill(sk, o.skirt, mul(o.skirt, SH_CLOTH), light);
    p.poly(sk, null, ow * 0.8);
  }
  if (longRobe) {
    const bottom = sit ? 975 - 0.12 * HH : 975 - 0.14 * HH;
    const dr: P2[] = [[tcx - 0.82 * Ta, torsoBot - 0.45 * HH], [tcx + 0.82 * Ta, torsoBot - 0.45 * HH], [tcx + 1.35 * Ta, bottom], [tcx - 1.35 * Ta, bottom]];
    p.gradFill(dr, o.dress!, mul(o.dress!, SH_CLOTH), light);
    p.poly(dr, null, ow * 0.8);
  }
  const T: Blob = { a: Ta, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: o.build === "stout" ? 0.17 : 0.12, asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tp = blobPts(tcx, torsoBot - T.b, T);
  p.gradFill(tp, jacket, mul(jacket, SH_CLOTH), light);
  p.clip(tp, () => {
    if (o.belt) p.band([[tcx - 1.4 * Ta, torsoBot - 0.2 * HH], [tcx + 1.4 * Ta, torsoBot - 0.2 * HH]], o.belt, 0.08 * HH, 1.5 * u);
    if (o.sash) p.band([[tcx - 1.3 * Ta, torsoBot - 0.32 * HH], [tcx + 1.3 * Ta, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
    if (o.buttons) for (let i = 0; i < 4; i++) p.dot(tcx, chin + (0.14 + i * 0.2) * HH, 2.4 * u, o.buttons);
    if (o.apron) p.poly([[tcx - 0.6 * Ta, chin + 0.28 * HH], [tcx + 0.6 * Ta, chin + 0.28 * HH], [tcx + 0.8 * Ta, torsoBot + 0.1 * HH], [tcx - 0.8 * Ta, torsoBot + 0.1 * HH]], o.apron, 1.8 * u);
    if (o.tie) p.poly([[tcx - 5 * u, chin], [tcx + 5 * u, chin], [tcx + 4 * u, chin + 0.08 * HH], [tcx + 9 * u, chin + 0.45 * HH], [tcx, chin + 0.55 * HH], [tcx - 9 * u, chin + 0.45 * HH], [tcx - 4 * u, chin + 0.08 * HH]], o.tie, 1.8 * u);
  });
  p.inkRing(tp, ow, thick);
  if (o.towel) p.band([[tcx - 0.55 * Ta, chin + 0.04 * HH], [tcx - 0.66 * Ta, chin + 0.62 * HH]], o.towel, 0.3 * Ta, 1.8 * u, "round");
  if (o.hijab) { // the part over the chest
    const dr: P2[] = [[300 - 0.55 * H.a, chin - 0.12 * HH], [300 + 0.55 * H.a, chin - 0.12 * HH], [tcx + 1.18 * Ta, chin + 0.36 * HH], [tcx, chin + 0.56 * HH], [tcx - 1.18 * Ta, chin + 0.36 * HH]];
    p.gradFill(dr, o.hijab, mul(o.hijab, SH_CLOTH), light);
    p.poly(dr, null, ow * 0.8);
  }

  // head
  const Ah = tilt + headTilt, [cpx, cpy] = rotAbout([300, chin], rad(tilt), [300, hipY]);
  p.rot = Ah ? [rad(Ah), 300, chin, cpx - 300, cpy - chin] : null;
  const faceH: Blob = o.hijab ? { ...H, a: H.a * 0.86, b: H.b * 0.86 } : H;
  const fy = o.hijab ? hc + 0.08 * H.b : hc;
  if (o.hijab) {
    const hood = blobPts(300, hc, { ...H, a: H.a * 1.1, b: H.b * 1.12 });
    p.shadedFill(hood, o.hijab, mul(o.hijab, SH_CLOTH), light, H.a * 1.1);
    p.inkRing(hood, ow, thick);
  }
  const hp = blobPts(300, fy, faceH);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, faceH.a);
  p.inkRing(hp, ow * (o.hijab ? 0.7 : 1), thick);
  if (o.hijab) p.stroke(ellPts(300, fy, faceH.a * 0.98, faceH.b * 0.98, 205, 335), 7 * u, mul(o.hijab, [0.8, 0.8, 0.82]));
  else if (o.peci || o.hardhat || o.strawhat) {
    if (o.hair) hatOn(p, { hat: "hair", hair: o.hair, jacket } as Outfit, hp, H, 300, hc, light, seed, facing, false);
  } else if (o.hat || o.cap) hatOn(p, o as Outfit, hp, H, 300, hc, light, seed, facing, false);
  else if (o.hair) hatOn(p, { hat: "hair", hair: o.hair, jacket } as Outfit, hp, H, 300, hc, light, seed, facing, false);

  const top = hc - H.b;
  if (o.peci) {
    const pc: P2[] = [[300 - 0.78 * H.a, hc - 0.55 * H.b], [300 - 0.6 * H.a, top - 0.28 * H.b], [300, top - 0.22 * H.b], [300 + 0.6 * H.a, top - 0.28 * H.b], [300 + 0.78 * H.a, hc - 0.55 * H.b], [300, hc - 0.66 * H.b]];
    p.shadedFill(pc, o.peci, mul(o.peci, [0.6, 0.6, 0.65]), light, H.a);
    p.poly(pc, null, ow * 0.85);
  }
  if (o.hardhat) {
    const dome = ellPts(300, hc - 0.5 * H.b, H.a * 0.98, H.b * 0.72, 180, 360);
    p.shadedFill(dome, o.hardhat, mul(o.hardhat, [0.7, 0.66, 0.6]), light, H.a);
    p.poly(dome, null, ow * 0.85);
    p.band([[300 - 1.14 * H.a, hc - 0.5 * H.b], [300 + 1.14 * H.a, hc - 0.5 * H.b]], o.hardhat, 8 * u, 2 * u, "round");
  }
  if (o.strawhat) {
    p.ell(300, hc - 0.6 * H.b, H.a * 1.5, H.b * 0.22, "#e3c06a", ow * 0.8);
    const dome = ellPts(300, hc - 0.62 * H.b, H.a * 0.8, H.b * 0.62, 180, 360);
    p.shadedFill(dome, "#e3c06a", "#b8934a", light, H.a);
    p.poly(dome, null, ow * 0.85);
    p.band([[300 - 0.78 * H.a, hc - 0.72 * H.b], [300 + 0.78 * H.a, hc - 0.72 * H.b]], "#c0353a", 5 * u, 1.2 * u);
  }
  if (o.beard) {
    const bd = blobPts(300, hc + 0.78 * H.b, { a: 0.55 * H.a, b: 0.42 * H.b, nTop: 2.4, nBot: 1.6, egg: -0.3, asym: 0, rot: 0, noise: 0.02, seed: seed + 4 });
    p.shadedFill(bd, o.beard, mul(o.beard, [0.85, 0.85, 0.9]), light, 0.55 * H.a);
    p.inkRing(bd, ow * 0.8, thick);
  }
  faceFront(p, 300, fy, W * (o.hijab ? 0.92 : 1), expr, facing, 0, lidOf(blink), !!(o.hat && o.hat !== "hair" && o.hat !== "cap") || !!o.hardhat, skin, o.beard ?? o.moustache, o.build === "stout");
  if (o.glasses) {
    const fx = 300 + 7 * u * facing;
    for (const s of [-1, 1]) p.ell(fx + s * 14 * u, fy, 12 * u, 11 * u, null, 3 * u);
    p.stroke([[fx - 3 * u, fy], [fx + 3 * u, fy]], 2.4 * u);
  }
  p.rot = null;
  for (const a of arms) if (isFront(g, a)) drawArm(a);
  if (o.cane) {
    const h = arms[1][2];
    p.band([[h[0] + 4 * u, h[1]], [h[0] + 10 * u, 970]], "#8a5a34", 3.6 * u, 1.4 * u, "round");
    p.dot(h[0], h[1], 6.5 * u);
    p.dot(h[0], h[1], 5 * u, skin);
  }
  drawExtras(p, g, extras);
};

const drawExtras = (p: Pen, g: Geo, extras: string[]) => {
  const { H, hc, u } = g;
  for (const e of extras) {
    if (e === "sweat") p.ell(300 + 0.85 * H.a, hc - 0.45 * H.b, 5 * u, 8 * u, "#9fd4ff", 2 * u);
    if (e === "tear") p.ell(300 - 0.34 * H.a, hc + 0.3 * H.b, 4 * u, 7 * u, "#9fd4ff", 2 * u);
    if (e === "vein") for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.stroke([[300 + 0.7 * H.a + dx * 3 * u, hc - 0.7 * H.b + dy * 3 * u], [300 + 0.7 * H.a + dx * 10 * u, hc - 0.7 * H.b + dy * 10 * u]], 3 * u, "#d2372f");
  }
};
