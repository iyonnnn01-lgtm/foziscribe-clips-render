import * as THREE from "three";
import { useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { RealPost } from "./real/Post";
import { LightShaft, Dust } from "./flat/FX";
import type { PlaceName } from "./Place";

type V3 = [number, number, number];

// Cartoon shapes, real light. <Rich/> keeps the flat colours and ink outlines of the toon world but
// lights it like a film set: image-based sky light, one soft-shadow key, a cool rim, bounce from the
// floor, ambient occlusion in the corners, bloom and a graded finish. Put it inside the ThreeCanvas,
// last (it takes over rendering), and remove the old <AutoShadows/> and <CinemaLights/> if present.
//
//   <Rich place="museum" />                 the preset that suits the place
//   <Rich preset="golden" focus={[0,2,0]} /> or pick one: noon · indoor · golden · night · overcast
//   <Rich preset="indoor" shafts={[{ from:[2,4,-3], to:[0,0,0] }]} dust />   a window beam with dust

type Preset = {
  sun: V3; power: number; warm: string; sky: string; ground: string; fill: number; rim: number; rimColor: string;
  zenith: string; horizon: string; env: number; fog: [string, number, number] | null; exposure: number; bloom: number; bloomThreshold: number;
  saturation: number; contrast: number; vignette: number; ao: number; keepPlaceLights?: boolean; span: number;
};

export const PRESETS: Record<string, Preset> = {
  noon: { sun: [6, 10, 5], power: 3.4, warm: "#fff1d9", sky: "#a8d0ff", ground: "#7a6a4a", fill: 0.5, rim: 1.0, rimColor: "#d6e8ff", zenith: "#4f9dff", horizon: "#f3ead2", env: 0.55, fog: ["#d8e7f5", 40, 150], exposure: 1.0, bloom: 0.16, bloomThreshold: 1.6, saturation: 1.16, contrast: 1.05, vignette: 0.2, ao: 1, span: 9 },
  indoor: { sun: [4, 8, 5], power: 3.0, warm: "#ffe2c0", sky: "#ffe9d6", ground: "#5a4638", fill: 0.4, rim: 1.1, rimColor: "#cfe0ff", zenith: "#fff1de", horizon: "#ffdcb8", env: 0.5, fog: null, exposure: 1.0, bloom: 0.2, bloomThreshold: 1.5, saturation: 1.14, contrast: 1.07, vignette: 0.26, ao: 1.1, span: 7 },
  golden: { sun: [-7, 4.2, 6], power: 3.6, warm: "#ffae5c", sky: "#ffd2a0", ground: "#6a4a3a", fill: 0.55, rim: 1.5, rimColor: "#ffd9b0", zenith: "#6f8fd8", horizon: "#ffb36e", env: 0.8, fog: ["#f2bd8c", 24, 110], exposure: 1.0, bloom: 0.3, bloomThreshold: 1.3, saturation: 1.22, contrast: 1.08, vignette: 0.28, ao: 1, span: 9 },
  night: { sun: [-5, 8, 4], power: 1.0, warm: "#a9bdff", sky: "#34457e", ground: "#12121f", fill: 0.7, rim: 1.6, rimColor: "#6f9bff", zenith: "#0d1330", horizon: "#2a3565", env: 0.4, fog: ["#0f1428", 10, 50], exposure: 1.2, bloom: 0.55, bloomThreshold: 0.9, saturation: 1.1, contrast: 1.1, vignette: 0.38, ao: 1, keepPlaceLights: true, span: 8 },
  overcast: { sun: [3, 12, 3], power: 1.5, warm: "#f4f6fa", sky: "#cfd8e4", ground: "#8d8a80", fill: 1.0, rim: 0.5, rimColor: "#e8eef8", zenith: "#b9c4d2", horizon: "#e4e8ee", env: 0.9, fog: ["#dfe4ea", 30, 120], exposure: 1.05, bloom: 0.1, bloomThreshold: 1.8, saturation: 1.05, contrast: 1.03, vignette: 0.18, ao: 1.2, span: 9 },
};

export const PLACE_PRESET: Record<PlaceName, keyof typeof PRESETS> = {
  livingRoom: "indoor", street: "golden", lab: "indoor", space: "night", deepSea: "night", diner: "indoor", office: "indoor", museum: "indoor",
  farm: "golden", reservoir: "noon", beach: "noon", desert: "golden", village: "golden", market: "noon", powerPlant: "overcast",
};

// A sky for the reflections and soft light: gradient dome, a bright strip at the horizon and two soft
// light boxes, so glossy parts have something to reflect.
const envFor = (gl: THREE.WebGLRenderer, p: Preset) => {
  const s = new THREE.Scene();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(30, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { top: { value: new THREE.Color(p.zenith) }, mid: { value: new THREE.Color(p.horizon) }, bot: { value: new THREE.Color(p.ground).multiplyScalar(0.5) } },
      vertexShader: "varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: "uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 d; void main(){ float h = d.y; vec3 c = h > 0.0 ? mix(mid, top, pow(h, 0.6)) : mix(mid, bot, pow(-h, 0.5)); gl_FragColor = vec4(c, 1.0); }",
    }),
  );
  s.add(dome);
  for (const [pos, k] of [[[8, 10, 6], 6], [[-9, 6, 4], 2.5]] as [V3, number][]) {
    const box = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(p.warm).multiplyScalar(k), side: THREE.DoubleSide }));
    box.position.set(...pos);
    box.lookAt(0, 0, 0);
    s.add(box);
  }
  const pm = new THREE.PMREMGenerator(gl);
  const rt = pm.fromScene(s, 0.04);
  pm.dispose();
  return rt.texture;
};

