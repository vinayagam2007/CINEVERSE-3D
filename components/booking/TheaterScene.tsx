"use client";

import {
  Component,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  AdaptiveDpr,
  OrbitControls,
  useCursor,
  useVideoTexture,
} from "@react-three/drei";
import * as THREE from "three";
import {
  RoundedBoxGeometry,
  type OrbitControls as OrbitControlsImpl,
} from "three-stdlib";
import {
  ROW_GAP,
  SEAT_ROWS,
  TIER_COLOR,
  rowZ,
} from "@/lib/seatmap";
import type { SeatTier } from "@/lib/types";

export type ViewPreset = "audience" | "balcony" | "screen";

export interface SceneSeat {
  id: string;
  row: string;
  number: number;
  tier: SeatTier;
  price: number;
  x: number;
  y: number;
  z: number;
  sold: boolean;
}

export interface TheaterSceneProps {
  seats: SceneSeat[];
  selected: Set<string>;
  onToggleSeat: (id: string) => void;
  trailer: string;
  title: string;
  accent: string;
  accent2: string;
  view: ViewPreset;
  onSceneError?: (reason?: string) => void;
}

const VIEWS: Record<ViewPreset, { position: [number, number, number]; target: [number, number, number] }> = {
  audience: { position: [0, 7.4, 18], target: [0, 2.3, -6] },
  balcony: { position: [0, 15.5, 14], target: [0, 1.2, -4] },
  screen: { position: [0, 4.9, -4.5], target: [0, 4.3, -13.5] },
};

/* Real-world seat parts. Rounded boxes give the upholstered cinema-seat look
   without the cost of a separate imported model per chair. */
const CUSHION_GEO = new RoundedBoxGeometry(0.84, 0.18, 0.64, 3, 0.055);
const BACK_GEO = new RoundedBoxGeometry(0.82, 0.68, 0.17, 3, 0.055);
const BACK_SHELL_GEO = new RoundedBoxGeometry(0.88, 0.76, 0.12, 2, 0.045);
const HEADREST_GEO = new RoundedBoxGeometry(0.54, 0.24, 0.15, 3, 0.045);
const ARM_GEO = new RoundedBoxGeometry(0.1, 0.09, 0.6, 2, 0.035);
const ARM_SUPPORT_GEO = new RoundedBoxGeometry(0.08, 0.32, 0.26, 2, 0.02);
const FOOTREST_GEO = new RoundedBoxGeometry(0.7, 0.09, 0.34, 2, 0.035);
const PEDESTAL_GEO = new THREE.CylinderGeometry(0.17, 0.24, 0.22, 16);
const CUP_GEO = new THREE.CylinderGeometry(0.05, 0.05, 0.055, 14);

const HOVER_COLOR: Record<SeatTier, string> = {
  Silver: "#7c88a6",
  Gold: "#b89a63",
  Recliner: "#9a7fac",
};
const SOLD_COLOR = "#171720";

function curvedScreenGeometry(
  width: number,
  height: number,
  radius: number,
  segments = 48,
) {
  const geometry = new THREE.PlaneGeometry(width, height, segments, 1);
  const position = geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const angle = x / radius;
    position.setX(i, Math.sin(angle) * radius);
    position.setZ(i, (1 - Math.cos(angle)) * radius);
  }
  position.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

