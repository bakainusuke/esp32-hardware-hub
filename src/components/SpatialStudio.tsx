'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Cable,
  Code2,
  Cpu,
  Download,
  FolderOpen,
  Info,
  Minus,
  Plus,
  RotateCcw,
  Tag,
  X,
} from 'lucide-react';
import type { StudioProjectItem } from '@/lib/studioData';
import { localizeProjectProfile, UI_TEXT, type Locale } from '@/lib/i18n';
import { WIRE_COLORS } from '@/lib/schema';
import { useWorkbenchStore, type SimValue } from '@/store/useWorkbenchStore';
import { HardwareStageClient } from '@/hardware/scene/HardwareStageClient';
import { SimControls } from '@/hardware/scene/SimControls';
import { FloatingProjectFolders } from './FloatingProjectFolders';
import { CodeExplorer } from './CodeExplorer';
import { PinoutTable } from './PinoutTable';

interface SpatialStudioProps {
  projects: StudioProjectItem[];
  initialSlug: string;
  articles: Record<string, { vi: React.ReactNode; en: React.ReactNode }>;
}

const LOCALE_STORAGE_KEY = 'esp32-studio-locale';
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

export function SpatialStudio({
  projects,
  initialSlug,
  articles,
}: SpatialStudioProps) {
  const [activeSlug, setActiveSlug] = useState(initialSlug);

  const locale = useWorkbenchStore((s) => s.locale);
  const leftOpen = useWorkbenchStore((s) => s.leftOpen);
  const rightOpen = useWorkbenchStore((s) => s.rightOpen);
  const activeModal = useWorkbenchStore((s) => s.activeModal);
  const pinnedWireId = useWorkbenchStore((s) => s.pinnedWireId);
  const showAllLabels = useWorkbenchStore((s) => s.showAllLabels);

  const setLocale = useWorkbenchStore((s) => s.setLocale);
  const initProject = useWorkbenchStore((s) => s.initProject);
  const setLeftOpen = useWorkbenchStore((s) => s.setLeftOpen);
  const setRightOpen = useWorkbenchStore((s) => s.setRightOpen);
  const toggleLeftOpen = useWorkbenchStore((s) => s.toggleLeftOpen);
  const toggleRightOpen = useWorkbenchStore((s) => s.toggleRightOpen);
  const setActiveModal = useWorkbenchStore((s) => s.setActiveModal);
  const setActiveFile = useWorkbenchStore((s) => s.setActiveFile);
  const clearPinnedWire = useWorkbenchStore((s) => s.clearPinnedWire);
  const toggleAllLabels = useWorkbenchStore((s) => s.toggleAllLabels);
  const triggerCameraAction = useWorkbenchStore((s) => s.triggerCameraAction);

  const t = UI_TEXT[locale];

  const localizedProjects = useMemo(
    () =>
      projects.map((p) => ({
        ...p,
        profile: localizeProjectProfile(p.profile, locale),
      })),
    [projects, locale]
  );

  const activeProject = useMemo(
    () => localizedProjects.find((p) => p.profile.slug === activeSlug) ?? localizedProjects[0],
    [localizedProjects, activeSlug]
  );

  useEffect(() => {
    const isDesktop = window.innerWidth >= 1024;
    setLeftOpen(isDesktop);
    setRightOpen(isDesktop);
    const savedLocale = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (savedLocale === 'en' || savedLocale === 'vi') {
      setLocale(savedLocale);
    }
  }, [setLeftOpen, setRightOpen, setLocale]);

  useEffect(() => {
    document.documentElement.lang = locale;
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  }, [locale]);

  useEffect(() => {
    if (!activeProject) return;
    const initialSim: Record<string, Record<string, SimValue>> = {};
    for (const item of activeProject.profile.interactions ?? []) {
      if (!initialSim[item.target.part]) initialSim[item.target.part] = {};
      initialSim[item.target.part][item.target.prop] =
        item.kind === 'slider' ? item.default : false;
    }
    initProject(
      activeProject.profile.slug,
      activeProject.files[0]?.path ?? null,
      initialSim
    );
  }, [activeProject?.profile.slug]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (activeProject) {
      document.title = `${activeProject.profile.title} | ESP32 Spatial Studio`;
    }
  }, [activeProject]);

  if (!activeProject) return null;

  const pinnedWire = activeProject.profile.wires.find((w) => w.id === pinnedWireId) ?? null;

  const handleSelectProject = (slug: string) => {
    setActiveSlug(slug);
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', `${BASE_PATH}/projects/${slug}/`);
      if (window.innerWidth < 1024) {
        setLeftOpen(false);
      }
    }
  };

  const handleLocaleSwitch = (nextLocale: Locale) => {
    setLocale(nextLocale);
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#BCCBE0] text-slate-900 select-none">
      {/* 1. Full-Bleed Bright Studio 3D Canvas */}
      <div className="fixed inset-0 z-0">
        <HardwareStageClient
          project={activeProject.profile}
          wireLocations={activeProject.wireLocations}
        />
      </div>

      {/* 2. Top-Center Floating Liquid Glass Pill Bar */}
      <header className="fixed left-1/2 top-3.5 z-30 flex -translate-x-1/2 items-center">
        <div className="liquid-pill flex h-11 max-w-[96vw] items-center gap-1 rounded-full px-1.5">
          <button
            type="button"
            onClick={toggleLeftOpen}
            aria-pressed={leftOpen}
            title={t.projects}
            className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition ${
              leftOpen
                ? 'bg-white text-slate-900 shadow-[0_2px_8px_rgba(15,23,42,0.1)]'
                : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
            }`}
          >
            <FolderOpen className="h-3.5 w-3.5 text-[#007AFF]" />
            <span className="hidden sm:inline">{t.projects}</span>
          </button>

          <div className="mx-0.5 h-4 w-px bg-slate-900/10" />

          <div className="flex min-w-0 items-center gap-2 px-1">
            <span className="hidden shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-slate-900/[0.06] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700 sm:inline-flex">
              <Cpu className="h-3 w-3 shrink-0 text-[#007AFF]" />
              {activeProject.profile.chip}
            </span>
            <h1 className="max-w-[115px] truncate font-[family-name:var(--font-heading)] text-xs font-semibold text-slate-900 sm:max-w-[230px] sm:text-sm">
              {activeProject.profile.title}
            </h1>
          </div>

          <div className="mx-0.5 h-4 w-px bg-slate-900/10" />

          {/* VI | EN Language Switcher */}
          <div
            role="group"
            aria-label="Language switcher"
            className="flex items-center rounded-full bg-slate-900/[0.06] p-0.5"
          >
            {(['vi', 'en'] as const).map((code) => {
              const selected = locale === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleLocaleSwitch(code)}
                  aria-pressed={selected}
                  className={`cursor-pointer rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase transition ${
                    selected
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {code}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setActiveModal(activeModal === 'pinout' ? null : 'pinout')}
            aria-pressed={activeModal === 'pinout'}
            title={t.pinout}
            className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-2.5 text-xs font-medium transition ${
              activeModal === 'pinout'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
            }`}
          >
            <Cable className="h-3.5 w-3.5" />
            <span className="hidden md:inline">{t.pinout}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModal(activeModal === 'notes' ? null : 'notes')}
            aria-pressed={activeModal === 'notes'}
            title={t.notes}
            className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-xs transition ${
              activeModal === 'notes'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
            }`}
          >
            <Info className="h-3.5 w-3.5" />
          </button>

          <a
            href={`${BASE_PATH}/downloads/${activeProject.profile.slug}.zip`}
            download={`${activeProject.profile.slug}-firmware.zip`}
            title={t.downloadZip}
            className="inline-flex h-8 items-center gap-1 rounded-full bg-[#007AFF] px-2.5 text-xs font-semibold text-white shadow-[0_4px_12px_rgba(0,122,255,0.3)] transition hover:bg-[#0066DD]"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">.zip</span>
          </a>

          <button
            type="button"
            onClick={toggleRightOpen}
            aria-pressed={rightOpen}
            title={t.code}
            className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition ${
              rightOpen
                ? 'bg-white text-slate-900 shadow-[0_2px_8px_rgba(15,23,42,0.1)]'
                : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
            }`}
          >
            <Code2 className="h-3.5 w-3.5 text-[#007AFF]" />
            <span className="hidden sm:inline">{t.code}</span>
          </button>
        </div>
      </header>

      {/* 3. Collapsed Left Liquid Dock (Desktop) */}
      {!leftOpen && (
        <div className="liquid-pill fixed left-3.5 top-1/2 z-20 hidden -translate-y-1/2 flex-col items-center gap-2 rounded-full px-1.5 py-2.5 lg:flex">
          {localizedProjects.map((p) => {
            const isActive = p.profile.slug === activeProject.profile.slug;
            return (
              <button
                key={p.profile.slug}
                type="button"
                title={p.profile.title}
                onClick={() => handleSelectProject(p.profile.slug)}
                className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full font-mono text-[10px] font-semibold transition ${
                  isActive
                    ? 'bg-[#007AFF] text-white shadow-[0_4px_12px_rgba(0,122,255,0.35)]'
                    : 'bg-white/70 text-slate-700 hover:bg-white'
                }`}
              >
                {p.profile.chip.includes('S3') ? 'S3' : '32'}
              </button>
            );
          })}
          <div className="h-px w-5 bg-slate-900/10" />
          <button
            type="button"
            title={t.expandFolders}
            onClick={() => setLeftOpen(true)}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/70 text-slate-700 transition hover:bg-white hover:text-slate-900"
          >
            <FolderOpen className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 4. Left Floating Liquid Glass Project Folders */}
      <FloatingProjectFolders
        projects={localizedProjects}
        activeSlug={activeProject.profile.slug}
        onSelectProject={handleSelectProject}
        open={leftOpen}
        onClose={() => setLeftOpen(false)}
      />

      {/* 5. Right Floating Liquid Glass Code Inspector */}
      <CodeExplorer
        slug={activeProject.profile.slug}
        files={activeProject.files}
        wires={activeProject.profile.wires}
        open={rightOpen}
        onClose={() => setRightOpen(false)}
      />

      {/* 6. Circular Camera Controls */}
      <div
        className={`fixed left-3.5 top-18 z-20 flex-col gap-1.5 lg:bottom-4 lg:top-auto lg:flex-row ${
          leftOpen || rightOpen ? 'hidden lg:flex' : 'flex'
        }`}
      >
        <button
          type="button"
          onClick={() => triggerCameraAction('zoomIn')}
          aria-label={t.zoomIn}
          title={t.zoomIn}
          className="liquid-pill flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-slate-700 transition hover:bg-white hover:text-slate-900"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => triggerCameraAction('zoomOut')}
          aria-label={t.zoomOut}
          title={t.zoomOut}
          className="liquid-pill flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-slate-700 transition hover:bg-white hover:text-slate-900"
        >
          <Minus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => triggerCameraAction('reset')}
          aria-label={t.resetCamera}
          title={t.resetCamera}
          className="liquid-pill flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-slate-700 transition hover:bg-white hover:text-slate-900"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={toggleAllLabels}
          aria-pressed={showAllLabels}
          aria-label={t.toggleLabels}
          title={t.toggleLabels}
          className={`liquid-pill flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition ${
            showAllLabels
              ? 'bg-[#007AFF] text-white shadow-[0_4px_12px_rgba(0,122,255,0.35)]'
              : 'text-slate-700 hover:bg-white hover:text-slate-900'
          }`}
        >
          <Tag className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* 7. Bottom-Center Floating Pinned Wire Pill + Hardware Simulation Controls */}
      <div className="pointer-events-none fixed inset-x-0 bottom-3.5 z-20 flex flex-col items-center gap-2 px-3">
        {pinnedWire && !rightOpen && (
          <div className="liquid-pill pointer-events-auto flex items-center gap-2 rounded-full px-3 py-1.5 text-xs">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{
                backgroundColor: pinnedWire.color ?? WIRE_COLORS[pinnedWire.signalType],
              }}
            />
            <span className="font-mono font-semibold text-slate-900">
              {pinnedWire.from.pin} → {pinnedWire.to.pin}
            </span>
            {(activeProject.wireLocations[pinnedWire.id]?.length ?? 0) > 0 && (
              <button
                type="button"
                onClick={() => {
                  const loc = activeProject.wireLocations[pinnedWire.id]?.[0];
                  if (loc) setActiveFile(loc.file);
                  setRightOpen(true);
                }}
                className="cursor-pointer rounded-full bg-[#007AFF] px-2.5 py-0.5 font-mono text-[11px] font-medium text-white hover:bg-[#0066DD]"
              >
                {t.viewCode}
              </button>
            )}
            <button
              type="button"
              onClick={clearPinnedWire}
              aria-label={t.unpinWire}
              className="cursor-pointer rounded-full p-0.5 text-slate-500 hover:bg-slate-900/10 hover:text-slate-900"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <div className="pointer-events-auto">
          <SimControls interactions={activeProject.profile.interactions} />
        </div>
      </div>

      {/* 8. On-Demand Liquid Glass Pinout / Notes Modal */}
      {activeModal && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/20 p-4 backdrop-blur-sm"
          onClick={() => setActiveModal(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeModal === 'pinout' ? t.pinoutDialogTitle : t.notesDialogTitle}
            onClick={(e) => e.stopPropagation()}
            className="liquid-glass select-text flex max-h-[82vh] w-full max-w-3xl flex-col overflow-hidden rounded-[28px]"
          >
            <div className="flex items-center justify-between border-b border-slate-900/[0.08] px-5 py-3.5">
              <div className="flex items-center gap-2">
                {activeModal === 'pinout' ? (
                  <Cable className="h-4 w-4 text-[#007AFF]" />
                ) : (
                  <Info className="h-4 w-4 text-[#007AFF]" />
                )}
                <h2 className="font-[family-name:var(--font-heading)] text-sm font-semibold text-slate-900">
                  {activeModal === 'pinout'
                    ? `${t.pinoutDialogTitle} · ${activeProject.profile.title}`
                    : `${t.notesDialogTitle} · ${activeProject.profile.title}`}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label={t.closeDialog}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/75 text-slate-600 shadow-xs transition hover:bg-white hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-y-auto p-4 sm:p-5">
              {activeModal === 'pinout' ? (
                <PinoutTable
                  wires={activeProject.profile.wires}
                  wireLocations={activeProject.wireLocations}
                />
              ) : (
                <div className="space-y-4 text-sm leading-relaxed text-slate-700 [&_code]:rounded [&_code]:bg-slate-900/[0.06] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs [&_code]:text-[#0066CC] [&_h2]:mt-5 [&_h2]:font-[family-name:var(--font-heading)] [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-slate-900 [&_li]:ml-5 [&_li]:list-disc">
                  <p className="text-slate-600">{activeProject.profile.summary}</p>
                  {articles[activeProject.profile.slug]?.[locale]}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
