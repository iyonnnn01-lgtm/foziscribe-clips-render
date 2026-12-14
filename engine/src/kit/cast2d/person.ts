// Draws one character over its skeleton, fresh every frame. Design space: feet at y = 975, x = 300.
import { INK, drawFace, line, oval, type Ctx, type Face } from "./face";
import { BODY, view, type Size, type Skeleton, type V } from "./skeleton";

export type Hat =
  | "cap" | "hardhat" | "straw" | "peci" | "hijab" | "crown" | "chef" | "nurse" | "police" | "cowboy" | "pirate"
  | "wizard" | "turban" | "pharaoh" | "viking" | "knight" | "roman" | "ninja" | "beanie" | "tophat" | "bandana";
export type Hair = "short" | "bob" | "long" | "bun" | "pigtails" | "curly" | "spiky" | "none";
export type Item = "spear" | "shield" | "sword" | "staff" | "broom" | "wrench" | "book" | "flask" | "cane" | "scepter" | "ladle" | "pitchfork";

/** Everything a character wears. */
export type Wear = {
  size?: Size;
  body: string; // shirt / coat / robe colour
  legs?: string; // leg colour (default ink)
  skin?: string; // head colour (default white)
  shoes?: string;
  hair?: Hair; hairColor?: string;
  hat?: Hat; hatColor?: string; trim?: string;
  robe?: string; // long garment from the waist to the ankles
  skirt?: string; // to the knees
  cape?: string;
  apron?: string; tie?: string; towel?: string; sash?: string; belt?: string; buttons?: string;
  armor?: string; stripes?: string; lapels?: string; badge?: string;
  beard?: string; moustache?: string; glasses?: boolean; shades?: boolean;
  left?: Item; right?: Item; // carried in the screen-left / screen-right hand
  face?: Partial<Face>; // a resting face for this character
};

const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(k < 1 ? v * k : v + (255 - v) * (k - 1))));
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
};
const OL = 11; // outline width

/** Fill a path with a lit side and a shadow crescent, then ink it. */
const solid = (g: Ctx, path: () => void, col: string, box: [number, number, number], ink = OL) => {
  const [x, y, r] = box;
  const grad = g.createRadialGradient(x - r * 0.45, y - r * 0.55, r * 0.15, x - r * 0.2, y - r * 0.25, r * 1.75);
  grad.addColorStop(0, shade(col, 1.14));
  grad.addColorStop(0.58, col);
  grad.addColorStop(0.72, shade(col, 0.82));
  grad.addColorStop(1, shade(col, 0.66));
  g.beginPath(); path(); g.closePath();
  g.fillStyle = grad; g.fill();
  if (ink) { g.lineWidth = ink; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); }
};
const poly = (g: Ctx, pts: number[][], col: string, ink = OL) =>
  solid(g, () => pts.forEach((p, i) => g[i ? "lineTo" : "moveTo"](p[0], p[1])), col,
    [(Math.min(...pts.map((p) => p[0])) + Math.max(...pts.map((p) => p[0]))) / 2, (Math.min(...pts.map((p) => p[1])) + Math.max(...pts.map((p) => p[1]))) / 2,
      Math.max(30, (Math.max(...pts.map((p) => p[0])) - Math.min(...pts.map((p) => p[0]))) / 2)], ink);
const disc = (g: Ctx, x: number, y: number, a: number, b: number, col: string, ink = OL) =>
  solid(g, () => g.ellipse(x, y, a, b, 0, 0, Math.PI * 2), col, [x, y, Math.max(a, b)], ink);

export type Look = { bones?: boolean; face: Face; blink?: number; yaw: number; headYaw?: number; headPitch?: number; headRoll?: number };

