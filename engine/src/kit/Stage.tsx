import { ThreeCanvas } from "@remotion/three";
import { useVideoConfig } from "remotion";
import { Rich } from "./Rich";

// The canvas every 3D shot should use: it adds <Rich/> last, so people, props and places get sky light,
// soft shadows, ambient occlusion and a graded finish without each shot having to ask. <Rich/> finds the
// light that suits the <Place/> by itself.
//
//   const Canvas = ({ children }) => <Stage look="real">{children}</Stage>;   (or import { Stage as Canvas })
//   <Stage><CameraRig .../><Place name="museum"/><Character who="doctor" .../></Stage>
export const Stage: React.FC<{ children: React.ReactNode; look?: "cartoon" | "real"; preset?: string; dust?: boolean }> = ({ children, look = "real", preset, dust }) => {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas width={width} height={height}>
      {children}
      <Rich look={look} preset={preset} dust={dust} />
    </ThreeCanvas>
  );
};
