import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { CameraRig } from "./kit/Camera";
import { Character, type CharacterProps } from "./kit/Character";
import { Place, type PlaceName } from "./kit/Place";
import { Rich } from "./kit/Rich";
import type { PoseName } from "./kit/poses";

type Item = [CharacterProps["who"], PoseName, NonNullable<CharacterProps["startFace"]>];
// One row per story setting. `set` picks which row is shown.
export const SETS: Record<string, Item[]> = {
  everyday: [["adult", "wave", "happy"], ["woman", "present", "smile"], ["kid", "armsUp", "shocked"], ["grandma", "idle", "proud"], ["bigGuy", "shrug", "confused"]],
  work: [["worker", "pointUp", "smile"], ["doctor", "think", "thinking"], ["firefighter", "present", "determined"], ["police", "handsOnHips", "angry"], ["chef", "wave", "happy"]],
  indonesia: [["ibuHijab", "wave", "happy"], ["bapakBakso", "present", "smile"], ["siswaSD", "armsUp", "shocked"], ["siswiSD", "point", "smile"], ["farmer", "idle", "proud"]],
  story: [["king", "idle", "smug"], ["wizard", "present", "confused"], ["legionary", "idle", "determined"], ["queen", "wave", "embarrassed"], ["sultan", "think", "thinking"]],
};

export const CastTest: React.FC<{ set: string; rich?: boolean; place?: PlaceName; real?: boolean }> = ({ set, rich = false, place = "museum", real = false }) => {
  const { width, height } = useVideoConfig();
  const cam = { pos: [0, 1.9, 11.5] as [number, number, number], look: [0, 1.4, 0] as [number, number, number], fov: 30 };
  return (
    <AbsoluteFill style={{ backgroundColor: "#bfe3ff" }}>
      <ThreeCanvas width={width} height={height}>
        <CameraRig from={cam} to={cam} end={1} />
        <Place name={place} />
        {SETS[set].map(([who, pose, face], i) => (
          <Character key={i} who={who} position={[(i - 2) * 1.85, 0, 0.6]} poses={[{ at: 0, value: pose }]} startFace={face} alive={false} />
        ))}
        {rich && <Rich place={place} look={real ? "real" : "cartoon"} />}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
