import fs from 'node:fs/promises';
import path from 'node:path';
import { PARTS_REGISTRY } from '@/hardware/parts/registry';
import { buildFileLineWireMap } from './codeRefs';
import { POWER_SIGNAL_TYPES, ProjectProfileSchema, type FirmwareFileEntry } from './schema';
import { scanFirmwareTreeForSecrets, type FirmwareScanEntry } from './security';

export interface ProjectValidationResult {
  slug: string;
  ok: boolean;
  errors: string[];
  warnings: string[];
}

async function collectFirmwareEntries(
  dir: string,
  rootDir: string
): Promise<FirmwareScanEntry[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const list: FirmwareScanEntry[] = [];

  for (const entry of entries) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      list.push(...(await collectFirmwareEntries(abs, rootDir)));
    } else if (entry.isFile()) {
      const stat = await fs.stat(abs);
      const rel = path.relative(rootDir, abs).replace(/\\/g, '/');
      const content = await fs.readFile(abs, 'utf8');
      list.push({ path: rel, content, sizeBytes: stat.size });
    }
  }
  return list;
}

export async function validateSingleProjectDir(
  projectDir: string,
  publicDir: string
): Promise<ProjectValidationResult> {
  const slug = path.basename(projectDir);
  const errors: string[] = [];
  const warnings: string[] = [];

  let rawJson: unknown;
  try {
    const text = await fs.readFile(path.join(projectDir, 'project.json'), 'utf8');
    rawJson = JSON.parse(text);
  } catch (err) {
    return {
      slug,
      ok: false,
      errors: [`Cannot read/parse project.json: ${(err as Error).message}`],
      warnings,
    };
  }

  const parsed = ProjectProfileSchema.safeParse(rawJson);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      errors.push(`Schema [${issue.path.join('.')}]: ${issue.message}`);
    }
    return { slug, ok: false, errors, warnings };
  }

  const profile = parsed.data;
  if (profile.slug !== slug) {
    errors.push(`Folder name "${slug}" does not match project.json slug "${profile.slug}".`);
  }

  // Check article.mdx existence
  try {
    const mdxStat = await fs.stat(path.join(projectDir, 'article.mdx'));
    if (mdxStat.size === 0) errors.push('article.mdx is empty.');
  } catch {
    errors.push('Missing article.mdx.');
  }

  // Validate parts against PARTS_REGISTRY
  const instanceMap = new Map<string, string>();
  for (const part of profile.parts) {
    if (instanceMap.has(part.instanceId)) {
      errors.push(`Duplicate part instanceId "${part.instanceId}".`);
      continue;
    }
    const def = PARTS_REGISTRY[part.partId];
    if (!def) {
      errors.push(`Unknown partId "${part.partId}" in parts/registry.ts.`);
      continue;
    }
    instanceMap.set(part.instanceId, part.partId);

    if (def.model?.glbPath) {
      const glbAbs = path.join(publicDir, def.model.glbPath.replace(/^\/+/, ''));
      try {
        await fs.access(glbAbs);
      } catch {
        warnings.push(`Declared glbPath "${def.model.glbPath}" missing (procedural fallback active).`);
      }
    }
  }

  // Validate wires: endpoints, pins, duplicate IDs, GPIO signal collisions
  const wireIds = new Set<string>();
  const usedSignalPins = new Map<string, string>();
  const sharedBusTypes = new Set(['i2c']);

  for (const wire of profile.wires) {
    if (wireIds.has(wire.id)) {
      errors.push(`Duplicate wire id "${wire.id}".`);
    }
    wireIds.add(wire.id);

    for (const [side, endpoint] of [
      ['from', wire.from],
      ['to', wire.to],
    ] as const) {
      const partId = instanceMap.get(endpoint.part);
      if (!partId) {
        errors.push(`Wire "${wire.id}" ${side}.part "${endpoint.part}" not found in parts[].`);
        continue;
      }
      const def = PARTS_REGISTRY[partId];
      if (!def?.pins[endpoint.pin]) {
        errors.push(
          `Wire "${wire.id}" ${side}.pin "${endpoint.pin}" does not exist on "${partId}".`
        );
      }
    }

    if (!POWER_SIGNAL_TYPES.has(wire.signalType) && !sharedBusTypes.has(wire.signalType)) {
      for (const endpoint of [wire.from, wire.to]) {
        const key = `${endpoint.part}.${endpoint.pin}`;
        const existingWire = usedSignalPins.get(key);
        if (existingWire) {
          errors.push(
            `Signal pin collision on "${key}" between wires "${existingWire}" and "${wire.id}".`
          );
        } else {
          usedSignalPins.set(key, wire.id);
        }
      }
    }
  }

  // Validate interaction targets
  for (const interaction of profile.interactions ?? []) {
    if (!instanceMap.has(interaction.target.part)) {
      errors.push(
        `Interaction "${interaction.id}" target.part "${interaction.target.part}" not found in parts[].`
      );
    }
    if (interaction.kind === 'toggle') {
      for (const extra of interaction.alsoTargets ?? []) {
        if (!instanceMap.has(extra.part)) {
          errors.push(
            `Interaction "${interaction.id}" alsoTargets part "${extra.part}" not found in parts[].`
          );
        }
      }
      if (interaction.triggerPart && !instanceMap.has(interaction.triggerPart)) {
        errors.push(
          `Interaction "${interaction.id}" triggerPart "${interaction.triggerPart}" not found in parts[].`
        );
      }
    }
  }

  // Validate firmware files, secrets & codeRefs
  const firmwareDir = path.join(projectDir, 'firmware');
  try {
    const entries = await collectFirmwareEntries(firmwareDir, firmwareDir);
    if (entries.length === 0) {
      errors.push('firmware/ directory contains no files.');
    } else {
      const secretErrors = scanFirmwareTreeForSecrets(entries);
      errors.push(...secretErrors);

      const fwFiles: Pick<FirmwareFileEntry, 'path' | 'content'>[] = entries.map((e) => ({
        path: e.path,
        content: e.content,
      }));
      const codeRefResult = buildFileLineWireMap(fwFiles, profile.wires);
      errors.push(...codeRefResult.errors);
    }
  } catch (err) {
    errors.push(`Cannot read firmware/ directory: ${(err as Error).message}`);
  }

  return { slug, ok: errors.length === 0, errors, warnings };
}

export async function validateAllProjects(
  rootDir = process.cwd()
): Promise<ProjectValidationResult[]> {
  const projectsRoot = path.join(rootDir, 'content', 'projects');
  const publicDir = path.join(rootDir, 'public');
  const entries = await fs.readdir(projectsRoot, { withFileTypes: true });
  const dirs = entries
    .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
    .map((e) => path.join(projectsRoot, e.name))
    .sort();

  return Promise.all(dirs.map((d) => validateSingleProjectDir(d, publicDir)));
}