export function TheaterScene(props: TheaterSceneProps) {
  const { accent, onSceneError } = props;
  // Scale resolution with the device instead of always rendering at retina
  // density. `AdaptiveDpr` can lower it further if frames start to slip.
  const dpr = useMemo<[number, number]>(() => {
    if (typeof window === "undefined") return [1, 1.5];
    const cores = navigator.hardwareConcurrency ?? 4;
    const memory =
      (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
    if (cores <= 4 || memory <= 4) return [1, 1.2];
    if (window.devicePixelRatio > 2) return [1, 1.75];
    return [1, 1.6];
  }, []);

  return (
    <Canvas
      dpr={dpr}
      performance={{ min: 0.5 }}
      camera={{ position: [0, 13, 26], fov: 42, near: 0.1, far: 110 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
        gl.domElement.addEventListener(
          "webglcontextlost",
          (event) => {
            event.preventDefault();
            onSceneError?.(
              "The 3D renderer stopped, so the 2D seat map was loaded.",
            );
          },
          { once: true },
        );
      }}
    >
      <AdaptiveDpr pixelated />
      <color attach="background" args={["#05050a"]} />
      <fog attach="fog" args={["#05050a", 30, 70]} />
      <ambientLight intensity={0.55} />
      <hemisphereLight args={["#2a2a44", "#05050a", 0.7]} />
      <directionalLight position={[6, 16, 10]} intensity={1.6} color="#ffe9c4" />
      <pointLight
        position={[0, 3.4, -10.5]}
        intensity={70}
        distance={34}
        decay={2}
        color={accent}
      />

      <TheaterStage {...props} />

      <OrbitControls
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        rotateSpeed={0.55}
        zoomSpeed={0.65}
        minDistance={6.5}
        maxDistance={36}
        minPolarAngle={0.32}
        maxPolarAngle={1.42}
        target={[0, 2.3, -6]}
      />
    </Canvas>
  );
}

function TheaterStage({
  seats,
  selected,
  onToggleSeat,
  trailer,
  title,
  accent,
  accent2,
  view,
}: TheaterSceneProps) {
  const controls = useRef<OrbitControlsImpl | null>(null);
  const screenGeometry = useMemo(
    () => curvedScreenGeometry(17.6, 7.6, 21),
    [],
  );
  const frameGeometry = useMemo(
    () => curvedScreenGeometry(18.5, 8.5, 21.4),
    [],
  );

  return (
    <>
      <CameraRig view={view} controls={controls} />
      <group>
        <ScreenFrame frameGeometry={frameGeometry} />

        <group position={[0, 4.45, -14]}>
          <Suspense
            fallback={
              <ScreenPlaceholder
                geometry={screenGeometry}
                title={title}
                accent={accent}
                accent2={accent2}
                loading
              />
            }
          >
            <VideoScreen
              src={trailer}
              geometry={screenGeometry}
              title={title}
              accent={accent}
              accent2={accent2}
            />
          </Suspense>
        </group>
      </group>

      <Stage accent={accent} />
      <Room accent={accent} accent2={accent2} />

      <group>
        {SEAT_ROWS.map((_, rowIndex) => {
          const top = rowIndex * 0.12;
          return (
            <mesh
              key={rowIndex}
              position={[0, (top + 0.02) / 2, rowZ(rowIndex)]}
              receiveShadow
            >
              <boxGeometry args={[20.6, top + 0.02, ROW_GAP * 0.98]} />
              <meshStandardMaterial
                color="#0c0c14"
                roughness={0.82}
                metalness={0.25}
              />
            </mesh>
          );
        })}
      </group>

      <group>
        {seats.map((seat) => (
          <Seat
            key={seat.id}
            seat={seat}
            selected={selected.has(seat.id)}
            onToggle={() => onToggleSeat(seat.id)}
          />
        ))}
      </group>

      <AisleLights accent={accent} />
      <ScreenBloom accent={accent} />
    </>
  );
}

function ScreenFrame({ frameGeometry }: { frameGeometry: THREE.BufferGeometry }) {
  return (
    <group position={[0, 4.45, -14.35]}>
      <mesh geometry={frameGeometry}>
        <meshStandardMaterial color="#101018" roughness={0.5} metalness={0.6} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, -4.55, 0.25]}>
        <boxGeometry args={[19.4, 0.16, 0.4]} />
        <meshStandardMaterial color="#050509" roughness={0.4} metalness={0.6} />
      </mesh>
      <mesh position={[0, 4.55, 0.25]}>
        <boxGeometry args={[19.4, 0.16, 0.4]} />
        <meshStandardMaterial color="#050509" roughness={0.4} metalness={0.6} />
      </mesh>
    </group>
  );
}

