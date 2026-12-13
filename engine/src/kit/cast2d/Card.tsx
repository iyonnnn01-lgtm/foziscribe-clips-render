// A 2D character standing in the 3D set: the drawing on a card that turns to the camera.
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import React, { useMemo, useRef } from "react";


// The canvas covers design x -50..650 and y -50..1050, so raised arms and hats are never cut.
const W = 760, H = 1100, PAD = 50, RES = 1.4, SOLE = 975;

export const Card: React.FC<{ unit: number; draw: (g: CanvasRenderingContext2D, cameraYaw: number) => void; position?: [number, number, number]; tint?: string; children?: React.ReactNode }> = ({ unit, draw, position = [0, 0, 0], tint = "#ffffff", children }) => {
  const { canvas, texture, depthMat } = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = W * RES;
    c.height = H * RES;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    // shadows are cut to the drawing, not to the card
    return { canvas: c, texture: t, depthMat: new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: 0.5 }) };
  }, []);
  const group = useRef<THREE.Group>(null);
  const world = useMemo(() => new THREE.Vector3(), []);
  // Drawn when the canvas is drawn, after the camera has moved: the view of the skeleton depends on it.
  useFrame(({ camera }) => {
    const card = group.current;
    if (!card) return;
    card.getWorldPosition(world);
    const yaw = Math.atan2(camera.position.x - world.x, camera.position.z - world.z);
    card.rotation.y = yaw;
    const g = canvas.getContext("2d")!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.setTransform(RES, 0, 0, RES, PAD * RES + 30 * RES, PAD * RES);
    draw(g, yaw);
    texture.needsUpdate = true;
  });
  return (
    <group ref={group} position={position}>
      <mesh position={[0, (SOLE - (H / 2 - PAD)) * unit, 0]} castShadow customDepthMaterial={depthMat} userData={{ castShadow: true, noShadow: true, depthMat }}>
        <planeGeometry args={[W * unit, H * unit]} />
        <meshBasicMaterial map={texture} alphaTest={0.5} side={THREE.DoubleSide} color={tint} toneMapped={false} />
      </mesh>
      {children}
    </group>
  );
};
