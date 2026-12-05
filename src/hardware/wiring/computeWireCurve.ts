import * as THREE from 'three';
import type { PartPlacement, WireDefinition } from '@/lib/schema';
import { PARTS_REGISTRY } from '@/hardware/parts/registry';
import { getPinWorldTransformMm, MM_TO_UNIT } from '@/hardware/parts/types';

export interface ComputedWirePath {
  curve: THREE.CatmullRomCurve3;
  startPos: THREE.Vector3;
  startNormal: THREE.Vector3;
  endPos: THREE.Vector3;
  endNormal: THREE.Vector3;
  apexPos: THREE.Vector3;
}

/**
 * Compute a smooth CatmullRomCurve3 in Three.js scene units that rises clear of PCBs
 * and staggers parallel wires across subtle height lanes so wires do not overlap or clip.
 */
export function computeWireCurve(
  wire: WireDefinition,
  partsById: Map<string, PartPlacement>,
  laneIndex: number,
  totalWires: number
): ComputedWirePath | null {
  const fromPlacement = partsById.get(wire.from.part);
  const toPlacement = partsById.get(wire.to.part);
  if (!fromPlacement || !toPlacement) return null;

  const fromDef = PARTS_REGISTRY[fromPlacement.partId];
  const toDef = PARTS_REGISTRY[toPlacement.partId];
  if (!fromDef || !toDef) return null;

  const startXform = getPinWorldTransformMm(fromPlacement, fromDef, wire.from.pin);
  const endXform = getPinWorldTransformMm(toPlacement, toDef, wire.to.pin);

  const p0 = new THREE.Vector3(...startXform.posMm);
  const n0 = new THREE.Vector3(...startXform.normal).normalize();
  const pEnd = new THREE.Vector3(...endXform.posMm);
  const nEnd = new THREE.Vector3(...endXform.normal).normalize();

  const headerExitMm = 8.5;
  const p1 = p0.clone().addScaledVector(n0, headerExitMm);
  const pPreEnd = pEnd.clone().addScaledVector(nEnd, headerExitMm);

  const pointsMm: THREE.Vector3[] = [p0, p1];

  if (wire.route?.waypointsMm?.length) {
    for (const wp of wire.route.waypointsMm) {
      pointsMm.push(new THREE.Vector3(...wp));
    }
  } else {
    const boardTopY = Math.max(
      fromPlacement.positionMm[1] + fromDef.dimensionsMm[1],
      toPlacement.positionMm[1] + toDef.dimensionsMm[1],
      p1.y,
      pPreEnd.y
    );

    const laneHeightOffset = (laneIndex % 5) * 2.2;
    const clearanceY = boardTopY + (wire.route?.clearanceMm ?? 8 + laneHeightOffset);

    const dir = pPreEnd.clone().sub(p1);
    const perp = new THREE.Vector3(-dir.z, 0, dir.x);
    if (perp.lengthSq() > 0.001) {
      perp.normalize();
    }
    const lateralStagger = (laneIndex - (totalWires - 1) / 2) * 1.9;

    const mid1 = p1.clone().lerp(pPreEnd, 0.24);
    mid1.y = Math.max(mid1.y, clearanceY - 2.5);
    mid1.addScaledVector(perp, lateralStagger * 0.65);

    const apex = p1.clone().lerp(pPreEnd, 0.5);
    apex.y = clearanceY;
    apex.addScaledVector(perp, lateralStagger);

    const mid2 = p1.clone().lerp(pPreEnd, 0.76);
    mid2.y = Math.max(mid2.y, clearanceY - 2.5);
    mid2.addScaledVector(perp, lateralStagger * 0.65);

    pointsMm.push(mid1, apex, mid2);
  }

  pointsMm.push(pPreEnd, pEnd);

  const unitPoints = pointsMm.map((pt) => pt.multiplyScalar(MM_TO_UNIT));
  const curve = new THREE.CatmullRomCurve3(unitPoints, false, 'catmullrom', 0.42);

  return {
    curve,
    startPos: unitPoints[0],
    startNormal: n0,
    endPos: unitPoints[unitPoints.length - 1],
    endNormal: nEnd,
    apexPos: curve.getPoint(0.5),
  };
}
