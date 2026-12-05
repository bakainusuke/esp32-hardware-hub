import fs from 'node:fs/promises';
import path from 'node:path';
import { zipSync, strToU8 } from 'fflate';
import { FORBIDDEN_FIRMWARE_DIRS, FORBIDDEN_FIRMWARE_FILENAMES } from '../src/lib/security';
import { ProjectProfileSchema, SIGNAL_LABELS } from '../src/lib/schema';

async function collectFiles(dir: string, rootDir: string): Promise<Record<string, Uint8Array>> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const out: Record<string, Uint8Array> = {};

  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (FORBIDDEN_FIRMWARE_DIRS.has(entry.name)) continue;
      Object.assign(out, await collectFiles(path.join(dir, entry.name), rootDir));
    } else if (entry.isFile()) {
      if (FORBIDDEN_FIRMWARE_FILENAMES.has(entry.name)) continue;
      const abs = path.join(dir, entry.name);
      const rel = path.relative(rootDir, abs).replace(/\\/g, '/');
      out[rel] = new Uint8Array(await fs.readFile(abs));
    }
  }
  return out;
}

export async function buildAllProjectZips(rootDir = process.cwd()): Promise<string[]> {
  const projectsRoot = path.join(rootDir, 'content', 'projects');
  const downloadsDir = path.join(rootDir, 'public', 'downloads');
  await fs.mkdir(downloadsDir, { recursive: true });

  const entries = await fs.readdir(projectsRoot, { withFileTypes: true });
  const built: string[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
    const slug = entry.name;
    const projectDir = path.join(projectsRoot, slug);
    const firmwareDir = path.join(projectDir, 'firmware');

    const profileRaw = JSON.parse(await fs.readFile(path.join(projectDir, 'project.json'), 'utf8'));
    const profile = ProjectProfileSchema.parse(profileRaw);

    const filesMap = await collectFiles(firmwareDir, firmwareDir);
    const en = profile.en;
    const pinoutLines = [
      `# ${en?.title ?? profile.title} (${profile.chip})`,
      '',
      `Framework: ${profile.framework}`,
      '',
      '## Pinout',
      '| Wire | From | To | Signal | Note |',
      '| :--- | :--- | :--- | :--- | :--- |',
      ...profile.wires.map((w) => {
        const wEn = en?.wires?.[w.id];
        const label = wEn?.label ?? w.label;
        const note = wEn?.powerNote ?? w.powerNote ?? wEn?.tooltip ?? w.tooltip;
        return `| ${label} | ${w.from.part}.${w.from.pin} | ${w.to.part}.${w.to.pin} | ${SIGNAL_LABELS[w.signalType]} | ${note} |`;
      }),
      '',
    ];
    filesMap['PINOUT.md'] = strToU8(pinoutLines.join('\n'));

    const zipped = zipSync(filesMap, { level: 6 });
    const outPath = path.join(downloadsDir, `${slug}.zip`);
    await fs.writeFile(outPath, zipped);
    built.push(outPath);
    console.log(`[ZIP] ${slug}.zip (${zipped.byteLength} bytes)`);
  }

  return built;
}

const isCliEntry = process.argv[1]?.endsWith('build-zips.ts');
if (isCliEntry) {
  buildAllProjectZips().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
