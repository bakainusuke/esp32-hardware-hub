'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronRight, Copy, Download, FileCode2, X } from 'lucide-react';
import type { HighlightedFirmwareFile } from '@/lib/highlight';
import { WIRE_COLORS, type WireDefinition } from '@/lib/schema';
import { UI_TEXT } from '@/lib/i18n';
import { useWorkbenchStore } from '@/store/useWorkbenchStore';

interface CodeExplorerProps {
  slug: string;
  files: HighlightedFirmwareFile[];
  wires: WireDefinition[];
  open: boolean;
  onClose: () => void;
}

export function CodeExplorer({ slug, files, wires, open, onClose }: CodeExplorerProps) {
  const locale = useWorkbenchStore((s) => s.locale);
  const activeFile = useWorkbenchStore((s) => s.activeFile);
  const t = UI_TEXT[locale];
  const hoveredWireId = useWorkbenchStore((s) => s.hoveredWireId);
  const pinnedWireId = useWorkbenchStore((s) => s.pinnedWireId);
  const selectionSource = useWorkbenchStore((s) => s.selectionSource);
  const setActiveFile = useWorkbenchStore((s) => s.setActiveFile);
  const setHoveredWire = useWorkbenchStore((s) => s.setHoveredWire);
  const togglePinnedWire = useWorkbenchStore((s) => s.togglePinnedWire);
  const clearPinnedWire = useWorkbenchStore((s) => s.clearPinnedWire);

  const [copied, setCopied] = useState(false);
  const codeScrollerRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const currentFile = useMemo(
    () => files.find((f) => f.path === activeFile) ?? files[0],
    [files, activeFile]
  );

  const activeWireId = pinnedWireId ?? hoveredWireId;
  const activeWire = useMemo(
    () => wires.find((w) => w.id === activeWireId) ?? null,
    [wires, activeWireId]
  );

  useEffect(() => {
    if (!currentFile) return;
    tabRefs.current[currentFile.path]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [currentFile]);

  useEffect(() => {
    const container = codeScrollerRef.current;
    if (!container) return;

    const lineEls = container.querySelectorAll<HTMLElement>('.line[data-wires]');
    let firstMatch: HTMLElement | null = null;

    lineEls.forEach((el) => {
      const wireList = (el.dataset.wires ?? '').split(',').filter(Boolean);
      const matches = activeWireId !== null && wireList.includes(activeWireId);
      el.classList.toggle('is-wire-active', matches);
      if (matches && !firstMatch) {
        firstMatch = el;
      }
    });

    if (firstMatch && (selectionSource === '3d' || selectionSource === 'table')) {
      const matchEl = firstMatch as HTMLElement;
      const targetTop = Math.max(
        0,
        matchEl.offsetTop - container.clientHeight / 2 + matchEl.clientHeight
      );
      container.scrollTo({ top: targetTop, behavior: 'smooth' });
    }
  }, [activeWireId, selectionSource, currentFile?.path]);

  const handleCopy = async () => {
    if (!currentFile) return;
    try {
      await navigator.clipboard.writeText(currentFile.rawContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const nextIdx =
      e.key === 'ArrowRight'
        ? (idx + 1) % files.length
        : (idx - 1 + files.length) % files.length;
    const nextFile = files[nextIdx];
    if (nextFile) {
      setActiveFile(nextFile.path);
      tabRefs.current[nextFile.path]?.focus();
    }
  };

  const extractWireFromEvent = (target: EventTarget | null): string | null => {
    if (!(target instanceof HTMLElement)) return null;
    const lineEl = target.closest<HTMLElement>('.line[data-wires]');
    if (!lineEl?.dataset.wires) return null;
    const ids = lineEl.dataset.wires.split(',').filter(Boolean);
    if (ids.length === 0) return null;
    if (pinnedWireId && ids.includes(pinnedWireId)) return pinnedWireId;
    return ids[0];
  };

  return (
    <aside
      aria-label={t.codeAria}
      aria-hidden={!open}
      className={`liquid-glass fixed left-3.5 right-3.5 top-17 bottom-20 z-20 flex min-w-0 flex-col overflow-hidden rounded-[28px] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:left-auto lg:w-[min(435px,35vw)] ${
        open
          ? 'pointer-events-auto translate-x-0 scale-100 opacity-100'
          : 'pointer-events-none translate-x-5 scale-95 opacity-0'
      }`}
    >
      {/* Liquid Glass Header Tabs + Actions */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-900/[0.06] px-2.5 py-2">
        <div
          role="tablist"
          aria-label="Firmware source files"
          className="workbench-tablist flex min-w-0 flex-1 items-center gap-1 rounded-full bg-slate-900/[0.05] p-1"
        >
          {files.map((file, idx) => {
            const selected = file.path === currentFile?.path;
            const shortName = file.path.split('/').pop() ?? file.path;
            return (
              <button
                key={file.path}
                ref={(el) => {
                  tabRefs.current[file.path] = el;
                }}
                type="button"
                role="tab"
                title={file.path}
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActiveFile(file.path)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className={`workbench-tab inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1.5 font-mono text-[11px] transition ${
                  selected
                    ? 'bg-white font-semibold text-slate-900 shadow-[0_2px_6px_rgba(15,23,42,0.08)]'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <FileCode2 className="h-3 w-3 shrink-0" />
                <span>{shortName}</span>
              </button>
            );
          })}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={handleCopy}
            title={t.copy}
            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full bg-white/75 px-2.5 text-[11px] font-medium text-slate-700 shadow-xs transition hover:bg-white hover:text-slate-900"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-[#34C759]" />
                <span className="text-emerald-700">{t.copied}</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span>{t.copy}</span>
              </>
            )}
          </button>

          <a
            href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/downloads/${slug}.zip`}
            download={`${slug}-firmware.zip`}
            title={t.downloadZip}
            className="inline-flex h-7 items-center gap-1 rounded-full bg-[#007AFF] px-2.5 font-mono text-[11px] font-medium text-white shadow-[0_3px_10px_rgba(0,122,255,0.28)] transition hover:bg-[#0066DD]"
          >
            <Download className="h-3 w-3" />
            <span>.zip</span>
          </a>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.collapseCode}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white/70 text-slate-600 shadow-xs transition hover:bg-white hover:text-slate-900"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Active Wire Pill */}
      {activeWire && (
        <div className="flex items-center justify-between gap-2 border-b border-[#007AFF]/15 bg-[#007AFF]/8 px-3.5 py-1.5 text-[11px]">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: activeWire.color ?? WIRE_COLORS[activeWire.signalType] }}
            />
            <span className="truncate font-mono font-semibold text-[#005FCC]">
              {activeWire.from.pin} → {activeWire.to.pin}
            </span>
          </div>
          <button
            type="button"
            onClick={clearPinnedWire}
            aria-label={t.unpinWire}
            className="cursor-pointer rounded-full p-0.5 text-slate-500 hover:bg-white/70 hover:text-slate-900"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      {/* Pre-rendered Shiki Light HTML */}
      {currentFile && (
        <div
          ref={codeScrollerRef}
          className="shiki-code-host select-text min-h-0 flex-1 overflow-auto bg-white/25"
          onMouseMove={(e) => {
            const wireId = extractWireFromEvent(e.target);
            if (wireId !== hoveredWireId) {
              setHoveredWire(wireId, 'code');
            }
          }}
          onMouseLeave={() => {
            if (hoveredWireId) setHoveredWire(null);
          }}
          onClick={(e) => {
            const wireId = extractWireFromEvent(e.target);
            if (wireId) {
              togglePinnedWire(wireId, 'code');
            }
          }}
          dangerouslySetInnerHTML={{ __html: currentFile.html }}
        />
      )}
    </aside>
  );
}
