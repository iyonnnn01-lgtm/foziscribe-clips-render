import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { CameraRig } from "./kit/Camera";
import { Character } from "./kit/Character";
import { Place } from "./kit/Place";

// Top: one character turned through 180 degrees. Bottom: walk, sit and bend, with the skeleton shown.
export const RigTest: React.FC<{ bones: boolean }> = ({ bones }) => {
  const { width, height } = useVideoConfig();
  const cam = { pos: [0, 2.6, 13] as [number, number, number], look: [0, 1.9, 0] as [number, number, number], fov: 32 };
  return (
    <AbsoluteFill style={{ backgroundColor: "#bfe3ff" }}>
      <ThreeCanvas width={width} height={height}>
        <CameraRig from={cam} to={cam} end={1} />
        <Place name="museum" />
        {[0, 0.65, 1.55, 2.4, 3.14].map((yaw, i) => (
          <Character key={i} who="bapakBakso" position={[(i - 2) * 1.8, 2.3, -0.5]} facing={yaw} startFace="smile" alive={false} bones={bones} />
        ))}
        <Character who="adult" position={[-3.4, 0, 1]} walk={{ from: [-4.4, 1], to: [-1.4, 1], start: 0, end: 60 }} alive={false} bones={bones} />
        <Character who="kid" position={[-0.6, 0, 1]} facing={-1.2} poses={[{ at: 0, value: "sit" }]} startFace="happy" alive={false} bones={bones} />
        <Character who="woman" position={[1.4, 0, 1]} facing={1.55} poses={[{ at: 0, value: "offer" }]} startFace="smile" alive={false} bones={bones} />
        <Character who="farmer" position={[3.4, 0, 1]} facing={0.5} poses={[{ at: 0, value: "cower" }]} startFace="scared" alive={false} bones={bones} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
