import * as THREE from 'three';
import type { PartPlacement } from '@/lib/schema';

/**
 * Authoring uses real millimeters; Three.js scene uses 1 unit = 10 mm.
 */
export const MM_TO_UNIT = 0.1;

export type PinKind = 'power' | 'gnd' | 'gpio' | 'touch' | 'pwm' | 'terminal';

export interface PinDefinition {
  posMm: [number, number, number];
  normal?: [number, number, number];
  kind: PinKind;
  label?: string;
}

export interface MovableNodeSpec {
  axis: 'x' | 'y' | 'z';
  pivotMm?: [number, number, number];
}

export interface GlbModelSpec {
  glbPath: string;
  scale?: number;
  offsetMm?: [number, number, number];
  rotationDeg?: [number, number, number];
  movableNodes?: Record<string, MovableNodeSpec>;
}

export interface PartDefinition {
  id: string;
  name: string;
  category: 'mcu' | 'actuator' | 'relay' | 'sensor';
  dimensionsMm: [number, number, number];
  pins: Record<string, PinDefinition>;
  model?: GlbModelSpec;
}

/**
 * Transform a part-local pin position and exit normal into world millimeter coordinates.
 */
export function getPinWorldTransformMm(
  placement: PartPlacement,
  partDef: PartDefinition,
  pinName: string
): { posMm: [number, number, number]; normal: [number, number, number] } {
  const pin = partDef.pins[pinName];
  if (!pin) {
    throw new Error(`Unknown pin "${pinName}" on part "${partDef.id}".`);
  }

  const [rx, ry, rz] = placement.rotationDeg ?? [0, 0, 0];
  const euler = new THREE.Euler(
    THREE.MathUtils.degToRad(rx),
    THREE.MathUtils.degToRad(ry),
    THREE.MathUtils.degToRad(rz),
    'XYZ'
  );

  const worldPos = new THREE.Vector3(...pin.posMm)
    .applyEuler(euler)
    .add(new THREE.Vector3(...placement.positionMm));

  const localNormal = new THREE.Vector3(...(pin.normal ?? [0, 1, 0])).normalize();
  const worldNormal = localNormal.applyEuler(euler).normalize();

  return {
    posMm: [worldPos.x, worldPos.y, worldPos.z],
    normal: [worldNormal.x, worldNormal.y, worldNormal.z],
  };
}
