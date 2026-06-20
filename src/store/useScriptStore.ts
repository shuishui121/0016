import { create } from 'zustand';
import type {
  ScriptVersion,
  AlignedRow,
  DiffSegment,
  LineDiffMarker,
  TocNode,
  Annotation,
  ThemeType,
  FontFamilyType,
  LayoutType,
  PerformanceStats,
} from '@/types';
import { computeMultiVersionDiff, DiffResult } from '@/lib/diffEngine';
import { generateToc, parseScript } from '@/lib/scriptParser';
import {
  loadAnnotations,
  loadPreferences,
  savePreferences,
  saveVersions,
  loadVersions,
} from '@/lib/annotationManager';
import { sampleVersions } from '@/lib/sampleScripts';

interface ScriptState {
  versions: ScriptVersion[];
  selectedVersionIds: string[];
  alignedRows: AlignedRow[];
  diffs: DiffSegment[];
  lineMarkers: Record<string, LineDiffMarker[]>;
  toc: TocNode[];
  annotations: Annotation[];
  layout: LayoutType;
  theme: ThemeType;
  fontFamily: FontFamilyType;
  currentLine: number;
  sidebarCollapsed: boolean;
  activeDiffId: string | null;
  showDiffModal: boolean;
  showAnnotationModal: boolean;
  showImportModal: boolean;
  isComputing: boolean;
  performanceStats: PerformanceStats;
  expandedTocIds: Set<string>;

  loadSampleVersions: () => void;
  addVersion: (version: ScriptVersion) => void;
  removeVersion: (versionId: string) => void;
  toggleVersionSelection: (versionId: string) => void;
  selectVersions: (versionIds: string[]) => void;
  computeDiffs: () => void;
  setTheme: (theme: ThemeType) => void;
  setFontFamily: (font: FontFamilyType) => void;
  setLayout: (layout: LayoutType) => void;
  toggleSidebar: () => void;
  setCurrentLine: (line: number) => void;
  scrollToLine: (lineNumber: number) => void;
  toggleTocNode: (nodeId: string) => void;
  setActiveDiff: (diffId: string | null) => void;
  setShowDiffModal: (show: boolean) => void;
  setShowAnnotationModal: (show: boolean) => void;
  setShowImportModal: (show: boolean) => void;
  addAnnotation: (diffId: string, lineNumber: number, content: string) => void;
  updateAnnotation: (annotationId: string, content: string) => void;
  deleteAnnotation: (annotationId: string) => void;
  loadFromLocalStorage: () => void;
  updateFps: (fps: number) => void;
}