function VideoScreen({
  src,
  geometry,
  title,
  accent,
  accent2,
}: {
  src: string;
  geometry: THREE.BufferGeometry;
  title: string;
  accent: string;
  accent2: string;
}) {
  const texture = useVideoTexture(src, {
    muted: true,
    loop: true,
    start: true,
    playsInline: true,
    crossOrigin: "anonymous",
  });

  useEffect(() => {
    // The video texture is a mutable three.js GPU resource owned by this mesh.
    /* eslint-disable react-hooks/immutability */
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    /* eslint-enable react-hooks/immutability */
  }, [texture]);

  return (
    <ScreenErrorBoundary
      fallback={
        <ScreenPlaceholder
          geometry={geometry}
          title={title}
          accent={accent}
          accent2={accent2}
        />
      }
    >
      <mesh geometry={geometry}>
        <meshBasicMaterial map={texture} toneMapped={false} fog={false} />
      </mesh>
    </ScreenErrorBoundary>
  );
}

function ScreenPlaceholder({
  geometry,
  title,
  accent,
  accent2,
  loading = false,
}: {
  geometry: THREE.BufferGeometry;
  title: string;
  accent: string;
  accent2: string;
  loading?: boolean;
}) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 620;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    const gradient = ctx.createLinearGradient(0, 0, 1200, 620);
    gradient.addColorStop(0, "#0b0b14");
    gradient.addColorStop(0.5, accent);
    gradient.addColorStop(1, "#08080e");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1200, 620);

    const glow = ctx.createRadialGradient(780, 210, 20, 780, 210, 480);
    glow.addColorStop(0, `${accent2}cc`);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1200, 620);

    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(930, 290, 70 + i * 46, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.font = "600 22px Manrope, sans-serif";
    ctx.fillText("CINEVERSE 3D  ·  NOW SHOWING", 64, 120);

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 84px Outfit, sans-serif";
    const lines = title.toUpperCase().split(" ");
    lines.slice(0, 2).forEach((line, index) => {
      ctx.fillText(line, 64, 240 + index * 88);
    });

    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.font = "600 22px Manrope, sans-serif";
    ctx.fillText(
      loading ? "WARMING UP THE PROJECTOR…" : "OFFICIAL TRAILER",
      64,
      480,
    );

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, [accent, accent2, title, loading]);

  const material = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    if (material.current) {
      material.current.opacity = 0.88 + Math.sin(clock.elapsedTime * 1.4) * 0.06;
    }
  });

  return (
    <mesh geometry={geometry}>
      <meshBasicMaterial
        ref={material}
        map={texture ?? undefined}
        color={texture ? "#ffffff" : accent}
        transparent
        toneMapped={false}
        fog={false}
      />
    </mesh>
  );
}

class ScreenErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function CameraRig({
  view,
  controls,
}: {
  view: ViewPreset;
  controls: React.RefObject<OrbitControlsImpl | null>;
}) {
  const { camera } = useThree();
  const animation = useRef<{
    fromPosition: THREE.Vector3;
    toPosition: THREE.Vector3;
    fromTarget: THREE.Vector3;
    toTarget: THREE.Vector3;
    t: number;
  } | null>(null);

  useEffect(() => {
    const preset = VIEWS[view];
    const control = controls.current;
    animation.current = {
      fromPosition: camera.position.clone(),
      toPosition: new THREE.Vector3(...preset.position),
      fromTarget: control ? control.target.clone() : new THREE.Vector3(0, 2.3, -6),
      toTarget: new THREE.Vector3(...preset.target),
      t: 0,
    };
  }, [view, camera, controls]);

  useFrame((_, delta) => {
    const current = animation.current;
    if (!current) return;
    current.t = Math.min(1, current.t + delta * 1.7);
    const eased = 1 - Math.pow(1 - current.t, 3);
    camera.position.lerpVectors(current.fromPosition, current.toPosition, eased);
    if (controls.current) {
      controls.current.target.lerpVectors(
        current.fromTarget,
        current.toTarget,
        eased,
      );
      controls.current.update();
    }
    if (current.t >= 1) animation.current = null;
  });

  return null;
}

