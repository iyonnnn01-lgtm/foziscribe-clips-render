import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { CameraRig } from "./kit/Camera";
import { Character } from "./kit/Character";
import { Place } from "./kit/Place";

// Line-up of the Indonesian cast members.
export const CastTest: React.FC = () => {
  const { width, height } = useVideoConfig();
  const who = ["ibuHijab", "bapakBakso", "siswaSD", "siswiSD"] as const;
  const names = ["Ibu berhijab", "Bapak bakso", "Siswa SD", "Siswi SD"];
  return (
    <AbsoluteFill style={{ backgroundColor: "#bfe3ff" }}>
      <ThreeCanvas width={width} height={height}>
        <CameraRig from={{ pos: [0, 1.6, 8], look: [0, 1.15, 0], fov: 30 }} to={{ pos: [0, 1.6, 8], look: [0, 1.15, 0], fov: 30 }} end={1} />
        <Place name="museum" />
        {who.map((w, i) => (
          <Character key={w} who={w} position={[-2.25 + i * 1.5, 0, 0.6]} startFace="smile" alive={false} />
        ))}
      </ThreeCanvas>
      <div style={{ position: "absolute", bottom: 30, width: "100%", display: "flex", justifyContent: "space-around", font: "bold 34px sans-serif", color: "#fff", textShadow: "0 2px 6px #000" }}>
        {names.map((n) => <span key={n}>{n}</span>)}
      </div>
    </AbsoluteFill>
  );
};
