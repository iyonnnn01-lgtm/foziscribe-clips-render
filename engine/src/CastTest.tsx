import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { CameraRig } from "./kit/Camera";
import { Character, type CharacterProps } from "./kit/Character";
import { Place } from "./kit/Place";
import type { PoseName } from "./kit/poses";

type Item = [CharacterProps["who"], PoseName, NonNullable<CharacterProps["startFace"]>];
// One row per story setting. `set` picks which row is shown.
export const SETS: Record<string, Item[]> = {
  indonesia: [["ibuHijab", "wave", "happy"], ["bapakBakso", "present", "smile"], ["siswaSD", "armsUp", "shocked"], ["siswiSD", "point", "smile"], ["grandma", "idle", "proud"]],
  roman: [["king", "idle", "smug"], ["legion", "idle", "determined"], ["senator", "present", "smug"], ["romanWoman", "think", "thinking"], ["oldSoldier", "idle", "sleepy"]],
  work: [["scientist", "think", "thinking"], ["chef", "pointUp", "proud"], ["police", "handsOnHips", "angry"], ["nurse", "wave", "happy"], ["worker", "celebrate", "starstruck"]],
  story: [["pirate", "point", "panic"], ["wizard", "present", "confused"], ["knight", "idle", "scared"], ["cowboy", "handsOnHips", "smug"], ["ninja", "shrug", "annoyed"]],
  history: [["pharaoh", "idle", "proud"], ["viking", "celebrate", "happy"], ["sultan", "present", "smile"], ["victorian", "think", "smug"], ["queen", "wave", "embarrassed"]],
  trades: [["firefighter", "present", "determined"], ["astronaut", "wave", "starstruck"], ["pilot", "handsOnHips", "smug"], ["judge", "point", "annoyed"], ["detective", "think", "thinking"]],
  travel: [["postman", "offer", "smile"], ["lifeguard", "point", "shocked"], ["sailor", "wave", "happy"], ["royalGuard", "idle", "neutral"], ["monk", "idle", "proud"]],
  tales: [["jester", "celebrate", "happy"], ["princess", "wave", "embarrassed"], ["witch", "present", "smug"], ["mummy", "armsUp", "scared"], ["archer", "idle", "determined"]],
  east: [["samurai", "idle", "angry"], ["kimonoLady", "present", "smile"], ["engineer", "explain", "happy"], ["doctor", "idle", "smile"], ["bigGuy", "shrug", "confused"]],
};

export const CastTest: React.FC<{ set: string }> = ({ set }) => {
  const { width, height } = useVideoConfig();
  const cam = { pos: [0, 1.9, 11.5] as [number, number, number], look: [0, 1.4, 0] as [number, number, number], fov: 30 };
  return (
    <AbsoluteFill style={{ backgroundColor: "#bfe3ff" }}>
      <ThreeCanvas width={width} height={height}>
        <CameraRig from={cam} to={cam} end={1} />
        <Place name="museum" />
        {SETS[set].map(([who, pose, face], i) => (
          <Character key={i} who={who} position={[(i - 2) * 1.85, 0, 0.6]} poses={[{ at: 0, value: pose }]} startFace={face} alive={false} />
        ))}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
