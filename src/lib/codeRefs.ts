import type { CodeRefMatch, FirmwareFileEntry, ResolvedLocation, WireDefinition } from './schema';

const MAX_RANGE_LINES = 35;

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function addWithContext(set: Set<number>, lineNumber: number, contextLines: number, totalLines: number) {
  const start = Math.max(1, lineNumber - contextLines);
  const end = Math.min(totalLines, lineNumber + contextLines);
  for (let i = start; i <= end; i += 1) {
    set.add(i);
  }
}

/**
 * Resolve a declarative CodeRefMatch against source text into sorted 1-based line numbers.
 */
export function resolveCodeRefLines(source: string, match: CodeRefMatch): number[] {
  const lines = source.split(/\r?\n/);
  const matched = new Set<number>();

  if (match.type === 'symbol') {
    const regex = new RegExp(`\\b${escapeRegex(match.value)}\\b`);
    const ctx = match.contextLines ?? 0;
    for (let i = 0; i < lines.length; i += 1) {
      if (regex.test(lines[i])) {
        addWithContext(matched, i + 1, ctx, lines.length);
      }
    }
  } else if (match.type === 'regex') {
    const regex = new RegExp(match.pattern);
    const ctx = match.contextLines ?? 0;
    for (let i = 0; i < lines.length; i += 1) {
      if (regex.test(lines[i])) {
        addWithContext(matched, i + 1, ctx, lines.length);
      }
    }
  } else if (match.type === 'range') {
    let i = 0;
    while (i < lines.length) {
      if (lines[i].includes(match.start)) {
        let j = i;
        while (j < lines.length && j - i < MAX_RANGE_LINES) {
          matched.add(j + 1);
          if (j > i && lines[j].includes(match.end)) {
            break;
          }
          if (j === i && lines[j].includes(match.end) && lines[j].indexOf(match.end, lines[j].indexOf(match.start) + match.start.length) !== -1) {
            break;
          }
          j += 1;
        }
        i = j + 1;
      } else {
        i += 1;
      }
    }
  } else if (match.type === 'anchor') {
    const startTag = `@wire:${match.tag}:start`;
    const endTag = `@wire:${match.tag}:end`;
    const singleTag = `@wire:${match.tag}`;
    let inBlock = false;
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      if (line.includes(startTag)) {
        inBlock = true;
        matched.add(i + 1);
      } else if (line.includes(endTag)) {
        matched.add(i + 1);
        inBlock = false;
      } else if (inBlock || line.includes(singleTag)) {
        matched.add(i + 1);
      }
    }
  }

  return Array.from(matched).sort((a, b) => a - b);
}

export interface FileLineWireResult {
  lineToWiresByFile: Record<string, Record<number, string[]>>;
  wireLocations: Record<string, ResolvedLocation[]>;
  errors: string[];
}

/**
 * Resolve all codeRefs across a project's firmware files and build bidirectional lookup maps.
 */
export function buildFileLineWireMap(
  files: Pick<FirmwareFileEntry, 'path' | 'content'>[],
  wires: WireDefinition[]
): FileLineWireResult {
  const fileMap = new Map(files.map((f) => [f.path, f.content]));
  const lineToWiresByFile: Record<string, Record<number, string[]>> = {};
  const wireLocations: Record<string, ResolvedLocation[]> = {};
  const errors: string[] = [];

  for (const f of files) {
    lineToWiresByFile[f.path] = {};
  }

  for (const wire of wires) {
    const perFileLines = new Map<string, Set<number>>();

    for (const ref of wire.codeRefs ?? []) {
      const content = fileMap.get(ref.file);
      if (content === undefined) {
        errors.push(`Wire "${wire.id}" references missing firmware file "${ref.file}".`);
        continue;
      }

      const resolved = resolveCodeRefLines(content, ref.match);
      if (resolved.length === 0) {
        errors.push(
          `Wire "${wire.id}" codeRef in "${ref.file}" (${ref.match.type}) matched 0 lines.`
        );
        continue;
      }
      if (resolved.length > MAX_RANGE_LINES) {
        errors.push(
          `Wire "${wire.id}" codeRef in "${ref.file}" matched ${resolved.length} lines (limit ${MAX_RANGE_LINES}). Narrow the pattern.`
        );
        continue;
      }

      let lineSet = perFileLines.get(ref.file);
      if (!lineSet) {
        lineSet = new Set<number>();
        perFileLines.set(ref.file, lineSet);
      }
      const fileLineMap = lineToWiresByFile[ref.file];
      for (const ln of resolved) {
        lineSet.add(ln);
        if (!fileLineMap[ln]) {
          fileLineMap[ln] = [];
        }
        if (!fileLineMap[ln].includes(wire.id)) {
          fileLineMap[ln].push(wire.id);
        }
      }
    }

    wireLocations[wire.id] = Array.from(perFileLines.entries()).map(([file, set]) => ({
      file,
      lines: Array.from(set).sort((a, b) => a - b),
    }));
  }

  return { lineToWiresByFile, wireLocations, errors };
}
