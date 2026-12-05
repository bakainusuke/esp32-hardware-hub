'use client';

import * as THREE from 'three';
import type { InteractionDefinition, PartPlacement } from '@/lib/schema';
import { useWorkbenchStore } from '@/store/useWorkbenchStore';
import { PARTS_REGISTRY } from './registry';
import { MM_TO_UNIT } from './types';
import { GlbPart } from './GlbPart';
import { Esp32BoardMesh } from './procedural/Esp32BoardMesh';
import { Relay2ChMesh } from './procedural/Relay2ChMesh';
import { CopperTouchPadMesh } from './procedural/CopperTouchPadMesh';
import { ServoSg90Mesh } from './procedural/ServoSg90Mesh';

interface PartRendererProps {
  placement: PartPlacement;
  highlightedPins: Set<string>;
  interactions?: InteractionDefinition[];
}

export function PartRenderer({ placement, highlightedPins, interactions }: PartRendererProps) {
  const partDef = PARTS_REGISTRY[placement.partId];
  const simState = useWorkbenchStore((s) => s.simState);
  const toggleSimValue = useWorkbenchStore((s) => s.toggleSimValue);

  if (!partDef) return null;

  const partSim = simState[placement.instanceId] ?? {};
  const triggerInteraction = interactions?.find(
    (item): item is Extract<InteractionDefinition, { kind: 'toggle' }> =>
      item.kind === 'toggle' && item.triggerPart === placement.instanceId
  );

  const proceduralNode = (() => {
    switch (placement.partId) {
      case 'esp32-s3-devkit':
        return (
          <Esp32BoardMesh
            partDef={partDef}
            label={placement.label}
            variant="s3"
            highlightedPins={highlightedPins}
          />
        );
      case 'esp32-devkit-v1':
        return (
          <Esp32BoardMesh
            partDef={partDef}
            label={placement.label}
            variant="v1"
            highlightedPins={highlightedPins}
          />
        );
      case 'relay-2ch-5v':
        return (
          <Relay2ChMesh
            partDef={partDef}
            label={placement.label}
            ch1Active={Boolean(partSim.ch1)}
            ch2Active={Boolean(partSim.ch2)}
            highlightedPins={highlightedPins}
          />
        );
      case 'copper-touch-pad': {
        const isTouched = triggerInteraction
          ? Boolean(simState[triggerInteraction.target.part]?.[triggerInteraction.target.prop])
          : Boolean(partSim.active);
        return (
          <CopperTouchPadMesh
            partDef={partDef}
            label={placement.label}
            active={isTouched}
            highlightedPins={highlightedPins}
            onTrigger={
              triggerInteraction
                ? () =>
                    toggleSimValue(
                      triggerInteraction.target.part,
                      triggerInteraction.target.prop,
                      triggerInteraction.alsoTargets
                    )
                : undefined
            }
          />
        );
      }
      case 'servo-sg90':
        return (
          <ServoSg90Mesh
            partDef={partDef}
            label={placement.label}
            angleDeg={typeof partSim.angle === 'number' ? partSim.angle : 90}
            highlightedPins={highlightedPins}
          />
        );
      default:
        return (
          <mesh castShadow receiveShadow>
            <boxGeometry
              args={[
                partDef.dimensionsMm[0] * MM_TO_UNIT,
                partDef.dimensionsMm[1] * MM_TO_UNIT,
                partDef.dimensionsMm[2] * MM_TO_UNIT,
              ]}
            />
            <meshStandardMaterial color="#334155" roughness={0.6} />
          </mesh>
        );
    }
  })();

  const [rx, ry, rz] = placement.rotationDeg ?? [0, 0, 0];

  return (
    <group
      position={[
        placement.positionMm[0] * MM_TO_UNIT,
        placement.positionMm[1] * MM_TO_UNIT,
        placement.positionMm[2] * MM_TO_UNIT,
      ]}
      rotation={[
        THREE.MathUtils.degToRad(rx),
        THREE.MathUtils.degToRad(ry),
        THREE.MathUtils.degToRad(rz),
      ]}
    >
      {partDef.model?.glbPath ? (
        <GlbPart spec={partDef.model} simPartState={partSim} fallback={proceduralNode} />
      ) : (
        proceduralNode
      )}
    </group>
  );
}