function Seat({
  seat,
  selected,
  onToggle,
}: {
  seat: SceneSeat;
  selected: boolean;
  onToggle: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  useCursor(hovered && !seat.sold);

  const upholstery = seat.sold
    ? SOLD_COLOR
    : selected
      ? "#ffc24b"
      : hovered
        ? HOVER_COLOR[seat.tier]
        : TIER_COLOR[seat.tier];

  const frame = seat.sold ? "#0d0d14" : "#161620";
  const armPad = seat.sold
    ? "#111119"
    : selected
      ? "#ffe4a3"
      : hovered
        ? HOVER_COLOR[seat.tier]
        : TIER_COLOR[seat.tier];
  const emissive = selected ? "#ff9d00" : hovered ? "#2a2414" : "#000000";
  const scale = seat.tier === "Recliner" ? 1.03 : 1;
  const isRecliner = seat.tier === "Recliner";

  return (
    <group
      position={[seat.x, seat.y, seat.z]}
      scale={scale}
      onPointerOver={(event) => {
        event.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
      onClick={(event) => {
        event.stopPropagation();
        if (!seat.sold) onToggle();
      }}
    >
      {/* Pedestal and dark shell keep the seat grounded like a real cinema chair. */}
      <mesh geometry={PEDESTAL_GEO} position={[0, 0.11, -0.02]}>
        <meshStandardMaterial
          color={frame}
          roughness={0.55}
          metalness={0.5}
        />
      </mesh>
      <mesh
        geometry={BACK_SHELL_GEO}
        position={[0, 0.7, -0.28]}
        rotation={[-0.12, 0, 0]}
      >
        <meshStandardMaterial
          color={frame}
          roughness={0.48}
          metalness={0.35}
        />
      </mesh>

      {/* Upholstered cushion, backrest and headrest. */}
      <mesh geometry={CUSHION_GEO} position={[0, 0.31, 0.02]}>
        <meshStandardMaterial
          color={upholstery}
          roughness={0.72}
          metalness={0.04}
          emissive={emissive}
          emissiveIntensity={selected ? 0.55 : hovered ? 0.18 : 0}
        />
      </mesh>
      <mesh
        geometry={BACK_GEO}
        position={[0, 0.7, -0.235]}
        rotation={[-0.12, 0, 0]}
      >
        <meshStandardMaterial
          color={upholstery}
          roughness={0.74}
          metalness={0.04}
          emissive={emissive}
          emissiveIntensity={selected ? 0.5 : hovered ? 0.16 : 0}
        />
      </mesh>
      <mesh
        geometry={HEADREST_GEO}
        position={[0, 1.06, -0.31]}
        rotation={[-0.12, 0, 0]}
      >
        <meshStandardMaterial
          color={upholstery}
          roughness={0.78}
          metalness={0.03}
          emissive={emissive}
          emissiveIntensity={selected ? 0.45 : hovered ? 0.14 : 0}
        />
      </mesh>

      {/* Shared armrests, each with a support and a cupholder. */}
      {[-0.45, 0.45].map((x) => (
        <group key={x}>
          <mesh geometry={ARM_SUPPORT_GEO} position={[x, 0.34, 0.03]}>
            <meshStandardMaterial
              color={frame}
              roughness={0.5}
              metalness={0.4}
            />
          </mesh>
          <mesh geometry={ARM_GEO} position={[x, 0.53, 0.02]}>
            <meshStandardMaterial
              color={armPad}
              roughness={0.68}
              metalness={0.05}
              emissive={emissive}
              emissiveIntensity={selected ? 0.35 : hovered ? 0.1 : 0}
            />
          </mesh>
        </group>
      ))}
      <mesh geometry={CUP_GEO} position={[0.45, 0.585, 0.19]}>
        <meshStandardMaterial color="#05050a" roughness={0.35} metalness={0.6} />
      </mesh>

      {isRecliner ? (
        <mesh
          geometry={FOOTREST_GEO}
          position={[0, 0.3, 0.46]}
          rotation={[0.12, 0, 0]}
        >
          <meshStandardMaterial
            color={upholstery}
            roughness={0.76}
            metalness={0.04}
            emissive={emissive}
            emissiveIntensity={selected ? 0.4 : 0}
          />
        </mesh>
      ) : null}

      {selected ? (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[0.38, 0.5, 28]} />
          <meshBasicMaterial
            color="#ffc24b"
            transparent
            opacity={0.85}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>
      ) : null}
    </group>
  );
}

function Stage({ accent }: { accent: string }) {
  return (
    <group position={[0, 0, -11.4]}>
      <mesh position={[0, 0.42, 0]}>
        <boxGeometry args={[22, 0.84, 4.4]} />
        <meshStandardMaterial color="#090910" roughness={0.6} metalness={0.35} />
      </mesh>
      <mesh position={[0, 0.86, 2.15]}>
        <boxGeometry args={[22, 0.05, 0.08]} />
        <meshBasicMaterial color={accent} toneMapped={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 4.6]}>
        <planeGeometry args={[22, 5]} />
        <meshBasicMaterial color={accent} transparent opacity={0.035} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Room({ accent, accent2 }: { accent: string; accent2: string }) {
  const bars = [-7, -2, 3, 8];
  return (
    <group>
      <mesh position={[0, -0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[70, 70]} />
        <meshStandardMaterial color="#07070c" roughness={0.75} metalness={0.35} />
      </mesh>

      <mesh position={[0, 8, -18.6]}>
        <boxGeometry args={[38, 18, 1]} />
        <meshStandardMaterial color="#08080e" roughness={0.95} />
      </mesh>
      <mesh position={[-15.2, 7, -4]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[34, 16, 1]} />
        <meshStandardMaterial color="#090910" roughness={0.9} />
      </mesh>
      <mesh position={[15.2, 7, -4]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[34, 16, 1]} />
        <meshStandardMaterial color="#090910" roughness={0.9} />
      </mesh>

      {bars.map((z, index) => (
        <group key={z}>
          <mesh position={[-14.6, 3.1, z]}>
            <boxGeometry args={[0.08, 5.4, 0.12]} />
            <meshBasicMaterial
              color={index % 2 === 0 ? accent : accent2}
              transparent
              opacity={0.7}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[14.6, 3.1, z]}>
            <boxGeometry args={[0.08, 5.4, 0.12]} />
            <meshBasicMaterial
              color={index % 2 === 0 ? accent2 : accent}
              transparent
              opacity={0.7}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      <mesh position={[-9.9, 1.2, -8.9]} rotation={[0, 0.35, 0]}>
        <boxGeometry args={[1.6, 4.6, 1.2]} />
        <meshStandardMaterial color="#0b0b12" roughness={0.8} />
      </mesh>
      <mesh position={[9.9, 1.2, -8.9]} rotation={[0, -0.35, 0]}>
        <boxGeometry args={[1.6, 4.6, 1.2]} />
        <meshStandardMaterial color="#0b0b12" roughness={0.8} />
      </mesh>

      <mesh position={[-5.5, 6, -9]}>
        <coneGeometry args={[5.4, 12, 24, 1, true]} />
        <meshBasicMaterial
          color={accent}
          transparent
          opacity={0.035}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[5.5, 6, -9]}>
        <coneGeometry args={[5.4, 12, 24, 1, true]} />
        <meshBasicMaterial
          color={accent2}
          transparent
          opacity={0.03}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function AisleLights({ accent }: { accent: string }) {
  return (
    <group>
      {SEAT_ROWS.map((_, index) => (
        <group key={index}>
          <mesh position={[-10.4, index * 0.12 + 0.04, rowZ(index)]}>
            <boxGeometry args={[0.1, 0.02, 0.5]} />
            <meshBasicMaterial color={accent} toneMapped={false} />
          </mesh>
          <mesh position={[10.4, index * 0.12 + 0.04, rowZ(index)]}>
            <boxGeometry args={[0.1, 0.02, 0.5]} />
            <meshBasicMaterial color={accent} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function ScreenBloom({ accent }: { accent: string }) {
  return (
    <mesh position={[0, 3.2, -12.1]}>
      <planeGeometry args={[21, 11]} />
      <meshBasicMaterial
        color={accent}
        transparent
        opacity={0.07}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}
