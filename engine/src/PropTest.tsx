import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { CameraRig } from "./kit/Camera";
import { Character } from "./kit/Character";
import { Place } from "./kit/Place";
import { Prop } from "./kit/Prop";
import { Rich } from "./kit/Rich";

export const PropTest: React.FC<{ rich: boolean }> = ({ rich }) => {
  const { width, height } = useVideoConfig();
  const cam = { pos: [0, 1.7, 7.5] as [number, number, number], look: [0, 1.1, 0] as [number, number, number], fov: 30 };
  return (
    <AbsoluteFill style={{ backgroundColor: "#bfe3ff" }}>
      <ThreeCanvas width={width} height={height}>
        <CameraRig from={cam} to={cam} end={1} />
        <Place name="museum" />
        <Prop src="props/lantern.glb" height={0.9} position={[-1.4, 0, 0.9]} rotation={[0, 0.5, 0]} />
        <Prop src="props/lantern.glb" height={0.9} look="toon" position={[1.6, 0, 0.9]} rotation={[0, -0.5, 0]} />
        <Character who="police" position={[0.1, 0, 1]} poses={[{ at: 0, value: "point" }]} startFace="smile" alive={false} />
        {rich && <Rich place="museum" />}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
