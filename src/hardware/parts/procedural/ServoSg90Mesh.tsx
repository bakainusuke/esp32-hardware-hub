'use client';

import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { useWorkbenchStore } from '@/store/useWorkbenchStore';
import { MM_TO_UNIT, type PartDefinition } from '../types';

interface ServoSg90MeshProps {
  partDef: PartDefinition;
  label: string;
  angleDeg: number;
  highlightedPins: Set<string>;
}

export function ServoSg90Mesh({
  partDef,
  label,
  angleDeg,
  highlightedPins,
}: ServoSg90MeshProps) {
  const hornRef = useRef<THREE.Group>(null);
  const showAllLabels = useWorkbenchStore((s) => s.showAllLabels);
  const [wMm, , dMm] = partDef.dimensionsMm;
  const w = wMm * MM_TO_UNIT;
  const d = dMm * MM_TO_UNIT;

  useFrame((_, delta) => {
    if (!hornRef.current) return;
    // Map 0..180 deg to -90..+90 deg around Y shaft
    const targetRad = THREE.MathUtils.degToRad(angleDeg - 90);
    hornRef.current.rotation.y = THREE.MathUtils.damp(
      hornRef.current.rotation.y,
      targetRad,
      10,
      delta
    );
  });

  return (
    <group>
      {/* Translucent blue SG90 housing */}
      <mesh position={[0, 1.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, 2.24, d]} />
        <meshStandardMaterial
          color="#0284C7"
          roughness={0.32}
          metalness={0.1}
          transparent
          opacity={0.9}
        />
      </mesh>

      {/* Mounting flanges */}
      <mesh position={[0, 1.55, 0]} castShadow>
        <boxGeometry args={[w, 0.2, 3.2]} />
        <meshStandardMaterial color="#0369A1" roughness={0.4} />
      </mesh>

      {/* Gearbox top boss */}
      <mesh position={[0, 2.42, 0.55]} castShadow>
        <cylinderGeometry args={[0.56, 0.56, 0.36, 20]} />
        <meshStandardMaterial color="#0284C7" roughness={0.3} />
      </mesh>

      {/* Output spline shaft */}
      <mesh position={[0, 2.7, 0.55]} castShadow>
        <cylinderGeometry args={[0.2, 0.2, 0.32, 16]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.35} />
      </mesh>

      {/* Rotating white Servo Horn */}
      <group ref={hornRef} position={[0, 2.86, 0.55]}>
        <mesh position={[0, 0, 0.65]} castShadow>
          <boxGeometry args={[0.38, 0.16, 1.55]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.35} metalness={0.05} />
        </mesh>
        <mesh castShadow>
          <cylinderGeometry args={[0.3, 0.3, 0.18, 16]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.35} />
        </mesh>
        {/* Tip indicator dot */}
        <mesh position={[0, 0.1, 1.25]}>
          <sphereGeometry args={[0.08, 12, 12]} />
          <meshBasicMaterial color="#EAB308" />
        </mesh>
      </group>

      {/* 3-pin connector dock at +Z */}
      <mesh position={[0, 0.35, 1.48]} castShadow>
        <boxGeometry args={[0.85, 0.35, 0.45]} />
        <meshStandardMaterial color="#0F172A" roughness={0.7} />
      </mesh>
      {Object.entries(partDef.pins).map(([pinName, pin]) => {
        const isActive = highlightedPins.has(pinName);
        return (
          <mesh
            key={pinName}
            position={[
              pin.posMm[0] * MM_TO_UNIT,
              pin.posMm[1] * MM_TO_UNIT - 0.1,
              pin.posMm[2] * MM_TO_UNIT,
            ]}
          >
            <boxGeometry args={[0.08, 0.25, 0.08]} />
            <meshStandardMaterial
              color={isActive ? '#FDE047' : '#D4AF37'}
              emissive={isActive ? '#EAB308' : '#000000'}
              emissiveIntensity={isActive ? 1.8 : 0}
              metalness={0.85}
            />
          </mesh>
        );
      })}

      {showAllLabels && (
        <Html
          position={[0, 0.05, d * 0.85]}
          center
          zIndexRange={[4, 0]}
          distanceFactor={15}
          style={{ pointerEvents: 'none' }}
        >
          <div className="whitespace-nowrap rounded-full border border-white/90 bg-white/80 px-2.5 py-0.5 font-mono text-[10px] font-medium text-slate-800 shadow-md backdrop-blur-xl">
            {label} · {Math.round(angleDeg)}°
          </div>
        </Html>
      )}
    </group>
  );
}