const cache = new Map<string, THREE.Material>();
// Toon material -> soft physical material: same colour, but it takes light, shadow and reflection.
const richOf = (m: THREE.MeshToonMaterial, big: boolean) => {
  const key = `${m.map?.uuid ?? ""}|${m.alphaTest}|${m.vertexColors}|${m.color.getHexString()}|${m.side}|${m.transparent}|${m.opacity}|${m.emissive.getHexString()}|${m.emissiveIntensity}|${big}`;
  let r = cache.get(key);
  if (!r) {
    r = new THREE.MeshPhysicalMaterial({
      color: m.color, map: m.map, alphaTest: m.alphaTest, vertexColors: m.vertexColors, roughness: big ? 0.8 : 0.5, metalness: 0, clearcoat: big ? 0 : 0.2, clearcoatRoughness: 0.45,
      sheen: 0.25, sheenRoughness: 0.6, sheenColor: new THREE.Color("#ffffff"),
      side: m.side, transparent: m.transparent, opacity: m.opacity, emissive: m.emissive, emissiveIntensity: m.emissiveIntensity,
    });
    r.userData.rich = true;
    cache.set(key, r);
  }
  return r;
};
const cardOf = (map: THREE.Texture, tint: THREE.Color) => {
  const key = `card|${map.uuid}|${tint.getHexString()}`;
  let r = cache.get(key);
  if (!r) {
    // Lit, but with a little of its own colour added so the drawing never goes muddy in shade.
    r = new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, roughness: 1, metalness: 0, side: THREE.DoubleSide, emissive: new THREE.Color("#ffffff"), emissiveMap: map, emissiveIntensity: 0.34, color: tint, envMapIntensity: 0.6 });
    r.userData.rich = true;
    cache.set(key, r);
  }
  return r;
};