export const drawPerson = (g: Ctx, o: Wear, sk: Skeleton, look: Look) => {
  const size = o.size ?? "adult", B = BODY[size], R = B.head;
  const yaw = look.yaw, c = Math.cos(yaw), s = Math.sin(yaw);
  // project a joint to the canvas: [x, y, depth]
  const P = (p: V): V => { const v = view(p, yaw); return [300 + v[0], 975 - v[1], v[2]]; };
  const pelvis = P(sk.pelvis), neck = P(sk.neck), head = P(sk.head);
  const back = c < -0.25;
  const legCol = o.legs ?? INK, skin = o.skin ?? "#ffffff";
  const width = B.width * Math.hypot(c, s * 0.72);
  const up = [neck[0] - pelvis[0], neck[1] - pelvis[1]];
  const spin = Math.atan2(up[0], -up[1]);
  const torsoH = Math.hypot(up[0], up[1]);

  const limb = (pts: V[], w: number, col: string) => {
    const xy = pts.map((p) => [p[0], p[1]]);
    const path = () => { g.beginPath(); g.moveTo(xy[0][0], xy[0][1]); g.quadraticCurveTo(2 * xy[1][0] - (xy[0][0] + xy[2][0]) / 2, 2 * xy[1][1] - (xy[0][1] + xy[2][1]) / 2, xy[2][0], xy[2][1]); };
    g.lineCap = "round";
    path(); g.lineWidth = w + 9; g.strokeStyle = INK; g.stroke();
    path(); g.lineWidth = w; g.strokeStyle = col; g.stroke();
  };

  const item = (kind: Item | undefined, hand: V) => {
    if (!kind) return;
    const [x, y] = hand;
    const stick = (top: number, bottom: number, col = "#8a5a34", w = 11) => limb([[x, y - top, 0], [x, y + (bottom - top) / 2, 0], [x, y + bottom, 0]], w, col);
    const floor = 972 - y;
    switch (kind) {
      case "spear": stick(R * 4.5, floor); poly(g, [[x, y - R * 4.5 - 70], [x + 20, y - R * 4.5 - 22], [x, y - R * 4.5 + 4], [x - 20, y - R * 4.5 - 22]], "#c9d2dd", 8); break;
      case "staff": stick(R * 2.1, floor); disc(g, x, y - R * 2.1 - 18, 22, 22, "#8fd0f5", 8); break;
      case "broom": stick(R * 1.35, floor - 60); poly(g, [[x - 16, 912], [x + 16, 912], [x + 40, 975], [x - 40, 975]], "#e3b85a", 8); break;
      case "pitchfork": stick(R * 1.95, floor); for (const d of [-26, 0, 26]) line(g, [[x + d, y - R * 1.95 - 55], [x + d, y - R * 1.95]], 9, "#9aa4ae"); line(g, [[x - 26, y - R * 1.95], [x + 26, y - R * 1.95]], 9, "#9aa4ae"); break;
      case "cane": stick(6, floor, "#8a5a34", 9); break;
      case "scepter": stick(R * 1.35, 40, "#e8b830", 11); disc(g, x, y - R * 1.35 - 18, 20, 20, "#e0353f", 8); break;
      case "ladle": stick(90, 10, "#c9d2dd", 9); disc(g, x, y - 100, 22, 15, "#c9d2dd", 8); break;
      case "wrench": stick(90, 30, "#aeb8c2", 15); g.lineCap = "round"; g.beginPath(); g.arc(x, y - 108, 24, -0.9, 4.0); g.lineWidth = 22; g.strokeStyle = INK; g.stroke(); g.lineWidth = 12; g.strokeStyle = "#aeb8c2"; g.stroke(); break;
      case "sword": stick(10, 36, "#8a5a34", 13); poly(g, [[x - 11, y - 14], [x + 11, y - 14], [x + 9, y - 150], [x, y - 174], [x - 9, y - 150]], "#dfe6ee", 8); line(g, [[x - 30, y - 14], [x + 30, y - 14]], 14); line(g, [[x - 28, y - 14], [x + 28, y - 14]], 7, "#e8b830"); break;
      case "book": poly(g, [[x - 36, y - 46], [x + 36, y - 46], [x + 36, y + 40], [x - 36, y + 40]], o.trim ?? "#b0402f", 9); line(g, [[x - 20, y - 46], [x - 20, y + 40]], 5); oval(g, x + 8, y - 4, 10, 10, "#e8b830", 4); break;
      case "flask": poly(g, [[x - 11, y - 62], [x + 11, y - 62], [x + 11, y - 30], [x + 36, y + 18], [x - 36, y + 18], [x - 11, y - 30]], "#dff4ff", 8); poly(g, [[x - 22, y - 8], [x + 22, y - 8], [x + 32, y + 14], [x - 32, y + 14]], "#57d16a", 0); oval(g, x + 4, y - 80, 6, 6, "#57d16a"); break;
      case "shield": poly(g, [[x - 58, y - 92], [x + 58, y - 92], [x + 54, y + 62], [x, y + 98], [x - 54, y + 62]], o.trim ?? "#c4303a"); line(g, [[x, y - 76], [x, y + 78]], 10, "#e8b830"); line(g, [[x - 44, y - 12], [x + 44, y - 12]], 10, "#e8b830"); disc(g, x, y - 12, 20, 20, "#e8b830", 8); break;
    }
  };

  const arm = (i: 0 | 1) => {
    const sh = P(sk.shoulders[i]), el = P(sk.elbows[i]), hd = P(sk.hands[i]);
    limb([sh, el, hd], size === "kid" ? 12 : 14, INK);
    const sleeve: V = [el[0] * 0.82 + sh[0] * 0.18, el[1] * 0.82 + sh[1] * 0.18, el[2]];
    limb([sh, [(sh[0] + sleeve[0]) / 2, (sh[1] + sleeve[1]) / 2, 0], sleeve], size === "stout" ? 34 : 25, o.armor ?? o.body);
    item(i ? o.right : o.left, hd);
    disc(g, hd[0], hd[1], 17, 17, o.skin ?? "#ffffff", 9);
  };

  const hairCol = o.hairColor ?? "#3a2a22", hatCol = o.hatColor ?? o.body;
  const hr = o.hair ?? "none";

  // ---- behind everything ----
  if (o.cape) poly(g, [[neck[0] - width * 0.42, neck[1] + 10], [neck[0] + width * 0.42, neck[1] + 10], [pelvis[0] + width * 0.8 - s * 40, 920], [pelvis[0] - width * 0.8 - s * 40, 920]], o.cape);
  const armFront = ([0, 1] as const).map((i) => P(sk.hands[i])[2] > -18);
  ([0, 1] as const).forEach((i) => { if (!armFront[i]) arm(i); });

  // ---- legs: far leg first ----
  const order = (P(sk.feet[0])[2] < P(sk.feet[1])[2] ? [0, 1] : [1, 0]) as (0 | 1)[];
  for (const i of order) {
    const hip = P(sk.hips[i]), knee = P(sk.knees[i]), foot = P(sk.feet[i]);
    limb([hip, knee, [foot[0], foot[1] - 8, 0]], size === "kid" ? 13 : 16, legCol);
    const dir = Math.abs(s) > 0.3 ? Math.sign(s) : i ? 1 : -1;
    oval(g, foot[0] + dir * 14, foot[1] - 9, 27 + Math.abs(s) * 6, 13, o.shoes ?? INK, 7);
  }

  // ---- garments hanging from the waist ----
  const waist = pelvis[1] - torsoH * 0.22;
  const hang = (col: string, hemY: number, flare: number) => {
    const kx = (P(sk.knees[0])[0] + P(sk.knees[1])[0]) / 2;
    poly(g, [[pelvis[0] - width * 0.4, waist], [pelvis[0] + width * 0.4, waist], [kx + width * flare, hemY], [kx - width * flare, hemY]], col);
  };
  const seated = sk.knees[0][2] > B.thigh * 0.6 && sk.pelvis[1] < B.hip * 0.8;
  if (o.robe) hang(o.robe, seated ? 950 : 945, 0.66);
  if (o.skirt) hang(o.skirt, P(sk.knees[0])[1] + (seated ? 34 : 4), 0.62);

  // ---- torso: a bean that leans and turns ----
  g.save();
  g.translate(pelvis[0], pelvis[1]);
  g.rotate(spin);
  const w = width / 2, h = torsoH;
  const bean = () => {
    g.moveTo(-w * 0.62, -h);
    g.bezierCurveTo(-w * 0.98, -h * 0.78, -w * 1.06, -h * 0.1, -w * 0.76, h * 0.08);
    g.quadraticCurveTo(0, h * 0.2, w * 0.76, h * 0.08);
    g.bezierCurveTo(w * 1.06, -h * 0.1, w * 0.98, -h * 0.78, w * 0.62, -h);
    g.quadraticCurveTo(0, -h * 1.1, -w * 0.62, -h);
  };
  solid(g, bean, o.body, [0, -h * 0.5, Math.max(w, h * 0.6)]);
  g.save();
  g.beginPath(); bean(); g.closePath(); g.clip();
  const mid = s * w * 0.6; // the front centre line
  const band = (y: number, t: number, col: string) => { g.fillStyle = col; g.fillRect(-w * 1.2, y, w * 2.4, t); line(g, [[-w * 1.2, y], [w * 1.2, y]], 6); line(g, [[-w * 1.2, y + t], [w * 1.2, y + t]], 6); };
  if (o.armor) { poly(g, [[-w * 1.2, -h * 1.1], [w * 1.2, -h * 1.1], [w * 1.2, -h * 0.22], [-w * 1.2, -h * 0.22]], o.armor, 7); for (const k of [0.74, 0.58, 0.42]) line(g, [[-w, -h * k], [mid, -h * k + 9], [w, -h * k]], 6); }
  if (o.stripes) { band(-h * 0.5, 17, o.stripes); band(-h * 0.24, 17, o.stripes); }
  if (!back) {
    if (o.lapels) { poly(g, [[mid - w * 0.34, -h * 1.05], [mid + w * 0.34, -h * 1.05], [mid, -h * 0.42]], o.lapels, 6); }
    if (o.tie) poly(g, [[mid - 8, -h * 0.98], [mid + 8, -h * 0.98], [mid + 6, -h * 0.86], [mid + 16, -h * 0.34], [mid, -h * 0.2], [mid - 16, -h * 0.34], [mid - 6, -h * 0.86]], o.tie, 6);
    if (o.buttons) for (const k of [0.66, 0.46, 0.26]) oval(g, mid, -h * k, 8, 8, o.buttons, 4);
    if (o.badge) poly(g, [[mid - w * 0.5, -h * 0.72], [mid - w * 0.26, -h * 0.72], [mid - w * 0.29, -h * 0.56], [mid - w * 0.38, -h * 0.5], [mid - w * 0.47, -h * 0.56]], o.badge, 5);
    if (o.apron) { line(g, [[mid - w * 0.44, -h * 0.62], [mid - w * 0.3, -h]], 9, o.apron); line(g, [[mid + w * 0.44, -h * 0.62], [mid + w * 0.3, -h]], 9, o.apron); poly(g, [[mid - w * 0.48, -h * 0.62], [mid + w * 0.48, -h * 0.62], [mid + w * 0.72, h * 0.3], [mid - w * 0.72, h * 0.3]], o.apron, 7); poly(g, [[mid - w * 0.24, -h * 0.3], [mid + w * 0.24, -h * 0.3], [mid + w * 0.2, -h * 0.08], [mid - w * 0.2, -h * 0.08]], o.apron, 5); }
  }
  if (o.sash) poly(g, [[-w * 0.9, -h * 0.98], [-w * 0.4, -h * 1.05], [w * 1.1, -h * 0.16], [w * 0.7, -h * 0.02]], o.sash, 6);
  if (o.belt) { band(-h * 0.2, 22, o.belt); if (!back) poly(g, [[mid - 16, -h * 0.22], [mid + 16, -h * 0.22], [mid + 16, -h * 0.22 + 27], [mid - 16, -h * 0.22 + 27]], "#e8b830", 5); }
  g.restore();
  if (o.towel && !back) limb([[-w * 0.5 + mid * 0.3, -h * 0.98, 0], [-w * 0.6 + mid * 0.3, -h * 0.7, 0], [-w * 0.5 + mid * 0.3, -h * 0.36, 0]], 22, o.towel);
  g.restore();

  // ---- head ----
  g.save();
  g.translate(head[0], head[1]);
  g.rotate((look.headRoll ?? 0) + spin * 0.5);
  const hy = (look.headYaw ?? 0) + yaw;
  const hfx = Math.sin(hy) * R * 0.42, hback = Math.cos(hy) < -0.25;
  const fy = (look.headPitch ?? 0) * R * 0.42;

  // behind the head
  if (o.hat === "hijab") solid(g, () => { g.moveTo(0, -R * 1.14); g.bezierCurveTo(R * 2.15, -R * 1.14, R * 1.28, R * 0.55, R * 1.2, R * 1.2); g.quadraticCurveTo(0, R * 1.62, -R * 1.2, R * 1.2); g.bezierCurveTo(-R * 1.28, R * 0.55, -R * 2.15, -R * 1.14, 0, -R * 1.14); }, hatCol, [0, 0, R * 1.2]);
  if (hr === "long" || hr === "bob") { const d = hr === "long" ? 1.32 : 0.78; solid(g, () => { g.moveTo(0, -R * 1.1); g.bezierCurveTo(R * 1.955, -R * 1.1, R * 1.18, R * 0.4, R * 1.12, R * d); g.quadraticCurveTo(R * 0.6, R * (d + 0.16), 0, R * d * 0.9); g.quadraticCurveTo(-R * 0.6, R * (d + 0.16), -R * 1.12, R * d); g.bezierCurveTo(-R * 1.18, R * 0.4, -R * 1.955, -R * 1.1, 0, -R * 1.1); }, hairCol, [0, 0, R]); }
  if (hr === "pigtails") for (const k of [-1, 1]) disc(g, k * R * 1.08 - hfx * 0.5, R * 0.2, R * 0.28, R * 0.42, hairCol);
  if (hr === "bun") disc(g, -hfx * 0.6, -R * 1.08, R * 0.34, R * 0.3, hairCol);
  if (hr === "curly") for (let i = 0; i < 13; i++) { const a = Math.PI * (0.88 + i * 0.104); disc(g, Math.cos(a) * R * 1.02, Math.sin(a) * R * 1.02, R * 0.25, R * 0.25, hairCol); }

  // the head itself
  disc(g, 0, 0, R * 1.02, R * 0.97, skin, OL + 1);
  if (o.hat === "ninja") solid(g, () => g.ellipse(0, 0, R * 1.04, R, 0, 0, Math.PI * 2), hatCol, [0, 0, R]);
  if (o.hat === "ninja" && !hback) poly(g, [[-R * 0.82 + hfx, -R * 0.24 + fy], [R * 0.82 + hfx, -R * 0.24 + fy], [R * 0.74 + hfx, R * 0.24 + fy], [-R * 0.74 + hfx, R * 0.24 + fy]], skin, 8);

  if (!hback) {
    const face: Face = o.hat === "ninja" ? { ...look.face, mouth: "tiny" } : look.face;
    g.save();
    if (o.hat === "ninja") { g.beginPath(); g.rect(-R, -R * 0.24 + fy, R * 2, R * 0.48); g.clip(); }
    drawFace(g, R, face, hfx, fy, 1 - Math.abs(Math.sin(hy)) * 0.2, look.blink ?? 0);
    g.restore();
    const ex = R * 0.34;
    if (o.beard) solid(g, () => { g.moveTo(hfx - R * 0.7, R * 0.3 + fy); g.quadraticCurveTo(hfx, R * 0.62 + fy, hfx + R * 0.7, R * 0.3 + fy); g.quadraticCurveTo(hfx + R * 0.56, R * 1.3, hfx, R * 1.952); g.quadraticCurveTo(hfx - R * 0.56, R * 1.3, hfx - R * 0.7, R * 0.3 + fy); }, o.beard, [hfx, R * 0.8, R * 0.7], 9);
    if (o.moustache) solid(g, () => { const y = R * 0.21 + fy; g.moveTo(hfx, y); g.quadraticCurveTo(hfx + R * 0.3, y - R * 0.13, hfx + R * 0.46, y + R * 0.1); g.quadraticCurveTo(hfx + R * 0.2, y + R * 0.17, hfx, y + R * 0.07); g.quadraticCurveTo(hfx - R * 0.2, y + R * 0.17, hfx - R * 0.46, y + R * 0.1); g.quadraticCurveTo(hfx - R * 0.3, y - R * 0.13, hfx, y); }, o.moustache, [hfx, R * 0.24, R * 0.4], 7);
    if (o.glasses) { for (const k of [-1, 1]) oval(g, hfx + k * ex, fy + R * 0.02, R * 0.23, R * 0.21, "rgba(200,230,255,0.22)", 8); line(g, [[hfx - R * 0.11, fy], [hfx + R * 0.11, fy]], 8); }
    if (o.shades) { for (const k of [-1, 1]) poly(g, [[hfx + k * ex - R * 0.27, fy - R * 0.12], [hfx + k * ex + R * 0.27, fy - R * 0.12], [hfx + k * ex + R * 0.21, fy + R * 0.14], [hfx + k * ex - R * 0.21, fy + R * 0.14]], "#2a2435", 7); line(g, [[hfx - R * 0.1, fy - R * 0.08], [hfx + R * 0.1, fy - R * 0.08]], 9); }
  }

  // hair over the head
  const coversHair = o.hat === "hijab" || o.hat === "ninja" || o.hat === "pharaoh" || o.hat === "knight";
  if (!coversHair && hr !== "none") {
    if (hback) disc(g, 0, -R * 0.04, R * 1.05, R, hairCol);
    else if (hr === "spiky") poly(g, [[-R * 1.05, -R * 0.1], [-R * 1.22, -R * 0.72], [-R * 0.78, -R * 0.74], [-R * 0.72, -R * 1.34], [-R * 0.26, -R * 1.02], [R * 0.08, -R * 1.955], [R * 0.34, -R * 1.02], [R * 0.82, -R * 1.28], [R * 0.82, -R * 0.74], [R * 1.22, -R * 0.66], [R * 1.05, -R * 0.1], [R * 0.6 + hfx * 0.5, -R * 0.6], [hfx, -R * 0.5], [-R * 0.6 + hfx * 0.5, -R * 0.62]], hairCol);
    else solid(g, () => { g.moveTo(-R * 1.03, R * 0.02); g.bezierCurveTo(-R * 1.16, -R * 1.34, R * 1.16, -R * 1.34, R * 1.03, R * 0.02); g.quadraticCurveTo(R * 0.86, -R * 0.42, R * 0.42 + hfx * 0.6, -R * 0.56); g.quadraticCurveTo(hfx * 0.8, -R * 0.36, -R * 0.34 + hfx * 0.6, -R * 0.62); g.quadraticCurveTo(-R * 0.86, -R * 0.46, -R * 1.03, R * 0.02); }, hairCol, [0, -R * 0.6, R]);
  }
  drawHat(g, o, R, hatCol, hfx * 0.45, hback);
  g.restore();

  ([0, 1] as const).forEach((i) => { if (armFront[i]) arm(i); });
  if (look.bones) drawBones(g, sk, P);
};

