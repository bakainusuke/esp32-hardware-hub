'use client';

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Grid, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { ProjectProfile, ResolvedLocation } from '@/lib/schema';
import { useWorkbenchStore, type CameraActionType } from '@/store/useWorkbenchStore';
import { PartRenderer } from '@/hardware/parts/PartRenderer';
import { WireMesh } from '@/hardware/wiring/WireMesh';

interface HardwareCanvasProps {
  project: ProjectProfile;
  wireLocations: Record<string, ResolvedLocation[]>;
}

const DEFAULT_CAMERA_POS: [number, number, number] = [2.2, 22.5, 33.5];
const DEFAULT_TARGET: [number, number, number] = [2.2, 0.2, 0];

function CameraRig({ action }: { action: { type: CameraActionType; tick: number } }) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls || action.tick === 0) return;

    if (action.type === 'reset') {
      controls.object.position.set(...DEFAULT_CAMERA_POS);
      controls.target.set(...DEFAULT_TARGET);
      controls.update();
      return;
    }

    const offset = new THREE.Vector3().subVectors(controls.object.position, controls.target);
    const factor = action.type === 'zoomIn' ? 0.78 : 1.25;
    const nextLength = THREE.MathUtils.clamp(offset.length() * factor, 9, 65);
    offset.setLength(nextLength);
    controls.object.position.copy(controls.target).add(offset);
    controls.update();
  }, [action]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={9}
      maxDistance={65}
      minPolarAngle={0.12}
      maxPolarAngle={Math.PI / 2 - 0.05}
      target={DEFAULT_TARGET}
    />
  );
}

export default function HardwareCanvas({ project, wireLocations }: HardwareCanvasProps) {
  const hoveredWireId = useWorkbenchStore((s) => s.hoveredWireId);
  const pinnedWireId = useWorkbenchStore((s) => s.pinnedWireId);
  const cameraAction = useWorkbenchStore((s) => s.cameraAction);
  const clearPinnedWire = useWorkbenchStore((s) => s.clearPinnedWire);

  const partsById = useMemo(
    () => new Map(project.parts.map((p) => [p.instanceId, p])),
    [project.parts]
  );

  const activeWireId = pinnedWireId ?? hoveredWireId;
  const activeWire = useMemo(
    () => project.wires.find((w) => w.id === activeWireId) ?? null,
    [project.wires, activeWireId]
  );

  const highlightedPinsByPart = useMemo(() => {
    const map = new Map<string, Set<string>>();
    if (!activeWire) return map;
    const add = (part: string, pin: string) => {
      if (!map.has(part)) map.set(part, new Set());
      map.get(part)!.add(pin);
    };
    add(activeWire.from.part, activeWire.from.pin);
    add(activeWire.to.part, activeWire.to.pin);
    return map;
  }, [activeWire]);

  return (
    <div className="h-full w-full bg-gradient-to-b from-[#B4C4DA] via-[#CBD7E6] to-[#E6ECF4]">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: DEFAULT_CAMERA_POS, fov: 38, near: 0.1, far: 180 }}
        onPointerMissed={() => clearPinnedWire()}
      >
        <color attach="background" args={['#BCCBE0']} />
        <fog attach="fog" args={['#BCCBE0', 28, 68]} />

        <hemisphereLight args={['#CBD5E1', '#F8FAFC', 0.65]} />
        <ambientLight intensity={1.1} />
        <directionalLight
          position={[14, 24, 16]}
          intensity={1.65}
          castShadow
          shadow-mapSize={[1024, 1024]}
        />
        <directionalLight position={[-14, 14, -10]} intensity={0.8} color="#BAE6FD" />

        {/* Bright Studio Desk fading into the deeper cool-slate horizon */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
          <planeGeometry args={[140, 140]} />
          <meshStandardMaterial color="#EEF2F7" roughness={0.9} metalness={0.02} />
        </mesh>

        <Grid
          position={[0, 0, 0]}
          args={[96, 96]}
          cellSize={1}
          cellThickness={0.55}
          cellColor="#C2CFE0"
          sectionSize={5}
          sectionThickness={1.05}
          sectionColor="#7E93AE"
          fadeDistance={48}
          infiniteGrid
        />

        <ContactShadows
          position={[0, 0.01, 0]}
          opacity={0.28}
          scale={34}
          blur={2.4}
          far={8}
          color="#0F172A"
        />

        <group>
          {project.parts.map((placement) => (
            <PartRenderer
              key={placement.instanceId}
              placement={placement}
              highlightedPins={highlightedPinsByPart.get(placement.instanceId) ?? new Set()}
              interactions={project.interactions}
            />
          ))}

          {project.wires.map((wire, idx) => (
            <WireMesh
              key={wire.id}
              wire={wire}
              partsById={partsById}
              laneIndex={idx}
              totalWires={project.wires.length}
              locations={wireLocations[wire.id] ?? []}
            />
          ))}
        </group>

        <CameraRig action={cameraAction} />
      </Canvas>
    </div>
  );
}
