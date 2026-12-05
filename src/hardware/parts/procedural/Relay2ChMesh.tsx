'use client';

import { Html } from '@react-three/drei';
import { useWorkbenchStore } from '@/store/useWorkbenchStore';
import { MM_TO_UNIT, type PartDefinition } from '../types';

interface Relay2ChMeshProps {
  partDef: PartDefinition;
  label: string;
  ch1Active: boolean;
  ch2Active: boolean;
  highlightedPins: Set<string>;
}

export function Relay2ChMesh({
  partDef,
  label,
  ch1Active,
  ch2Active,
  highlightedPins,
}: Relay2ChMeshProps) {
  const showAllLabels = useWorkbenchStore((s) => s.showAllLabels);
  const [wMm, , dMm] = partDef.dimensionsMm;
  const w = wMm * MM_TO_UNIT;
  const d = dMm * MM_TO_UNIT;

  return (
    <group>
      {/* Base PCB */}
      <mesh position={[0, 1.8 * MM_TO_UNIT, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, 1.8 * MM_TO_UNIT, d]} />
        <meshStandardMaterial color="#1E293B" roughness={0.55} metalness={0.2} />
      </mesh>

      {/* Two signature blue Songle relay cubes */}
      {[-9.5, 9.5].map((xMm, idx) => (
        <mesh
          key={xMm}
          position={[xMm * MM_TO_UNIT, 10.5 * MM_TO_UNIT, -3 * MM_TO_UNIT]}
          castShadow
        >
          <boxGeometry args={[15.2 * MM_TO_UNIT, 15.5 * MM_TO_UNIT, 19 * MM_TO_UNIT]} />
          <meshStandardMaterial
            color={idx === 0 && ch1Active ? '#0284C7' : idx === 1 && ch2Active ? '#0284C7' : '#0369A1'}
            roughness={0.35}
            metalness={0.1}
          />
        </mesh>
      ))}

      {/* Green screw terminal blocks at -Z */}
      {[-9.5, 9.5].map((xMm) => (
        <mesh
          key={`term-${xMm}`}
          position={[xMm * MM_TO_UNIT, 7.2 * MM_TO_UNIT, -20.5 * MM_TO_UNIT]}
          castShadow
        >
          <boxGeometry args={[15.5 * MM_TO_UNIT, 9.5 * MM_TO_UNIT, 8 * MM_TO_UNIT]} />
          <meshStandardMaterial color="#15803D" roughness={0.45} />
        </mesh>
      ))}

      {/* Control 4-pin header block at +Z */}
      <mesh position={[0, 4.2 * MM_TO_UNIT, 21.5 * MM_TO_UNIT]} castShadow>
        <boxGeometry args={[11 * MM_TO_UNIT, 3.0 * MM_TO_UNIT, 3.0 * MM_TO_UNIT]} />
        <meshStandardMaterial color="#0A0D12" roughness={0.75} />
      </mesh>

      {/* CH1 & CH2 Status LEDs */}
      {[
        { xMm: -6.5, active: ch1Active, name: 'IN1' },
        { xMm: 6.5, active: ch2Active, name: 'IN2' },
      ].map((led) => (
        <group key={led.name} position={[led.xMm * MM_TO_UNIT, 3.2 * MM_TO_UNIT, 14 * MM_TO_UNIT]}>
          <mesh>
            <boxGeometry args={[0.22, 0.14, 0.16]} />
            <meshStandardMaterial
              color={led.active ? '#22C55E' : '#334155'}
              emissive={led.active ? '#22C55E' : '#000000'}
              emissiveIntensity={led.active ? 2.4 : 0}
              roughness={0.3}
            />
          </mesh>
          {led.active && <pointLight color="#22C55E" intensity={0.45} distance={1.8} />}
        </group>
      ))}

      {/* Pins */}
      {Object.entries(partDef.pins).map(([pinName, pin]) => {
        const isActive = highlightedPins.has(pinName);
        return (
          <mesh
            key={pinName}
            position={[
              pin.posMm[0] * MM_TO_UNIT,
              pin.posMm[1] * MM_TO_UNIT - 0.12,
              pin.posMm[2] * MM_TO_UNIT,
            ]}
          >
            <boxGeometry args={[0.08, 0.3, 0.08]} />
            <meshStandardMaterial
              color={isActive ? '#FDE047' : '#D4AF37'}
              emissive={isActive ? '#F59E0B' : '#000000'}
              emissiveIntensity={isActive ? 1.8 : 0}
              metalness={0.85}
              roughness={0.25}
            />
          </mesh>
        );
      })}

      {showAllLabels && (
        <Html
          position={[0, 0.05, d * 0.6]}
          center
          zIndexRange={[4, 0]}
          distanceFactor={15}
          style={{ pointerEvents: 'none' }}
        >
          <div className="whitespace-nowrap rounded-full border border-white/90 bg-white/80 px-2.5 py-0.5 font-mono text-[10px] font-medium text-slate-800 shadow-md backdrop-blur-xl">
            {label}
          </div>
        </Html>
      )}
    </group>
  );
}
