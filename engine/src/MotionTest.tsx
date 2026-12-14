import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { CameraRig } from "./kit/Camera";
import { Character, type CharacterProps } from "./kit/Character";
import { Place } from "./kit/Place";

type Item = [CharacterProps["who"], NonNullable<CharacterProps["startFace"]>, string];
const ROWS: Item[] = [["adult", "happy", "idle"], ["woman", "shocked", "idle"], ["bigGuy", "angry", "idle"], ["kid", "neutral", "jump"], ["grandma", "crying", "idle"]];

// The acting, live: each character starts an expression or gesture at frame 10.
export const MotionTest: React.FC = () => {
  const { width, height } = useVideoConfig();
  const cam = { pos: [0, 1.9, 11.5] as [number, number, number], look: [0, 1.5, 0] as [number, number, number], fov: 30 };
  return (
    <AbsoluteFill style={{ backgroundColor: "#bfe3ff" }}>
      <ThreeCanvas width={width} height={height}>
        <CameraRig from={cam} to={cam} end={1} />
        <Place name="museum" />
        {ROWS.map(([who, face, pose], i) => (
          <Character key={i} who={who} position={[(i - 2) * 1.85, 0, 0.6]} faces={[{ word: 14, face }]} poses={pose === "idle" ? [] : [{ at: 14, value: pose as "jump" }]} />
        ))}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
