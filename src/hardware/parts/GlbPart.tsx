'use client';

import React, { Component, Suspense, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { MM_TO_UNIT, type GlbModelSpec } from './types';

interface GlbErrorBoundaryProps {
  fallback: React.ReactNode;
  children: React.ReactNode;
}

interface GlbErrorBoundaryState {
  hasError: boolean;
}

class GlbErrorBoundary extends Component<GlbErrorBoundaryProps, GlbErrorBoundaryState> {
  state: GlbErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): GlbErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

interface GlbSceneProps {
  spec: GlbModelSpec;
  simPartState?: Record<string, boolean | number>;
}

function GlbSceneInner({ spec, simPartState }: GlbSceneProps) {
  const { scene } = useGLTF(spec.glbPath);
  const cloned = useMemo(() => scene.clone(true), [scene]);

  useFrame((_, delta) => {
    if (!spec.movableNodes) return;
    for (const [nodeName, cfg] of Object.entries(spec.movableNodes)) {
      const obj = cloned.getObjectByName(nodeName);
      if (!obj) continue;
      const angle = typeof simPartState?.angle === 'number' ? simPartState.angle : 90;
      const targetRad = THREE.MathUtils.degToRad(angle - 90);
      obj.rotation[cfg.axis] = THREE.MathUtils.damp(obj.rotation[cfg.axis], targetRad, 10, delta);
    }
  });

  const scale = spec.scale ?? 1;
  const offset = spec.offsetMm ?? [0, 0, 0];
  const rot = spec.rotationDeg ?? [0, 0, 0];

  return (
    <primitive
      object={cloned}
      scale={[scale, scale, scale]}
      position={[offset[0] * MM_TO_UNIT, offset[1] * MM_TO_UNIT, offset[2] * MM_TO_UNIT]}
      rotation={[
        THREE.MathUtils.degToRad(rot[0]),
        THREE.MathUtils.degToRad(rot[1]),
        THREE.MathUtils.degToRad(rot[2]),
      ]}
    />
  );
}

export function GlbPart({
  spec,
  simPartState,
  fallback,
}: {
  spec: GlbModelSpec;
  simPartState?: Record<string, boolean | number>;
  fallback: React.ReactNode;
}) {
  return (
    <GlbErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <GlbSceneInner spec={spec} simPartState={simPartState} />
      </Suspense>
    </GlbErrorBoundary>
  );
}
