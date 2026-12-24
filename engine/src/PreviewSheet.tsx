import { AbsoluteFill, Img, staticFile } from "remotion";

// Used by scripts/preview.mjs: lays small pictures of a short out in a grid, each with its frame number.
export type SheetProps = { files: string[]; labels: string[]; cols: number; w: number; h: number };
export const sheetSize = (p: SheetProps) => ({ width: p.cols * (p.w + 8) + 8, height: Math.ceil(p.files.length / p.cols) * (p.h + 34) + 8 });

export const PreviewSheet: React.FC<SheetProps> = ({ files, labels, cols, w, h }) => (
  <AbsoluteFill style={{ background: "#14141c", fontFamily: "sans-serif" }}>
    {files.map((f, i) => (
      <div key={f} style={{ position: "absolute", left: 8 + (i % cols) * (w + 8), top: 8 + Math.floor(i / cols) * (h + 34), width: w }}>
        <Img src={staticFile(f)} style={{ width: w, height: h, display: "block" }} />
        <div style={{ color: "#fff", fontSize: 20, height: 26, lineHeight: "26px" }}>{labels[i]}</div>
      </div>
    ))}
  </AbsoluteFill>
);