export const Rich: React.FC<{
  place?: PlaceName;
  preset?: keyof typeof PRESETS;
  center?: V3; // where the shadow map is aimed
  focus?: V3 | number; // kept for the shots that used <Post focus>: ignored here
  shafts?: { from: V3; to: V3; width?: number; strength?: number }[];
  dust?: boolean;
  exposure?: number; bloom?: number; ao?: number; saturation?: number; vignette?: number;
  /** "cartoon" keeps the flat colours true; "real" uses film tone mapping, firmer contrast and tighter shadows. */
  look?: "cartoon" | "real";
}> = ({ place, preset, center = [0, 1.2, 0], shafts = [], dust = false, exposure, bloom, ao, saturation, vignette, look = "cartoon" }) => {
  const real = look === "real";
  const { scene: sc } = useThree();
  const here = place ?? (sc.userData.place as PlaceName | undefined);
  const name = preset ?? (here ? PLACE_PRESET[here] : "indoor");
  const p = PRESETS[name];
  const { gl, scene } = useThree();
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.PCFSoftShadowMap;
  const env = useMemo(() => envFor(gl, p), [gl, p]);
  const target = useMemo(() => new THREE.Object3D(), []);
  const pos: V3 = [center[0] + p.sun[0], center[1] + p.sun[1], center[2] + p.sun[2]];
  const rimPos: V3 = [center[0] - p.sun[0] * 0.8, center[1] + p.sun[1] * 0.5, center[2] - Math.abs(p.sun[2]) - 6];

  useFrame(() => {
    scene.environment = env;
    scene.environmentIntensity = p.env;
    scene.userData.rich = true;
    scene.traverse((o) => {
      if ((o as THREE.Light).isLight && !o.userData.rich && !(p.keepPlaceLights && !(o as THREE.DirectionalLight).isDirectionalLight && !(o as THREE.AmbientLight).isAmbientLight && !(o as THREE.HemisphereLight).isHemisphereLight)) o.visible = false;
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const mat = m.material as THREE.Material;
      if ((mat as THREE.MeshToonMaterial).isMeshToonMaterial) {
        m.geometry.computeBoundingBox();
        const sz = m.geometry.boundingBox!.getSize(new THREE.Vector3());
        m.material = richOf(mat as THREE.MeshToonMaterial, Math.max(sz.x * m.scale.x, sz.z * m.scale.z) > 8);
      } else if (m.userData.card && (mat as THREE.MeshBasicMaterial).isMeshBasicMaterial) {
        m.material = cardOf(m.userData.card as THREE.Texture, (mat as THREE.MeshBasicMaterial).color);
      }
      // sky domes and far water are not part of the haze
      if (m.material && (m.material as THREE.Material).side === THREE.BackSide && m.geometry.boundingSphere === null) m.geometry.computeBoundingSphere();
      if (m.geometry.boundingSphere && m.geometry.boundingSphere.radius * Math.max(m.scale.x, 1) > 25 && !(m.material as THREE.Material).userData.rich) (m.material as THREE.MeshBasicMaterial).fog = false;
      const lit = !!m.material && ((m.material as THREE.Material).userData.rich || (Array.isArray(m.material) ? (m.material as THREE.Material[]).some((x) => (x as THREE.MeshStandardMaterial).isMeshStandardMaterial) : (m.material as THREE.MeshStandardMaterial).isMeshStandardMaterial));
      m.castShadow = !!lit && !m.userData.noShadow || !!m.userData.castShadow;
      if ((m as THREE.SkinnedMesh).isSkinnedMesh) { m.castShadow = true; m.receiveShadow = true; }
      m.receiveShadow = !!lit && !m.userData.noShadow; // cut-out cards would shadow themselves
    });
  }, -20);

  return (
    <>
      {p.fog && <fog attach="fog" args={p.fog} />}
      <primitive object={target} position={center} />
      <ambientLight userData={{ rich: true }} intensity={0.12} color="#fff6ea" />
      <hemisphereLight userData={{ rich: true }} args={[p.sky, p.ground, p.fill]} />
      <directionalLight
        userData={{ rich: true }}
        position={pos} target={target} intensity={p.power} color={p.warm} castShadow
        shadow-mapSize={[4096, 4096]} shadow-radius={real ? 2.2 : 5} shadow-bias={-0.0004} shadow-normalBias={0.03}
        shadow-camera-left={-p.span * (real ? 0.7 : 1)} shadow-camera-right={p.span * (real ? 0.7 : 1)} shadow-camera-top={p.span * (real ? 0.7 : 1)} shadow-camera-bottom={-p.span * (real ? 0.7 : 1)}
        shadow-camera-near={0.5} shadow-camera-far={60}
      />
      {/* rim: a cool kick from behind that separates the silhouettes from the background */}
      <directionalLight userData={{ rich: true }} position={rimPos} target={target} intensity={p.rim} color={p.rimColor} />
      {shafts.map((s, i) => <LightShaft key={i} from={s.from} to={s.to} width={s.width} strength={s.strength ?? 0.2} color={p.warm} />)}
      {dust && <Dust center={center} size={[5, 3, 4]} count={46} color={p.warm} />}
      <RealPost ao={ao ?? p.ao * (real ? 1.35 : 1)} aoRadius={real ? 0.6 : 0.9} bloom={bloom ?? p.bloom * (real ? 0.7 : 1)} bloomThreshold={p.bloomThreshold} exposure={exposure ?? p.exposure * (real ? 0.92 : 1)} saturation={saturation ?? (real ? 1.02 : p.saturation)} contrast={real ? p.contrast + 0.05 : p.contrast} vignette={vignette ?? p.vignette * (real ? 1.2 : 1)} aoSkipSeeThrough tone={real ? "aces" : "neutral"} />
    </>
  );
};
