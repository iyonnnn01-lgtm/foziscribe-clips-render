import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { CameraRig } from "./kit/Camera";
import { Character } from "./kit/Character";
import { Place } from "./kit/Place";
import { speechOf } from "./kit/timeline";
import WORDS from "./shorts/shade-balls/words.json";

// Two people talking (lip-sync from the words, looking at each other), one walking in, one sitting.
export const ActTest: React.FC<{ close?: boolean }> = ({ close = false }) => {
  const { width, height } = useVideoConfig();
  const cam = close ? { pos: [-0.4, 2.35, 3.6] as [number, number, number], look: [-1.0, 2.3, 0.8] as [number, number, number], fov: 24 } : { pos: [0, 1.9, 8.2] as [number, number, number], look: [0, 1.5, 0] as [number, number, number], fov: 32 };
  return (
    <AbsoluteFill style={{ backgroundColor: "#bfe3ff" }}>
      <ThreeCanvas width={width} height={height}>
        <CameraRig from={cam} to={cam} end={1} />
        <Place name="museum" />
        <Character who="doctor" position={[-1.1, 0, 0.8]} facing={0.6} gaze={[0.3, 0, 0.8]} speech={speechOf(WORDS, 2, 12)} poses={[{ at: 20, value: "explain" }]} startFace="smile" />
        <Character who="woman" position={[0.3, 0, 0.8]} facing={-0.6} gaze={[-1.1, 0, 0.8]} startFace="smile" faces={[{ word: 70, face: "shocked" }]} />
        <Character who="worker" position={[2.4, 0, 0.5]} facing={-1.2} walk={{ from: [3.8, 0.5], to: [1.5, 0.5], start: 0, end: 80 }} />
        <Character who="kid" position={[-2.6, 0, 0.6]} facing={0.5} poses={[{ at: 0, value: "sit" }]} startFace="happy" />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
