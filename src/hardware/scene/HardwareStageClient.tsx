'use client';

import dynamic from 'next/dynamic';
import type { ProjectProfile, ResolvedLocation } from '@/lib/schema';

const HardwareCanvas = dynamic(() => import('./HardwareCanvas'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-[#EEF2F7]">
      <div className="h-9 w-9 animate-spin rounded-full border-2 border-slate-300 border-t-[#007AFF]" />
    </div>
  ),
});

interface HardwareStageClientProps {
  project: ProjectProfile;
  wireLocations: Record<string, ResolvedLocation[]>;
}

export function HardwareStageClient({ project, wireLocations }: HardwareStageClientProps) {
  return <HardwareCanvas project={project} wireLocations={wireLocations} />;
}