export const useScriptStore = create<ScriptState>((set, get) => ({
  versions: [],
  selectedVersionIds: [],
  alignedRows: [],
  diffs: [],
  lineMarkers: {},
  toc: [],
  annotations: [],
  layout: 'horizontal',
  theme: 'eye-care',
  fontFamily: 'song',
  currentLine: 0,
  sidebarCollapsed: false,
  activeDiffId: null,
  showDiffModal: false,
  showAnnotationModal: false,
  showImportModal: false,
  isComputing: false,
  performanceStats: {
    diffTimeMs: 0,
    totalChars: 0,
    totalDiffs: 0,
    fps: 60,
  },
  expandedTocIds: new Set(),

  loadSampleVersions: () => {
    const parsedVersions = sampleVersions.map((sv) =>
      parseScript(sv.text, sv.name, sv.source, sv.metadata)
    );
    set({ versions: parsedVersions, selectedVersionIds: parsedVersions.slice(0, 2).map((v) => v.id) });
    get().computeDiffs();
    saveVersions(parsedVersions);
  },

  addVersion: (version: ScriptVersion) => {
    const { versions } = get();
    const newVersions = [...versions, version];
    set({ versions: newVersions });
    saveVersions(newVersions);
  },

  removeVersion: (versionId: string) => {
    const { versions, selectedVersionIds } = get();
    const newVersions = versions.filter((v) => v.id !== versionId);
    const newSelected = selectedVersionIds.filter((id) => id !== versionId);
    set({ versions: newVersions, selectedVersionIds: newSelected });
    saveVersions(newVersions);
    if (newSelected.length >= 2) {
      get().computeDiffs();
    } else {
      set({ alignedRows: [], diffs: [], lineMarkers: {}, toc: [] });
    }
  },

  toggleVersionSelection: (versionId: string) => {
    const { selectedVersionIds } = get();
    let newSelected: string[];
    if (selectedVersionIds.includes(versionId)) {
      newSelected = selectedVersionIds.filter((id) => id !== versionId);
    } else {
      if (selectedVersionIds.length >= 4) {
        return;
      }
      newSelected = [...selectedVersionIds, versionId];
    }
    set({ selectedVersionIds: newSelected });
    if (newSelected.length >= 2) {
      get().computeDiffs();
    } else {
      set({ alignedRows: [], diffs: [], lineMarkers: {}, toc: [] });
    }
  },

  selectVersions: (versionIds: string[]) => {
    if (versionIds.length > 4) return;
    set({ selectedVersionIds: versionIds });
    if (versionIds.length >= 2) {
      get().computeDiffs();
    } else {
      set({ alignedRows: [], diffs: [], lineMarkers: {}, toc: [] });
    }
  },

  computeDiffs: () => {
    const { versions, selectedVersionIds } = get();
    if (selectedVersionIds.length < 2) return;

    set({ isComputing: true });

    requestIdleCallback(() => {
      const selectedVersions = selectedVersionIds
        .map((id) => versions.find((v) => v.id === id))
        .filter((v): v is ScriptVersion => v !== undefined);

      if (selectedVersions.length < 2) {
        set({ isComputing: false });
        return;
      }

      const result: DiffResult = computeMultiVersionDiff(selectedVersions);

      const diffCountMap = new Map<number, number>();
      for (const row of result.alignedRows) {
        if (row.hasDiff) {
          const firstLine = Object.values(row.versionLines).find((l) => l !== null);
          if (firstLine) {
            const lineNum = firstLine.lineNumber;
            diffCountMap.set(lineNum, (diffCountMap.get(lineNum) || 0) + 1);
          }
        }
      }

      const toc = selectedVersions.length > 0
        ? generateToc(selectedVersions[0], diffCountMap)
        : [];

      const annotations = loadAnnotations(selectedVersionIds);

      const allExpanded = new Set<string>();
      toc.forEach((node) => {
        allExpanded.add(node.id);
        node.children?.forEach((child) => allExpanded.add(child.id));
      });

      set({
        alignedRows: result.alignedRows,
        diffs: result.diffs,
        lineMarkers: result.lineMarkers,
        toc,
        annotations,
        isComputing: false,
        expandedTocIds: allExpanded,
        performanceStats: {
          diffTimeMs: result.timeMs,
          totalChars: result.totalChars,
          totalDiffs: result.diffs.length,
          fps: get().performanceStats.fps,
        },
      });
    });
  },

  setTheme: (theme: ThemeType) => {
    set({ theme });
    savePreferences({
      theme,
      fontFamily: get().fontFamily,
      layout: get().layout,
      sidebarCollapsed: get().sidebarCollapsed,
    });
  },

  setFontFamily: (font: FontFamilyType) => {
    set({ fontFamily: font });
    savePreferences({
      theme: get().theme,
      fontFamily: font,
      layout: get().layout,
      sidebarCollapsed: get().sidebarCollapsed,
    });
  },

  setLayout: (layout: LayoutType) => {
    set({ layout });
    savePreferences({
      theme: get().theme,
      fontFamily: get().fontFamily,
      layout,
      sidebarCollapsed: get().sidebarCollapsed,
    });
  },

  toggleSidebar: () => {
    const collapsed = !get().sidebarCollapsed;
    set({ sidebarCollapsed: collapsed });
    savePreferences({
      theme: get().theme,
      fontFamily: get().fontFamily,
      layout: get().layout,
      sidebarCollapsed: collapsed,
    });
  },

  setCurrentLine: (line: number) => {
    set({ currentLine: line });
  },

  scrollToLine: (lineNumber: number) => {
    get().setCurrentLine(lineNumber);
    const { alignedRows } = get();
    const targetRow = alignedRows.find((row) => {
      const lines = Object.values(row.versionLines);
      return lines.some((l) => l !== null && l.lineNumber === lineNumber);
    });
    if (targetRow) {
      const container = document.querySelector('.virtual-scroll-container');
      if (container) {
        const rowHeight = 32;
        container.scrollTop = targetRow.rowIndex * rowHeight;
      }
    }
  },

  toggleTocNode: (nodeId: string) => {
    const { expandedTocIds } = get();
    const newSet = new Set(expandedTocIds);
    if (newSet.has(nodeId)) {
      newSet.delete(nodeId);
    } else {
      newSet.add(nodeId);
    }
    set({ expandedTocIds: newSet });
  },

  setActiveDiff: (diffId: string | null) => {
    set({ activeDiffId: diffId });
  },

  setShowDiffModal: (show: boolean) => {
    set({ showDiffModal: show });
  },

  setShowAnnotationModal: (show: boolean) => {
    set({ showAnnotationModal: show });
  },

  setShowImportModal: (show: boolean) => {
    set({ showImportModal: show });
  },

  addAnnotation: (diffId: string, lineNumber: number, content: string) => {
    const { selectedVersionIds, annotations } = get();
    const now = Date.now();
    const newAnnotation: Annotation = {
      id: Math.random().toString(36).slice(2, 10) + now.toString(36),
      diffId,
      versionIds: [...selectedVersionIds],
      content,
      createdAt: now,
      updatedAt: now,
      lineNumber,
    };
    const newAnnotations = [...annotations, newAnnotation];
    set({ annotations: newAnnotations });

    const key = `annotations_${[...selectedVersionIds].sort().join('_')}`;
    localStorage.setItem(key, JSON.stringify(newAnnotations));
  },

  updateAnnotation: (annotationId: string, content: string) => {
    const { annotations, selectedVersionIds } = get();
    const newAnnotations = annotations.map((a) =>
      a.id === annotationId ? { ...a, content, updatedAt: Date.now() } : a
    );
    set({ annotations: newAnnotations });

    const key = `annotations_${[...selectedVersionIds].sort().join('_')}`;
    localStorage.setItem(key, JSON.stringify(newAnnotations));
  },

  deleteAnnotation: (annotationId: string) => {
    const { annotations, selectedVersionIds } = get();
    const newAnnotations = annotations.filter((a) => a.id !== annotationId);
    set({ annotations: newAnnotations });

    const key = `annotations_${[...selectedVersionIds].sort().join('_')}`;
    localStorage.setItem(key, JSON.stringify(newAnnotations));
  },

  loadFromLocalStorage: () => {
    const prefs = loadPreferences();
    if (prefs) {
      set({
        theme: prefs.theme as ThemeType,
        fontFamily: prefs.fontFamily as FontFamilyType,
        layout: prefs.layout as LayoutType,
        sidebarCollapsed: prefs.sidebarCollapsed,
      });
    }

    const savedVersions = loadVersions();
    if (savedVersions.length > 0) {
      set({
        versions: savedVersions,
        selectedVersionIds: savedVersions.slice(0, 2).map((v) => v.id),
      });
      get().computeDiffs();
    }
  },

  updateFps: (fps: number) => {
    set((state) => ({
      performanceStats: { ...state.performanceStats, fps: Math.round(fps) },
    }));
  },
}));
