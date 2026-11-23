import type React from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { OrbitControls, ContactShadows } from "@react-three/drei";
import type { DesignState } from "@/lib/fw/types";
import { MATERIALS } from "@/lib/fw/template";

const T = 0.018; // board thickness (m)

function Board({ p, s, color }: { p: [number, number, number]; s: [number, number, number]; color: string }) {
  return (
    <mesh position={p} castShadow receiveShadow>
      <boxGeometry args={s} />
      <meshStandardMaterial color={color} roughness={0.75} />
    </mesh>
  );
}

function Shelving({ d }: { d: DesignState }) {
  const W = d.width / 100, H = d.height / 100, D = d.depth / 100;
  const color = d.material === "painted-mdf" ? d.colour : MATERIALS[d.material].color;
  const boards: React.ReactElement[] = [];
  const add = (p: [number, number, number], s: [number, number, number], k: string, c = color) =>
    boards.push(<Board key={k} p={p} s={s} color={c} />);
  add([-W / 2 + T / 2, H / 2, 0], [T, H, D], "l");
  add([W / 2 - T / 2, H / 2, 0], [T, H, D], "r");
  add([0, H - T / 2, 0], [W, T, D], "top");
  add([0, T / 2 + 0.04, 0], [W - 2 * T, T, D], "bottom");
  add([0, 0.02, -0.01], [W - 2 * T, 0.04, D - 0.02], "plinth");
  add([0, H / 2, -D / 2 + 0.003], [W - 2 * T, H - T, 0.006], "back");
  const bay = (W - 2 * T) / d.columns;
  for (let c = 1; c < d.columns; c++) add([-W / 2 + T + bay * c, H / 2, 0], [T, H - 2 * T, D], `div${c}`);
  const base = d.cupboards ? d.cupboardHeight / 100 : 0.04 + T;
  if (d.cupboards) {
    add([0, base, 0], [W - 2 * T, T, D], "cuptop");
    for (let c = 0; c < d.columns; c++) {
      const x = -W / 2 + T + bay * c + bay / 2;
      add([x, (base + 0.04) / 2 + 0.02, D / 2 + 0.01], [bay - 0.006, base - 0.05, T], `door${c}`);
      add([x + bay / 2 - 0.04, base - 0.08, D / 2 + 0.025], [0.012, 0.06, 0.012], `knob${c}`, "#3a2f28");
    }
  }
  const usable = H - T - base;
  for (let i = 1; i <= d.shelves; i++) {
    const y = base + (usable / (d.shelves + 1)) * i;
    add([0, y, 0.005], [W - 2 * T, T, D - 0.01], `s${i}`);
  }
  return <group>{boards}</group>;
}

function Snapshot({ design, onSnapshot }: { design: DesignState; onSnapshot: (dataUrl: string, design: DesignState) => void }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const t = setTimeout(() => { try { onSnapshot(gl.domElement.toDataURL("image/png"), design); } catch { /* ignore */ } }, 400);
    return () => clearTimeout(t);
  }, [design, gl, onSnapshot]);
  return null;
}

export default function Shelf3D({ design, onSnapshot }: { design: DesignState; onSnapshot?: (dataUrl: string, design: DesignState) => void }) {
  const H = design.height / 100;
  const dist = Math.max(design.width, design.height) / 100 * 1.6 + 1;
  return (
    <Canvas shadows gl={{ alpha: true, preserveDrawingBuffer: true }} style={{ background: "transparent" }} camera={{ position: [dist * 0.5, H * 0.7, dist], fov: 40 }}>
      <ambientLight intensity={0.6} />
      <directionalLight position={[3, 5, 4]} intensity={1.3} castShadow shadow-mapSize={[1024, 1024]} />
      <Shelving d={design} />
      {onSnapshot && <Snapshot design={design} onSnapshot={onSnapshot} />}
      <ContactShadows position={[0, 0, 0]} opacity={0.35} scale={8} blur={2.5} far={3} />
      <OrbitControls target={[0, H / 2, 0]} enablePan={false} minDistance={1} maxDistance={8} maxPolarAngle={Math.PI / 2} />
    </Canvas>
  );
}
