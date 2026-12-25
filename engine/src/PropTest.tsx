import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { CameraRig } from "./kit/Camera";
import { Place } from "./kit/Place";
import { Prop } from "./kit/Prop";
import { Rich } from "./kit/Rich";

// Shows downloaded props side by side: npx remotion still PropTest out.png --props='{"srcs":["props/a.glb"]}'
export const PropTest: React.FC<{ srcs?: string[] }> = ({ srcs = [] }) => {
  const { width, height } = useVideoConfig();
  const cam = { pos: [0, 2.2, 8] as [number, number, number], look: [0, 0.8, 0] as [number, number, number], fov: 32 };
  return (
    <AbsoluteFill style={{ backgroundColor: "#bfe3ff" }}>
      <ThreeCanvas width={width} height={height}>
        <CameraRig from={cam} to={cam} end={1} />
        <Place name="museum" />
        {srcs.map((s, i) => (
          <Prop key={s} src={s} height={1.1} position={[(i - (srcs.length - 1) / 2) * 2.1, 0, 0.8]} rotation={[0, 0.5, 0]} />
        ))}
        <Rich place="museum" />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
