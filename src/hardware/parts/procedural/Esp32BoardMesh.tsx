'use client';

import { Html } from '@react-three/drei';
import { useWorkbenchStore } from '@/store/useWorkbenchStore';
import { MM_TO_UNIT, type PartDefinition } from '../types';

interface Esp32BoardMeshProps {
  partDef: PartDefinition;
  label: string;
  variant: 's3' | 'v1';
  highlightedPins: Set<string>;
}

export function Esp32BoardMesh({ partDef, label, variant, highlightedPins }: Esp32BoardMeshProps) {
  const showAllLabels = useWorkbenchStore((s) => s.showAllLabels);
  const [wMm, , dMm] = partDef.dimensionsMm;
  const w = wMm * MM_TO_UNIT;
  const d = dMm * MM_TO_UNIT;
  const pcbThickness = 1.6 * MM_TO_UNIT;
  const headerTopY = 8.5 * MM_TO_UNIT;

  const isS3 = variant === 's3';
  const pcbColor = isS3 ? '#101826' : '#0F223A';
  const shieldColor = '#AEB8C4';

  return (
    <group>
      {/* Main PCB */}
      <mesh position={[0, 2.0 * MM_TO_UNIT, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, pcbThickness, d]} />
        <meshStandardMaterial color={pcbColor} roughness={0.55} metalness={0.25} />
      </mesh>

      {/* RF Shield */}
      <mesh position={[0, 4.4 * MM_TO_UNIT, -d * 0.24]} castShadow>
        <boxGeometry args={[16 * MM_TO_UNIT, 3.2 * MM_TO_UNIT, 18 * MM_TO_UNIT]} />
        <meshStandardMaterial color={shieldColor} roughness={0.32} metalness={0.85} />
      </mesh>

      {/* PCB Antenna tip */}
      <mesh position={[0, 2.1 * MM_TO_UNIT, -d * 0.44]} castShadow>
        <boxGeometry args={[16 * MM_TO_UNIT, 1.4 * MM_TO_UNIT, 6.5 * MM_TO_UNIT]} />
        <meshStandardMaterial color="#182230" roughness={0.6} />
      </mesh>

      {/* Tactile BOOT & RST micro switches */}
      {[-5.2, 5.2].map((xMm) => (
        <group key={`btn-${xMm}`} position={[xMm * MM_TO_UNIT, 3.1 * MM_TO_UNIT, d * 0.28]}>
          <mesh castShadow>
            <boxGeometry args={[0.32, 0.14, 0.26]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.09, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 0.08, 12]} />
            <meshStandardMaterial color="#0F172A" roughness={0.5} />
          </mesh>
        </group>
      ))}

      {/* SMD USB-UART / LDO chip + Power LED */}
      <mesh position={[0, 2.9 * MM_TO_UNIT, d * 0.14]} castShadow>
        <boxGeometry args={[0.45, 0.12, 0.45]} />
        <meshStandardMaterial color="#111827" roughness={0.5} />
      </mesh>
      <mesh position={[-5.5 * MM_TO_UNIT, 2.95 * MM_TO_UNIT, d * 0.12]}>
        <boxGeometry args={[0.14, 0.08, 0.1]} />
        <meshStandardMaterial color="#22C55E" emissive="#22C55E" emissiveIntensity={1.6} />
      </mesh>

      {/* USB-C / Micro-USB Port facing +Z */}
      <mesh position={[isS3 ? -3.8 * MM_TO_UNIT : 0, 3.4 * MM_TO_UNIT, d * 0.47]} castShadow>
        <boxGeometry args={[9 * MM_TO_UNIT, 3.2 * MM_TO_UNIT, 7.5 * MM_TO_UNIT]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.25} metalness={0.9} />
      </mesh>
      {isS3 && (
        <mesh position={[4.5 * MM_TO_UNIT, 3.4 * MM_TO_UNIT, d * 0.47]} castShadow>
          <boxGeometry args={[7.5 * MM_TO_UNIT, 3.0 * MM_TO_UNIT, 6.5 * MM_TO_UNIT]} />
          <meshStandardMaterial color="#94A3B8" roughness={0.3} metalness={0.85} />
        </mesh>
      )}

      {/* Left & Right black header rails */}
      {[-11.43, 11.43].map((xMm) => (
        <mesh key={xMm} position={[xMm * MM_TO_UNIT, 4.2 * MM_TO_UNIT, 0]} castShadow>
          <boxGeometry args={[2.54 * MM_TO_UNIT, 3.2 * MM_TO_UNIT, d * 0.84]} />
          <meshStandardMaterial color="#0A0D12" roughness={0.75} />
        </mesh>
      ))}

      {/* Gold pins + active pin glow */}
      {Object.entries(partDef.pins).map(([pinName, pin]) => {
        const isActive = highlightedPins.has(pinName);
        return (
          <group
            key={pinName}
            position={[
              pin.posMm[0] * MM_TO_UNIT,
              headerTopY,
              pin.posMm[2] * MM_TO_UNIT,
            ]}
          >
            <mesh castShadow>
              <boxGeometry args={[0.075, 0.35, 0.075]} />
              <meshStandardMaterial
                color={isActive ? '#FDE047' : '#D4AF37'}
                emissive={isActive ? '#F59E0B' : '#000000'}
                emissiveIntensity={isActive ? 1.8 : 0}
                metalness={0.85}
                roughness={0.25}
              />
            </mesh>
            {isActive && (
              <mesh position={[0, 0.12, 0]}>
                <sphereGeometry args={[0.14, 14, 14]} />
                <meshBasicMaterial color="#FBBF24" transparent opacity={0.85} />
              </mesh>
            )}
          </group>
        );
      })}

      {/* Board caption only when Labels mode is toggled on */}
      {showAllLabels && (
        <Html
          position={[0, 0.05, d * 0.58]}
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
