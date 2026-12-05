'use client';

import { useState } from 'react';
import { Html } from '@react-three/drei';
import { useWorkbenchStore } from '@/store/useWorkbenchStore';
import { MM_TO_UNIT, type PartDefinition } from '../types';

interface CopperTouchPadMeshProps {
  partDef: PartDefinition;
  label: string;
  active: boolean;
  highlightedPins: Set<string>;
  onTrigger?: () => void;
}

export function CopperTouchPadMesh({
  partDef,
  label,
  active,
  highlightedPins,
  onTrigger,
}: CopperTouchPadMeshProps) {
  const [hovered, setHovered] = useState(false);
  const showAllLabels = useWorkbenchStore((s) => s.showAllLabels);
  const [wMm, , dMm] = partDef.dimensionsMm;
  const w = wMm * MM_TO_UNIT;
  const d = dMm * MM_TO_UNIT;
  const padActive = highlightedPins.has('PAD');

  return (
    <group
      onPointerOver={(e) => {
        if (!onTrigger) return;
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
      onClick={(e) => {
        if (!onTrigger) return;
        e.stopPropagation();
        onTrigger();
      }}
    >
      {/* Insulating backing board */}
      <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, 0.14, d]} />
        <meshStandardMaterial color="#1E293B" roughness={0.6} />
      </mesh>

      {/* Copper foil electrode plate */}
      <mesh position={[0, 0.21, 0]} castShadow receiveShadow>
        <boxGeometry args={[w * 0.82, 0.08, d * 0.82]} />
        <meshStandardMaterial
          color={active ? '#FBBF24' : '#D97706'}
          emissive={active ? '#F59E0B' : hovered ? '#92400E' : '#000000'}
          emissiveIntensity={active ? 1.15 : hovered ? 0.45 : 0}
          metalness={0.88}
          roughness={0.22}
        />
      </mesh>

      {/* Capacitive field halo ring when touched */}
      {active && (
        <mesh position={[0, 0.27, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.95, 1.25, 32]} />
          <meshBasicMaterial color="#A855F7" transparent opacity={0.75} />
        </mesh>
      )}

      {/* Solder tab pin */}
      <mesh position={[0, 0.24, -14.5 * MM_TO_UNIT]}>
        <boxGeometry args={[0.16, 0.12, 0.28]} />
        <meshStandardMaterial
          color={padActive ? '#FDE047' : '#D4AF37'}
          emissive={padActive ? '#A855F7' : '#000000'}
          emissiveIntensity={padActive ? 1.5 : 0}
          metalness={0.9}
          roughness={0.2}
        />
      </mesh>

      {(showAllLabels || hovered) && (
        <Html
          position={[0, 0.05, d * 0.65]}
          center
          zIndexRange={[4, 0]}
          distanceFactor={15}
          style={{ pointerEvents: 'none' }}
        >
          <div className="whitespace-nowrap rounded-full border border-white/90 bg-white/85 px-2.5 py-0.5 font-mono text-[10px] font-medium text-amber-700 shadow-md backdrop-blur-xl">
            {label} {onTrigger ? '· Click' : ''}
          </div>
        </Html>
      )}
    </group>
  );
}
