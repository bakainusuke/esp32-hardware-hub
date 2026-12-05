import { create } from 'zustand';
import type { Locale } from '@/lib/i18n';

export type SelectionSource = '3d' | 'code' | 'table' | null;
export type SimValue = boolean | number;
export type CameraActionType = 'reset' | 'zoomIn' | 'zoomOut';
export type StudioModalType = 'pinout' | 'notes' | null;

interface WorkbenchState {
  locale: Locale;
  projectSlug: string | null;
  hoveredWireId: string | null;
  pinnedWireId: string | null;
  selectionSource: SelectionSource;
  activeFile: string | null;
  showAllLabels: boolean;
  leftOpen: boolean;
  rightOpen: boolean;
  activeModal: StudioModalType;
  cameraAction: { type: CameraActionType; tick: number };
  simState: Record<string, Record<string, SimValue>>;

  setLocale: (locale: Locale) => void;

  initProject: (
    slug: string,
    defaultFile: string | null,
    initialSimState: Record<string, Record<string, SimValue>>
  ) => void;
  setHoveredWire: (id: string | null, source?: SelectionSource) => void;
  togglePinnedWire: (id: string, source: SelectionSource, targetFile?: string | null) => void;
  clearPinnedWire: () => void;
  setActiveFile: (file: string) => void;
  toggleAllLabels: () => void;
  setLeftOpen: (open: boolean) => void;
  setRightOpen: (open: boolean) => void;
  toggleLeftOpen: () => void;
  toggleRightOpen: () => void;
  setActiveModal: (modal: StudioModalType) => void;
  triggerCameraAction: (type: CameraActionType) => void;
  setSimValue: (partId: string, prop: string, value: SimValue) => void;
  toggleSimValue: (
    partId: string,
    prop: string,
    alsoTargets?: Array<{ part: string; prop: string }>
  ) => void;
}

export const useWorkbenchStore = create<WorkbenchState>((set) => ({
  locale: 'vi',
  projectSlug: null,
  hoveredWireId: null,
  pinnedWireId: null,
  selectionSource: null,
  activeFile: null,
  showAllLabels: false,
  leftOpen: true,
  rightOpen: true,
  activeModal: null,
  cameraAction: { type: 'reset', tick: 0 },
  simState: {},

  setLocale: (locale) => set({ locale }),

  initProject: (slug, defaultFile, initialSimState) =>
    set({
      projectSlug: slug,
      hoveredWireId: null,
      pinnedWireId: null,
      selectionSource: null,
      activeFile: defaultFile,
      activeModal: null,
      simState: initialSimState,
    }),

  setHoveredWire: (id, source = '3d') =>
    set((state) => ({
      hoveredWireId: id,
      selectionSource: id ? source : state.pinnedWireId ? state.selectionSource : null,
    })),

  togglePinnedWire: (id, source, targetFile) =>
    set((state) => {
      const nextPinned = state.pinnedWireId === id && source === '3d' ? null : id;
      const isDesktop = typeof window !== 'undefined' ? window.innerWidth >= 1024 : true;
      return {
        pinnedWireId: nextPinned,
        selectionSource: nextPinned ? source : null,
        activeFile: nextPinned && targetFile ? targetFile : state.activeFile,
        rightOpen: nextPinned && isDesktop && source !== 'code' ? true : state.rightOpen,
        activeModal: source === 'table' ? null : state.activeModal,
      };
    }),

  clearPinnedWire: () =>
    set({
      pinnedWireId: null,
      hoveredWireId: null,
      selectionSource: null,
    }),

  setActiveFile: (file) => set({ activeFile: file }),
  toggleAllLabels: () => set((state) => ({ showAllLabels: !state.showAllLabels })),

  setLeftOpen: (open) =>
    set((state) => {
      const isMobile = typeof window !== 'undefined' && window.innerWidth < 1024;
      return {
        leftOpen: open,
        rightOpen: open && isMobile ? false : state.rightOpen,
      };
    }),

  setRightOpen: (open) =>
    set((state) => {
      const isMobile = typeof window !== 'undefined' && window.innerWidth < 1024;
      return {
        rightOpen: open,
        leftOpen: open && isMobile ? false : state.leftOpen,
      };
    }),

  toggleLeftOpen: () =>
    set((state) => {
      const next = !state.leftOpen;
      const isMobile = typeof window !== 'undefined' && window.innerWidth < 1024;
      return {
        leftOpen: next,
        rightOpen: next && isMobile ? false : state.rightOpen,
      };
    }),

  toggleRightOpen: () =>
    set((state) => {
      const next = !state.rightOpen;
      const isMobile = typeof window !== 'undefined' && window.innerWidth < 1024;
      return {
        rightOpen: next,
        leftOpen: next && isMobile ? false : state.leftOpen,
      };
    }),

  setActiveModal: (modal) => set({ activeModal: modal }),

  triggerCameraAction: (type) =>
    set((state) => ({
      cameraAction: { type, tick: state.cameraAction.tick + 1 },
    })),

  setSimValue: (partId, prop, value) =>
    set((state) => ({
      simState: {
        ...state.simState,
        [partId]: {
          ...(state.simState[partId] ?? {}),
          [prop]: value,
        },
      },
    })),

  toggleSimValue: (partId, prop, alsoTargets) =>
    set((state) => {
      const nextVal = !Boolean(state.simState[partId]?.[prop]);
      const nextSimState = {
        ...state.simState,
        [partId]: {
          ...(state.simState[partId] ?? {}),
          [prop]: nextVal,
        },
      };
      for (const extra of alsoTargets ?? []) {
        nextSimState[extra.part] = {
          ...(nextSimState[extra.part] ?? {}),
          [extra.prop]: nextVal,
        };
      }
      return { simState: nextSimState };
    }),
}));
