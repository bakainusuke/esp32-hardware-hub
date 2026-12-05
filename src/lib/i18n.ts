import type { ProjectProfile } from './schema';

export type Locale = 'vi' | 'en';

export const UI_TEXT: Record<
  Locale,
  {
    projects: string;
    allTag: string;
    wiresUnit: string;
    pinout: string;
    notes: string;
    code: string;
    copy: string;
    copied: string;
    viewCode: string;
    unpinWire: string;
    collapseFolders: string;
    expandFolders: string;
    collapseCode: string;
    downloadZip: string;
    zoomIn: string;
    zoomOut: string;
    resetCamera: string;
    toggleLabels: string;
    closeDialog: string;
    pinoutSubtitle: string;
    colConnection: string;
    colSignal: string;
    colCodeSource: string;
    colNotes: string;
    powerRail: string;
    folderAria: string;
    codeAria: string;
    pinoutDialogTitle: string;
    notesDialogTitle: string;
  }
> = {
  vi: {
    projects: 'Projects',
    allTag: 'Tất cả',
    wiresUnit: 'dây',
    pinout: 'Pinout',
    notes: 'Ghi chú kỹ thuật',
    code: 'Code',
    copy: 'Copy',
    copied: 'Đã copy',
    viewCode: 'Xem Code',
    unpinWire: 'Bỏ chọn dây',
    collapseFolders: 'Thu gọn thư mục dự án',
    expandFolders: 'Mở thư mục dự án',
    collapseCode: 'Thu gọn khung code',
    downloadZip: 'Tải Firmware .zip',
    zoomIn: 'Phóng to',
    zoomOut: 'Thu nhỏ',
    resetCamera: 'Đặt lại góc nhìn',
    toggleLabels: 'Hiện/ẩn nhãn linh kiện',
    closeDialog: 'Đóng cửa sổ',
    pinoutSubtitle: 'Click một dòng để ghim dây tương ứng trên 3D & Code',
    colConnection: 'Kết nối',
    colSignal: 'Tín hiệu',
    colCodeSource: 'Code / Nguồn',
    colNotes: 'Ghi chú kỹ thuật',
    powerRail: 'Nguồn (Power Rail)',
    folderAria: 'Thư mục dự án ESP32',
    codeAria: 'Trình xem mã nguồn firmware',
    pinoutDialogTitle: 'Pinout',
    notesDialogTitle: 'Ghi chú kỹ thuật',
  },
  en: {
    projects: 'Projects',
    allTag: 'All',
    wiresUnit: 'wires',
    pinout: 'Pinout',
    notes: 'Technical Notes',
    code: 'Code',
    copy: 'Copy',
    copied: 'Copied',
    viewCode: 'View Code',
    unpinWire: 'Unpin wire',
    collapseFolders: 'Collapse projects panel',
    expandFolders: 'Open projects panel',
    collapseCode: 'Collapse code panel',
    downloadZip: 'Download Firmware .zip',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    resetCamera: 'Reset camera',
    toggleLabels: 'Toggle 3D labels',
    closeDialog: 'Close dialog',
    pinoutSubtitle: 'Click any row to pin the matching wire in 3D & Code',
    colConnection: 'Connection',
    colSignal: 'Signal',
    colCodeSource: 'Code / Power',
    colNotes: 'Engineering Notes',
    powerRail: 'Power Rail',
    folderAria: 'ESP32 Project Folders',
    codeAria: 'Firmware Code Inspector',
    pinoutDialogTitle: 'Pinout',
    notesDialogTitle: 'Technical Notes',
  },
};

/**
 * Apply localized English fields onto a ProjectProfile when locale is 'en'.
 */
export function localizeProjectProfile(profile: ProjectProfile, locale: Locale): ProjectProfile {
  if (locale === 'vi' || !profile.en) {
    return profile;
  }

  const en = profile.en;
  return {
    ...profile,
    title: en.title ?? profile.title,
    summary: en.summary ?? profile.summary,
    parts: profile.parts.map((part) => ({
      ...part,
      label: en.parts?.[part.instanceId] ?? part.label,
    })),
    wires: profile.wires.map((wire) => {
      const tr = en.wires?.[wire.id];
      if (!tr) return wire;
      return {
        ...wire,
        label: tr.label,
        tooltip: tr.tooltip,
        powerNote: tr.powerNote ?? wire.powerNote,
      };
    }),
    interactions: profile.interactions?.map((item) => ({
      ...item,
      label: en.interactions?.[item.id] ?? item.label,
    })),
  };
}