// The skeleton on top of the drawing, for checking poses.
const drawBones = (g: Ctx, sk: Skeleton, P: (p: V) => V) => {
  const chains: V[][] = [[sk.head, sk.neck, sk.chest, sk.pelvis], ...[0, 1].map((i) => [sk.chest, sk.shoulders[i], sk.elbows[i], sk.hands[i]]), ...[0, 1].map((i) => [sk.pelvis, sk.hips[i], sk.knees[i], sk.feet[i]])];
  for (const chain of chains) line(g, chain.map((p) => [P(p)[0], P(p)[1]]), 5, "#35d0ff");
  for (const p of chains.flat()) oval(g, P(p)[0], P(p)[1], 9, 9, "#ffd23f", 3);
};

const drawHat = (g: Ctx, o: Wear, R: number, col: string, x: number, back: boolean) => {
  const trim = o.trim ?? "#e8b830";
  const dome = (top: number, brimY: number, wide: number) =>
    solid(g, () => { g.moveTo(x - R * wide, R * brimY); g.bezierCurveTo(x - R * wide, R * top, x + R * wide, R * top, x + R * wide, R * brimY); g.quadraticCurveTo(x, R * (brimY - 0.16), x - R * wide, R * brimY); }, col, [x, R * -0.8, R]);
  const brim = (y: number, a: number, b: number, c = col) => disc(g, x, R * y, R * a, R * b, c);
  switch (o.hat) {
    case "hijab": // the frame round the face, then the cloth over the chest
      g.save(); g.beginPath(); g.ellipse(0, 0, R * 1.14, R * 1.11, 0, 0, Math.PI * 2);
      if (!back) g.ellipse(x * 1.4, R * 0.1, R * 0.82, R * 0.84, 0, 0, Math.PI * 2, true);
      g.fillStyle = col; g.fill("evenodd"); g.lineWidth = OL; g.strokeStyle = INK; g.stroke(); g.restore();
      poly(g, [[-R * 0.86, R * 0.82], [x, R * 1.04], [R * 0.86, R * 0.82], [R * 0.58, R * 1.36], [x * 0.6, R * 1.72], [-R * 0.58, R * 1.36]], col);
      break;
    case "cap": dome(-1.6, -0.5, 0.98); brim(-0.52, back ? 0.4 : 0.66, 0.11); oval(g, x, -R * 1.24, R * 0.09, R * 0.07, trim, 6); break;
    case "hardhat": dome(-1.75, -0.52, 1.0); brim(-0.52, 1.24, 0.13); line(g, [[x, -R * 1.955], [x, -R * 0.7]], R * 0.14, shade(col, 1.25)); break;
    case "straw": brim(-0.62, 1.55, 0.26, "#e8c468"); col = "#e8c468"; dome(-1.68, -0.64, 0.82); line(g, [[x - R * 0.78, -R * 0.76], [x, -R * 0.86], [x + R * 0.78, -R * 0.76]], R * 0.13, trim); break;
    case "peci": poly(g, [[x - R * 0.8, -R * 0.5], [x - R * 0.66, -R * 1.32], [x, -R * 1.22], [x + R * 0.66, -R * 1.32], [x + R * 0.8, -R * 0.5], [x, -R * 0.66]], col); break;
    case "crown": poly(g, [[x - R * 0.82, -R * 0.55], [x - R * 0.95, -R * 2.1], [x - R * 0.46, -R * 1.08], [x - R * 0.24, -R * 1.62], [x, -R * 1.14], [x + R * 0.24, -R * 1.62], [x + R * 0.46, -R * 1.08], [x + R * 0.95, -R * 2.1], [x + R * 0.82, -R * 0.55], [x, -R * 0.74]], "#f2bf2f"); for (const [k, cl] of [[-0.45, "#3b7fd6"], [0, "#e0353f"], [0.45, "#38b26a"]] as const) oval(g, x + R * k, -R * 0.86, R * 0.1, R * 0.1, cl, 5); break;
    case "chef": for (const [dx, dy, r] of [[-0.55, -1.38, 0.44], [0.55, -1.38, 0.44], [0, -1.62, 0.54]]) disc(g, x + R * dx, R * dy, R * r, R * r, "#ffffff"); poly(g, [[x - R * 0.74, -R * 0.56], [x - R * 0.74, -R * 1.24], [x + R * 0.74, -R * 1.24], [x + R * 0.74, -R * 0.56], [x, -R * 0.72]], "#ffffff"); break;
    case "nurse": poly(g, [[x - R * 0.7, -R * 0.68], [x - R * 0.58, -R * 1.3], [x + R * 0.58, -R * 1.3], [x + R * 0.7, -R * 0.68], [x, -R * 0.82]], "#ffffff"); line(g, [[x, -R * 1.18], [x, -R * 0.92]], R * 0.09, "#e0353f"); line(g, [[x - R * 0.13, -R * 1.05], [x + R * 0.13, -R * 1.05]], R * 0.09, "#e0353f"); break;
    case "police": poly(g, [[x - R * 1.04, -R * 1.28], [x, -R * 2.16], [x + R * 1.04, -R * 1.28], [x + R * 0.82, -R * 0.66], [x - R * 0.82, -R * 0.66]], col); brim(-0.6, 0.92, 0.12, "#22202a"); disc(g, x, -R * 1.02, R * 0.16, R * 0.18, trim, 7); break;
    case "cowboy": dome(-1.95, -0.66, 0.74); solid(g, () => { g.moveTo(x - R * 1.6, -R * 0.94); g.quadraticCurveTo(x, -R * 0.24, x + R * 1.6, -R * 0.94); g.quadraticCurveTo(x, -R * 0.66, x - R * 1.6, -R * 0.94); }, col, [x, -R * 0.7, R]); line(g, [[x - R * 0.68, -R * 0.82], [x, -R * 0.9], [x + R * 0.68, -R * 0.82]], R * 0.13, trim); break;
    case "tophat": brim(-0.64, 1.18, 0.16); poly(g, [[x - R * 0.66, -R * 0.68], [x - R * 0.74, -R * 1.85], [x + R * 0.74, -R * 1.85], [x + R * 0.66, -R * 0.68]], col); line(g, [[x - R * 0.66, -R * 0.86], [x + R * 0.66, -R * 0.86]], R * 0.17, trim); break;
    case "pirate": solid(g, () => { g.moveTo(x - R * 1.955, -R * 0.66); g.bezierCurveTo(x - R * 0.8, -R * 1.85, x + R * 0.8, -R * 1.85, x + R * 1.955, -R * 0.66); g.quadraticCurveTo(x, -R * 0.94, x - R * 1.955, -R * 0.66); }, col, [x, -R, R]); oval(g, x, -R * 1.2, R * 0.18, R * 0.17, "#fff", 5); oval(g, x - R * 0.07, -R * 1.22, R * 0.035, R * 0.04, INK); oval(g, x + R * 0.07, -R * 1.22, R * 0.035, R * 0.04, INK); break;
    case "wizard": brim(-0.66, 1.34, 0.19); poly(g, [[x - R * 0.82, -R * 0.7], [x - R * 0.18, -R * 1.9], [x + R * 0.7, -R * 4.58], [x + R * 0.36, -R * 1.7], [x + R * 0.82, -R * 0.7], [x, -R * 0.82]], col); line(g, [[x - R * 0.74, -R * 0.86], [x, -R * 0.98], [x + R * 0.74, -R * 0.86]], R * 0.14, trim); break;
    case "turban": dome(-2.0, -0.46, 1.1); line(g, [[x - R * 1.0, -R * 0.82], [x, -R * 1.02], [x + R * 0.9, -R * 1.2]], 9); line(g, [[x - R * 0.86, -R * 1.16], [x, -R * 1.02], [x + R * 1.0, -R * 0.74]], 9); disc(g, x, -R * 1.02, R * 0.15, R * 0.18, "#e0353f", 7); break;
    case "pharaoh": for (const k of [-1, 1]) { poly(g, [[x + k * R * 0.5, -R * 0.92], [x + k * R * 1.32, -R * 0.2], [x + k * R * 1.28, R * 1.05], [x + k * R * 0.86, R * 1.05], [x + k * R * 0.9, -R * 0.3]], "#f2bf2f"); for (const y of [0.1, 0.45, 0.8]) line(g, [[x + k * R * 0.94, R * y], [x + k * R * 1.24, R * y]], 12, "#2a62a8"); } col = "#f2bf2f"; dome(-1.62, -0.5, 1.04); for (const k of [-0.5, 0, 0.5]) line(g, [[x + R * k * 0.8, -R * 1.28], [x + R * k, -R * 0.66]], 12, "#2a62a8"); break;
    case "viking": for (const k of [-1, 1]) solid(g, () => { g.moveTo(x + k * R * 0.78, -R * 0.9); g.quadraticCurveTo(x + k * R * 1.6, -R * 0.96, x + k * R * 2.1, -R * 1.7); g.quadraticCurveTo(x + k * R * 1.2, -R * 1.2, x + k * R * 0.66, -R * 1.18); }, "#f4ead2", [x + k * R, -R * 1.2, R * 0.5], 9); col = "#aeb8c2"; dome(-1.66, -0.5, 1.0); line(g, [[x - R, -R * 0.56], [x, -R * 0.7], [x + R, -R * 0.56]], R * 0.14, trim); break;
    case "knight": col = "#c3ccd6"; dome(-1.66, -0.46, 1.08); for (const k of [-1, 1]) poly(g, [[k * R * 1.08, -R * 0.5], [k * R * 0.76, -R * 0.54], [k * R * 0.72, R * 0.62], [k * R * 1.02, R * 0.5]], col); line(g, [[x, -R * 1.28], [x, -R * 0.66]], R * 0.1, "#8d99a6"); disc(g, x + R * 0.1, -R * 1.952, R * 0.4, R * 0.2, o.trim ?? "#c4303a"); break;
    case "roman": col = o.hatColor ?? "#c3ccd6"; solid(g, () => { g.moveTo(x - R * 1.16, -R * 1.06); g.bezierCurveTo(x - R * 1.2, -R * 2.3, x + R * 1.2, -R * 2.3, x + R * 1.16, -R * 1.06); g.quadraticCurveTo(x, -R * 1.62, x - R * 1.16, -R * 1.06); }, o.trim ?? "#c4303a", [x, -R * 1.6, R]); for (const k of [-0.8, -0.4, 0, 0.4, 0.8]) line(g, [[x + R * k * 0.62, -R * 2.1 + Math.abs(k) * R * 0.14], [x + R * k * 0.98, -R * 1.92 + Math.abs(k) * R * 0.3]], 6); dome(-1.6, -0.48, 1.04); line(g, [[x - R * 1.0, -R * 0.56], [x, -R * 0.72], [x + R * 1.0, -R * 0.56]], R * 0.12, "#e8b830"); for (const k of [-1, 1]) poly(g, [[k * R * 1.06, -R * 0.52], [k * R * 0.8, -R * 0.56], [k * R * 0.78, R * 0.26], [k * R * 1.0, R * 0.16]], col); break;
    case "beanie": dome(-1.78, -0.46, 1.02); line(g, [[x - R * 0.98, -R * 0.56], [x, -R * 0.74], [x + R * 0.98, -R * 0.56]], R * 0.2, trim); disc(g, x, -R * 1.952, R * 0.2, R * 0.2, trim); break;
    case "bandana": dome(-1.58, -0.46, 1.03); for (const [dx, dy] of [[-0.5, -0.82], [0.05, -1.05], [0.52, -0.8]]) oval(g, x + R * dx, R * dy, 8, 8, "#fff"); disc(g, x + R * 1.04, -R * 0.56, R * 0.16, R * 0.14, col, 8); break;
  }
};
