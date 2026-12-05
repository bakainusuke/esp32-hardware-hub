'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { Html } from '@react-three/drei';
import { SIGNAL_LABELS, WIRE_COLORS, type ResolvedLocation, type WireDefinition } from '@/lib/schema';
import { useWorkbenchStore } from '@/store/useWorkbenchStore';
import { computeWireCurve } from './computeWireCurve';
import type { PartPlacement } from '@/lib/schema';

interface WireMeshProps {
  wire: WireDefinition;
  partsById: Map<string, PartPlacement>;
  laneIndex: number;
  totalWires: number;
  locations: ResolvedLocation[];
}

function DupointBoot({ position, normal }: { position: THREE.Vector3; normal: THREE.Vector3 }) {
  const quaternion = useMemo(() => {
    const q = new THREE.Quaternion();
    q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal.clone().normalize());
    return q;
  }, [normal]);

  return (
    <mesh
      position={position.clone().addScaledVector(normal, 0.42)}
      quaternion={quaternion}
      castShadow
    >
      <boxGeometry args={[0.24, 0.85, 0.24]} />
      <meshStandardMaterial color="#0F172A" roughness={0.65} metalness={0.15} />
    </mesh>
  );
}

export function WireMesh({
  wire,
  partsById,
  laneIndex,
  totalWires,
  locations,
}: WireMeshProps) {
  const hoveredWireId = useWorkbenchStore((s) => s.hoveredWireId);
  const pinnedWireId = useWorkbenchStore((s) => s.pinnedWireId);
  const showAllLabels = useWorkbenchStore((s) => s.showAllLabels);
  const setHoveredWire = useWorkbenchStore((s) => s.setHoveredWire);
  const togglePinnedWire = useWorkbenchStore((s) => s.togglePinnedWire);

  const computed = useMemo(
    () => computeWireCurve(wire, partsById, laneIndex, totalWires),
    [wire, partsById, laneIndex, totalWires]
  );

  const visualGeo = useMemo(() => {
    if (!computed) return null;
    return new THREE.TubeGeometry(computed.curve, 44, 0.082, 10, false);
  }, [computed]);

  const hitGeo = useMemo(() => {
    if (!computed) return null;
    return new THREE.TubeGeometry(computed.curve, 24, 0.26, 8, false);
  }, [computed]);

  if (!computed || !visualGeo || !hitGeo) return null;

  const focusedWireId = pinnedWireId ?? hoveredWireId;
  const isActive = hoveredWireId === wire.id || pinnedWireId === wire.id;
  const isDimmed = focusedWireId !== null && !isActive;

  const baseColor = wire.color ?? WIRE_COLORS[wire.signalType];
  const firstCodeFile = locations[0]?.file ?? null;

  return (
    <group>
      <DupointBoot position={computed.startPos} normal={computed.startNormal} />
      <DupointBoot position={computed.endPos} normal={computed.endNormal} />

      {/* Visual wire tube */}
      <mesh
        geometry={visualGeo}
        scale={isActive ? [1, 1, 1] : [0.92, 0.92, 0.92]}
        castShadow
      >
        <meshStandardMaterial
          color={baseColor}
          emissive={baseColor}
          emissiveIntensity={isActive ? 0.85 : wire.signalType === 'gnd' ? 0.14 : 0.08}
          roughness={wire.signalType === 'gnd' ? 0.35 : 0.42}
          metalness={wire.signalType === 'gnd' ? 0.35 : 0.12}
          transparent={isDimmed}
          opacity={isDimmed ? 0.2 : 1}
        />
      </mesh>

      {/* Wider invisible hitbox for effortless hover & mobile tap */}
      <mesh
        geometry={hitGeo}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoveredWire(wire.id, '3d');
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          if (hoveredWireId === wire.id) {
            setHoveredWire(null);
          }
          document.body.style.cursor = 'auto';
        }}
        onClick={(e) => {
          e.stopPropagation();
          togglePinnedWire(wire.id, '3d', firstCodeFile);
        }}
      >
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Endpoint highlight spheres when active */}
      {isActive && (
        <>
          <mesh position={computed.startPos}>
            <sphereGeometry args={[0.17, 14, 14]} />
            <meshBasicMaterial color={baseColor} />
          </mesh>
          <mesh position={computed.endPos}>
            <sphereGeometry args={[0.17, 14, 14]} />
            <meshBasicMaterial color={baseColor} />
          </mesh>
        </>
      )}

      {/* Floating compact Light Liquid Glass connection badge */}
      {(isActive || showAllLabels) && (
        <Html
          position={[computed.apexPos.x, computed.apexPos.y + 0.45, computed.apexPos.z]}
          center
          zIndexRange={[5, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div className="max-w-[230px] rounded-2xl border border-white/90 bg-white/80 px-2.5 py-1.5 text-[11px] text-slate-900 shadow-[0_12px_28px_rgba(15,23,42,0.14)] backdrop-blur-xl">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-slate-900">
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: baseColor }}
                />
                {wire.from.pin} → {wire.to.pin}
              </span>
              <span className="rounded-full bg-[#007AFF]/12 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-[#0066CC]">
                {SIGNAL_LABELS[wire.signalType]}
              </span>
            </div>
            {isActive && locations.length > 0 && (
              <div className="mt-1 truncate font-mono text-[10px] text-slate-600">
                {locations[0].file}:{locations[0].lines[0]}
              </div>
            )}
          </div>
        </Html>
      )}
    </group>
  );
}
