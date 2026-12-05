import { loadAllProjects } from './projects';
import { highlightFirmwareFiles, type HighlightedFirmwareFile } from './highlight';
import type { ProjectProfile, ResolvedLocation } from './schema';

export interface StudioProjectItem {
  profile: ProjectProfile;
  files: HighlightedFirmwareFile[];
  wireLocations: Record<string, ResolvedLocation[]>;
  articleMdx: string;
  articleEnMdx: string;
}

export async function loadAllStudioProjects(): Promise<StudioProjectItem[]> {
  const projects = await loadAllProjects();
  return Promise.all(
    projects.map(async (proj) => ({
      profile: proj.profile,
      files: await highlightFirmwareFiles(proj.firmwareFiles, proj.lineToWiresByFile),
      wireLocations: proj.wireLocations,
      articleMdx: proj.articleMdx,
      articleEnMdx: proj.articleEnMdx,
    }))
  );
}
