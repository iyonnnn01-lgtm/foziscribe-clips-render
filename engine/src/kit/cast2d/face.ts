// Faces: big, clear expressions that read on a phone. Drawn on a head of radius R centred at 0,0.
export const INK = "#241a2b";
export type Ctx = CanvasRenderingContext2D;
export type Eye = "dot" | "wide" | "happy" | "closed" | "squeeze" | "half" | "shiny" | "heart" | "star" | "x" | "spiral" | "money" | "wink";
export type Mouth = "smile" | "smirk" | "flat" | "frown" | "wavy" | "o" | "laugh" | "grin" | "grit" | "shark" | "tongue" | "kiss" | "tiny";
export type Face = { eyes: Eye; mouth: Mouth; brows?: "flat" | "up" | "down" | "worried" | "one" | "none"; extras?: string[] };

export const line = (g: Ctx, pts: number[][], w: number, col = INK) => {
  g.strokeStyle = col; g.lineWidth = w; g.lineCap = "round"; g.lineJoin = "round";
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  if (pts.length === 3) g.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]);
  else for (const p of pts.slice(1)) g.lineTo(p[0], p[1]);
  g.stroke();
};
export const oval = (g: Ctx, x: number, y: number, a: number, b: number, fill: string | null, ink = 0) => {
  g.beginPath(); g.ellipse(x, y, Math.max(0.1, a), Math.max(0.1, b), 0, 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (ink) { g.lineWidth = ink; g.strokeStyle = INK; g.stroke(); }
};
const shape = (g: Ctx, path: () => void, fill: string, ink: number) => {
  g.beginPath(); path(); g.closePath(); g.fillStyle = fill; g.fill();
  if (ink) { g.lineWidth = ink; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); }
};
const heart = (g: Ctx, x: number, y: number, r: number) =>
  shape(g, () => { g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.6, y - r * 0.1, x - r * 0.8, y - r * 1.3, x, y - r * 0.4); g.bezierCurveTo(x + r * 0.8, y - r * 1.3, x + r * 1.6, y - r * 0.1, x, y + r); }, "#ef4d6a", r * 0.22);
const star = (g: Ctx, x: number, y: number, r: number, fill = "#ffd23f") =>
  shape(g, () => { for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, k = i % 2 ? r * 0.45 : r; g[i ? "lineTo" : "moveTo"](x + Math.cos(a) * k, y + Math.sin(a) * k); } }, fill, r * 0.2);

