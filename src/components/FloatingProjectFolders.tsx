'use client';

import { useMemo, useState } from 'react';
import { ChevronLeft, Cpu, FileCode2, FolderOpen, Layers } from 'lucide-react';
import type { StudioProjectItem } from '@/lib/studioData';
import { UI_TEXT } from '@/lib/i18n';
import { useWorkbenchStore } from '@/store/useWorkbenchStore';

interface FloatingProjectFoldersProps {
  projects: StudioProjectItem[];
  activeSlug: string;
  onSelectProject: (slug: string) => void;
  open: boolean;
  onClose: () => void;
}

export function FloatingProjectFolders({
  projects,
  activeSlug,
  onSelectProject,
  open,
  onClose,
}: FloatingProjectFoldersProps) {
  const locale = useWorkbenchStore((s) => s.locale);
  const activeFile = useWorkbenchStore((s) => s.activeFile);
  const setActiveFile = useWorkbenchStore((s) => s.setActiveFile);
  const setRightOpen = useWorkbenchStore((s) => s.setRightOpen);
  const [selectedTag, setSelectedTag] = useState<string>('ALL');
  const t = UI_TEXT[locale];

  const quickTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of projects) {
      for (const t of p.profile.tags) {
        counts.set(t, (counts.get(t) ?? 0) + 1);
      }
    }
    return ['ALL', ...Array.from(counts.keys()).slice(0, 3)];
  }, [projects]);

  const filtered = useMemo(() => {
    if (selectedTag === 'ALL') return projects;
    return projects.filter((p) => p.profile.tags.includes(selectedTag));
  }, [projects, selectedTag]);

  return (
    <aside
      aria-label={t.folderAria}
      aria-hidden={!open}
      className={`liquid-glass fixed left-3.5 right-3.5 top-17 bottom-20 z-20 flex flex-col overflow-hidden rounded-[28px] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:right-auto lg:w-[258px] ${
        open
          ? 'pointer-events-auto translate-x-0 scale-100 opacity-100'
          : 'pointer-events-none -translate-x-5 scale-95 opacity-0'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-900/[0.06] px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#007AFF]/12 text-[#007AFF]">
            <FolderOpen className="h-3.5 w-3.5" />
          </div>
          <span className="font-[family-name:var(--font-heading)] text-sm font-semibold tracking-tight text-slate-900">
            {t.projects}
          </span>
          <span className="rounded-full bg-slate-900/[0.07] px-2 py-0.5 font-mono text-[10px] font-medium text-slate-600">
            {projects.length}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.collapseFolders}
          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white/70 text-slate-600 shadow-xs transition hover:bg-white hover:text-slate-900"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>

      {/* Segmented Liquid Glass Filter */}
      <div className="px-3 pt-2.5">
        <div className="workbench-tablist flex items-center gap-1 rounded-full bg-slate-900/[0.06] p-1">
          {quickTags.map((tag) => {
            const isTagActive = selectedTag === tag;
            const shortTag = tag === 'ALL' ? t.allTag : tag === 'ESP32-S3' ? 'S3' : tag === 'Servo SG90' ? 'Servo' : tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(tag)}
                className={`shrink-0 flex-1 cursor-pointer whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                  isTagActive
                    ? 'bg-white text-slate-900 shadow-[0_2px_6px_rgba(15,23,42,0.08)]'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {shortTag}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tactile Glass Project Items */}
      <div className="flex-1 space-y-2.5 overflow-y-auto p-3">
        {filtered.map((proj) => {
          const isActive = proj.profile.slug === activeSlug;
          const isS3 = proj.profile.chip.includes('S3');
          return (
            <div
              key={proj.profile.slug}
              className={`overflow-hidden rounded-[22px] border transition-all duration-200 ${
                isActive
                  ? 'border-white bg-white/82 shadow-[0_12px_28px_-8px_rgba(0,122,255,0.2)]'
                  : 'border-white/65 bg-white/38 hover:-translate-y-0.5 hover:bg-white/65'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectProject(proj.profile.slug)}
                className="flex w-full cursor-pointer items-center gap-3 p-3 text-left"
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] text-white shadow-sm ${
                    isS3
                      ? 'bg-gradient-to-br from-[#0A84FF] to-[#005FCC]'
                      : 'bg-gradient-to-br from-[#FF9F0A] to-[#D97706]'
                  }`}
                >
                  <Cpu className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-semibold leading-tight text-slate-900">
                    {proj.profile.title}
                  </div>
                  <div className="mt-1 flex items-center gap-2 font-mono text-[10px] text-slate-500">
                    <span>{proj.profile.chip}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-0.5">
                      <Layers className="h-2.5 w-2.5 text-[#007AFF]" />
                      {proj.profile.wires.length} {t.wiresUnit}
                    </span>
                  </div>
                </div>
              </button>

              {/* Active Folder Files Tree */}
              {isActive && (
                <div className="space-y-0.5 border-t border-slate-900/[0.06] bg-slate-900/[0.03] px-2 py-2">
                  {proj.files.map((file) => {
                    const fileSelected = activeFile === file.path;
                    return (
                      <button
                        key={file.path}
                        type="button"
                        onClick={() => {
                          setActiveFile(file.path);
                          setRightOpen(true);
                        }}
                        className={`flex w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-1.5 font-mono text-[11px] transition ${
                          fileSelected
                            ? 'bg-[#007AFF] font-medium text-white shadow-[0_3px_10px_rgba(0,122,255,0.28)]'
                            : 'text-slate-600 hover:bg-white/75 hover:text-slate-900'
                        }`}
                      >
                        <FileCode2 className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{file.path}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
