import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { CameraRig } from "./kit/Camera";
import { Character, type CharacterProps } from "./kit/Character";
import { Place } from "./kit/Place";
import { Rich } from "./kit/Rich";

// Close-up of expressions, one character per face.
export const FaceTest: React.FC<{ faces: string; who: string; rich: boolean; real?: boolean }> = ({ faces, who, rich, real = false }) => {
  const { width, height } = useVideoConfig();
  const list = faces.split(",");
  const cam = { pos: [0, 2.35, 3.6] as [number, number, number], look: [0, 2.3, 0] as [number, number, number], fov: 28 };
  return (
    <AbsoluteFill style={{ backgroundColor: "#bfe3ff" }}>
      <ThreeCanvas width={width} height={height}>
        <CameraRig from={cam} to={cam} end={1} />
        <Place name="museum" />
        {list.map((f, i) => (
          <Character key={i} who={who as CharacterProps["who"]} position={[(i - (list.length - 1) / 2) * 0.85, 0, 0.5]} startFace={f as "smile"} alive={false} />
        ))}
        {rich && <Rich place="museum" look={real ? "real" : "cartoon"} />}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
