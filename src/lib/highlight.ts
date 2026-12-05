import { createHighlighter, type Highlighter } from 'shiki';
import type { FirmwareFileEntry } from './schema';

let highlighterPromise: Promise<Highlighter> | null = null;

function getHighlighter() {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighter({
      themes: ['github-light'],
      langs: ['cpp', 'c', 'cmake', 'json', 'ini', 'markdown'],
    });
  }
  return highlighterPromise;
}

export interface HighlightedFirmwareFile {
  path: string;
  lang: string;
  rawContent: string;
  html: string;
  lineCount: number;
}

/**
 * Highlight firmware files server-side with Shiki and attach data-line & data-wires attributes
 * onto every code line so the client ships 0 KB of Shiki JS.
 */
export async function highlightFirmwareFiles(
  files: FirmwareFileEntry[],
  lineToWiresByFile: Record<string, Record<number, string[]>>
): Promise<HighlightedFirmwareFile[]> {
  const highlighter = await getHighlighter();
  const loadedLangs = new Set(highlighter.getLoadedLanguages());

  return files.map((file) => {
    const lang = loadedLangs.has(file.lang) ? file.lang : 'cpp';
    const lineWireMap = lineToWiresByFile[file.path] ?? {};
    const html = highlighter.codeToHtml(file.content, {
      lang,
      theme: 'github-light',
      transformers: [
        {
          line(node, lineNumber) {
            node.properties['data-line'] = String(lineNumber);
            const wireIds = lineWireMap[lineNumber];
            if (wireIds && wireIds.length > 0) {
              node.properties['data-wires'] = wireIds.join(',');
              const existingClass = node.properties.class;
              const classes = Array.isArray(existingClass)
                ? existingClass.map(String)
                : typeof existingClass === 'string'
                ? [existingClass]
                : [];
              classes.push('has-wire-binding');
              node.properties.class = classes;
            }
          },
        },
      ],
    });

    return {
      path: file.path,
      lang: file.lang,
      rawContent: file.content,
      html,
      lineCount: file.content.split(/\r?\n/).length,
    };
  });
}
