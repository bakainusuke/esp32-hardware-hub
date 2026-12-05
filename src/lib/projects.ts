import fs from 'node:fs/promises';
import path from 'node:path';
import {
  ProjectProfileSchema,
  type FirmwareFileEntry,
  type ProjectProfile,
  type ResolvedLocation,
} from './schema';
import { buildFileLineWireMap } from './codeRefs';
import { scanFirmwareTreeForSecrets } from './security';

const PROJECTS_ROOT = path.join(process.cwd(), 'content', 'projects');

const EXT_LANG_MAP: Record<string, string> = {
  '.ino': 'cpp',
  '.cpp': 'cpp',
  '.cc': 'cpp',
  '.cxx': 'cpp',
  '.hpp': 'cpp',
  '.h': 'cpp',
  '.c': 'c',
  '.txt': 'cmake',
  '.cmake': 'cmake',
  '.json': 'json',
  '.ini': 'ini',
  '.md': 'markdown',
};

function inferLang(filePath: string): string {
  const base = path.basename(filePath);
  if (base === 'CMakeLists.txt') return 'cmake';
  const ext = path.extname(filePath).toLowerCase();
  return EXT_LANG_MAP[ext] ?? 'cpp';
}

async function readFirmwareFilesRecursive(dir: string, rootDir: string): Promise<FirmwareFileEntry[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const results: FirmwareFileEntry[] = [];

  for (const entry of entries) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const nested = await readFirmwareFilesRecursive(abs, rootDir);
      results.push(...nested);
    } else if (entry.isFile()) {
      const rel = path.relative(rootDir, abs).replace(/\\/g, '/');
      const content = await fs.readFile(abs, 'utf8');
      results.push({
        path: rel,
        content,
        lang: inferLang(rel),
      });
    }
  }

  return results.sort((a, b) => {
    const score = (p: string) =>
      p.endsWith('.ino') || p.endsWith('app_main.cpp') || p.endsWith('main.cpp')
        ? 0
        : p.endsWith('.h') || p.endsWith('.hpp')
        ? 1
        : 2;
    const diff = score(a.path) - score(b.path);
    return diff !== 0 ? diff : a.path.localeCompare(b.path);
  });
}

export interface LoadedProject {
  profile: ProjectProfile;
  articleMdx: string;
  articleEnMdx: string;
  firmwareFiles: FirmwareFileEntry[];
  lineToWiresByFile: Record<string, Record<number, string[]>>;
  wireLocations: Record<string, ResolvedLocation[]>;
  hasPreviewPng: boolean;
}

export async function getAllProjectSlugs(): Promise<string[]> {
  try {
    const entries = await fs.readdir(PROJECTS_ROOT, { withFileTypes: true });
    return entries
      .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
  } catch {
    return [];
  }
}

export async function loadProjectBySlug(slug: string): Promise<LoadedProject | null> {
  const projectDir = path.join(PROJECTS_ROOT, slug);
  try {
    const jsonRaw = await fs.readFile(path.join(projectDir, 'project.json'), 'utf8');
    const profile = ProjectProfileSchema.parse(JSON.parse(jsonRaw));
    const articleMdx = await fs.readFile(path.join(projectDir, 'article.mdx'), 'utf8');
    let articleEnMdx = articleMdx;
    try {
      articleEnMdx = await fs.readFile(path.join(projectDir, 'article.en.mdx'), 'utf8');
    } catch {
      articleEnMdx = articleMdx;
    }
    const firmwareDir = path.join(projectDir, 'firmware');
    const firmwareFiles = await readFirmwareFilesRecursive(firmwareDir, firmwareDir);

    const secretIssues = scanFirmwareTreeForSecrets(
      firmwareFiles.map((f) => ({
        path: f.path,
        content: f.content,
        sizeBytes: Buffer.byteLength(f.content, 'utf8'),
      }))
    );
    if (secretIssues.length > 0) {
      throw new Error(`Security check failed for ${slug}: ${secretIssues.join('; ')}`);
    }

    const { lineToWiresByFile, wireLocations } = buildFileLineWireMap(
      firmwareFiles,
      profile.wires
    );

    let hasPreviewPng = false;
    try {
      await fs.access(path.join(projectDir, 'preview.png'));
      hasPreviewPng = true;
    } catch {
      hasPreviewPng = false;
    }

    return {
      profile,
      articleMdx,
      articleEnMdx,
      firmwareFiles,
      lineToWiresByFile,
      wireLocations,
      hasPreviewPng,
    };
  } catch {
    return null;
  }
}

export async function loadAllProjects(): Promise<LoadedProject[]> {
  const slugs = await getAllProjectSlugs();
  const loaded = await Promise.all(slugs.map((s) => loadProjectBySlug(s)));
  return loaded.filter((p): p is LoadedProject => p !== null);
}