const eye = (g: Ctx, x: number, y: number, R: number, kind: Eye, s: number) => {
  const r = R * 0.095, w = R * 0.052;
  switch (kind) {
    case "wide": oval(g, x, y, r * 1.75, r * 1.9, "#fff", w * 0.9); oval(g, x, y, r * 0.55, r * 0.6, INK); break;
    case "happy": line(g, [[x - r * 1.3, y + r * 0.5], [x, y - r * 1.5], [x + r * 1.3, y + r * 0.5]], w * 1.15); break;
    case "closed": line(g, [[x - r * 1.3, y - r * 0.2], [x, y + r * 0.9], [x + r * 1.3, y - r * 0.2]], w); break;
    case "squeeze": line(g, [[x + s * r * 1.2, y - r], [x - s * r * 0.9, y], [x + s * r * 1.2, y + r]], w * 1.15); break;
    case "half": g.save(); g.beginPath(); g.rect(x - r * 2, y - r * 0.1, r * 4, r * 3); g.clip(); oval(g, x, y, r, r * 1.25, INK); g.restore(); line(g, [[x - r * 1.5, y - r * 0.15], [x + r * 1.5, y - r * 0.15]], w); break;
    case "shiny": oval(g, x, y, r * 1.6, r * 1.85, INK); oval(g, x - r * 0.5, y - r * 0.7, r * 0.55, r * 0.6, "#fff"); oval(g, x + r * 0.55, y + r * 0.65, r * 0.28, r * 0.3, "#fff"); break;
    case "heart": heart(g, x, y, r * 1.7); break;
    case "star": star(g, x, y, r * 2); break;
    case "x": line(g, [[x - r, y - r], [x + r, y + r]], w); line(g, [[x - r, y + r], [x + r, y - r]], w); break;
    case "spiral": { g.beginPath(); for (let a = 0; a < 13; a += 0.3) { const k = (a / 13) * r * 1.9; g[a ? "lineTo" : "moveTo"](x + Math.cos(a) * k, y + Math.sin(a) * k); } g.lineWidth = w * 0.7; g.strokeStyle = INK; g.stroke(); break; }
    case "money": oval(g, x, y, r * 1.75, r * 1.9, "#fff", w * 0.9); g.fillStyle = "#2f9e56"; g.font = `bold ${r * 3}px sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("$", x, y + r * 0.2); break;
    case "wink": if (s < 0) oval(g, x, y, r, r * 1.3, INK); else line(g, [[x + r * 1.2, y - r], [x - r * 0.9, y], [x + r * 1.2, y + r]], w); break;
    default: oval(g, x, y, r * 0.95, r * 1.3, INK);
  }
};

const mouth = (g: Ctx, y: number, R: number, kind: Mouth) => {
  const u = R / 100, w = R * 0.052;
  const teeth = (top: number, wide: number, deep: number) => {
    const p = () => { g.moveTo(-wide, top); g.quadraticCurveTo(0, top + 6 * u, wide, top); g.quadraticCurveTo(wide * 0.75, top + deep, 0, top + deep); g.quadraticCurveTo(-wide * 0.75, top + deep, -wide, top); };
    shape(g, p, "#fff", 0);
    g.save(); g.beginPath(); p(); g.clip();
    line(g, [[-wide, top + deep * 0.5], [wide, top + deep * 0.5]], w * 0.45);
    for (let x = -wide * 0.66; x <= wide * 0.67; x += wide * 0.33) line(g, [[x, top], [x, top + deep]], w * 0.45);
    g.restore();
    g.beginPath(); p(); g.closePath(); g.lineWidth = w; g.strokeStyle = INK; g.stroke();
  };
  switch (kind) {
    case "smile": line(g, [[-17 * u, y - 3 * u], [0, y + 15 * u], [17 * u, y - 3 * u]], w); break;
    case "smirk": line(g, [[-14 * u, y + 6 * u], [8 * u, y + 11 * u], [22 * u, y - 7 * u]], w); break;
    case "flat": line(g, [[-14 * u, y + 2 * u], [14 * u, y + 2 * u]], w); break;
    case "tiny": line(g, [[-8 * u, y], [0, y + 6 * u], [8 * u, y]], w); break;
    case "frown": line(g, [[-17 * u, y + 11 * u], [0, y - 8 * u], [17 * u, y + 11 * u]], w); break;
    case "wavy": line(g, [[-22 * u, y + 6 * u], [-11 * u, y - 3 * u], [0, y + 6 * u], [11 * u, y - 3 * u], [22 * u, y + 6 * u]], w); break;
    case "o": oval(g, 0, y + 10 * u, 13 * u, 19 * u, "#5c1a28", w); oval(g, 0, y + 21 * u, 8 * u, 5 * u, "#ef6f7f"); break;
    case "laugh": {
      const p = () => { g.moveTo(-34 * u, y - 6 * u); g.quadraticCurveTo(0, y + 3 * u, 34 * u, y - 6 * u); g.quadraticCurveTo(28 * u, y + 40 * u, 0, y + 40 * u); g.quadraticCurveTo(-28 * u, y + 40 * u, -34 * u, y - 6 * u); };
      shape(g, p, "#5c1a28", 0);
      g.save(); g.beginPath(); p(); g.clip(); g.fillStyle = "#fff"; g.fillRect(-40 * u, y - 10 * u, 80 * u, 15 * u); oval(g, 0, y + 38 * u, 20 * u, 14 * u, "#ef6f7f"); g.restore();
      g.beginPath(); p(); g.closePath(); g.lineWidth = w; g.strokeStyle = INK; g.stroke(); break;
    }
    case "grin": teeth(y - 7 * u, 36 * u, 30 * u); break;
    case "grit": teeth(y - 4 * u, 27 * u, 22 * u); break;
    case "shark": {
      const p = () => { g.moveTo(-38 * u, y - 10 * u); g.quadraticCurveTo(0, y + 2 * u, 38 * u, y - 10 * u); g.quadraticCurveTo(26 * u, y + 34 * u, 0, y + 34 * u); g.quadraticCurveTo(-26 * u, y + 34 * u, -38 * u, y - 10 * u); };
      shape(g, p, "#5c1a28", 0);
      g.save(); g.beginPath(); p(); g.clip(); for (let x = -36; x < 36; x += 12) shape(g, () => { g.moveTo(x * u, y - 12 * u); g.lineTo((x + 6) * u, y + 9 * u); g.lineTo((x + 12) * u, y - 12 * u); }, "#fff", 0); g.restore();
      g.beginPath(); p(); g.closePath(); g.lineWidth = w; g.strokeStyle = INK; g.stroke(); break;
    }
    case "tongue": line(g, [[-20 * u, y], [0, y + 14 * u], [20 * u, y]], w); shape(g, () => { g.moveTo(-2 * u, y + 7 * u); g.quadraticCurveTo(0, y + 30 * u, 14 * u, y + 24 * u); g.quadraticCurveTo(19 * u, y + 14 * u, 15 * u, y + 4 * u); }, "#ef6f7f", w * 0.8); break;
    case "kiss": heart(g, 0, y + 6 * u, 11 * u); break;
  }
};

/** fx/fy shift the features as the head turns and nods; squeeze narrows them in 3/4 view. */
export const drawFace = (g: Ctx, R: number, f: Face, fx: number, fy: number, squeeze: number, blink: number) => {
  g.save();
  g.translate(fx, fy);
  g.scale(squeeze, 1);
  const ex = R * 0.34, ey = R * 0.02, ex2 = f.extras ?? [];
  if (ex2.includes("blush")) for (const s of [-1, 1]) oval(g, s * R * 0.55, ey + R * 0.27, R * 0.14, R * 0.085, "rgba(240,110,135,0.55)");
  const kind: Eye = blink > 0.5 && (f.eyes === "dot" || f.eyes === "wide" || f.eyes === "shiny") ? "closed" : f.eyes;
  for (const s of [-1, 1]) eye(g, s * ex, ey, R, kind, s);
  const b = f.brows ?? "flat", by = ey - R * 0.27, w = R * 0.062;
  if (b !== "none") for (const s of [-1, 1]) {
    // [outer height, inner height] in head radii
    const [o, i] = b === "up" ? [-0.08, -0.1] : b === "down" ? [-0.07, 0.07] : b === "worried" ? [0.03, -0.1] : b === "one" ? (s > 0 ? [-0.15, -0.11] : [0, 0]) : [0, 0];
    line(g, [[s * (ex + R * 0.14), by + o * R], [s * (ex - R * 0.11), by + i * R]], w);
  }
  mouth(g, R * 0.31, R, f.mouth);
  if (ex2.includes("tear")) for (const s of [-1, 1]) { g.fillStyle = "#8fd0f5"; g.beginPath(); g.moveTo(s * ex - R * 0.07, ey + R * 0.14); g.lineTo(s * ex + R * 0.07, ey + R * 0.14); g.lineTo(s * ex + s * R * 0.12, ey + R * 0.66); g.lineTo(s * ex + s * R * 0.01, ey + R * 0.66); g.fill(); }
  g.restore();
  if (ex2.includes("sweat")) { const x = R * 0.82, y = -R * 0.42; shape(g, () => { g.moveTo(x, y - R * 0.2); g.quadraticCurveTo(x + R * 0.15, y + R * 0.05, x, y + R * 0.1); g.quadraticCurveTo(x - R * 0.15, y + R * 0.05, x, y - R * 0.2); }, "#8fd0f5", R * 0.035); }
  if (ex2.includes("vein")) for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) line(g, [[R * 0.68 + a * R * 0.03, -R * 0.62 + c * R * 0.13], [R * 0.68 + a * R * 0.03, -R * 0.62 + c * R * 0.03], [R * 0.68 + a * R * 0.13, -R * 0.62 + c * R * 0.03]], R * 0.045, "#e0353f");
  if (ex2.includes("sparkle")) { star(g, R * 1.0, -R * 0.75, R * 0.12); star(g, -R * 1.05, -R * 0.2, R * 0.08); }
  if (ex2.includes("zzz")) { g.fillStyle = "#cfe3ff"; g.font = `bold ${R * 0.3}px sans-serif`; g.fillText("z", R * 0.95, -R * 0.55); g.fillText("Z", R * 1.12, -R * 0.82); }
};
