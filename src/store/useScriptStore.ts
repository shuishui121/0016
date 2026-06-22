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
  EditSession,
  Revision,
  CursorPosition,
  TextSelection,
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
  editSession: EditSession | null;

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

  startEdit: (versionId: string) => void;
  updateContent: (newContent: string, cursorOffset?: number) => void;
  saveAsNewVersion: (newName: string) => void;
  acceptRevision: (revisionId: string) => void;
  rejectRevision: (revisionId: string) => void;
  acceptAllRevisions: () => void;
  rejectAllRevisions: () => void;
  toggleShowRevisions: () => void;
  cancelEdit: () => void;
  setCursorPosition: (pos: CursorPosition | null) => void;
  setSelections: (selections: TextSelection[]) => void;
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
  editSession: null,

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

    const doCompute = () => {
      const currentState = get();
      const selectedVersions = currentState.selectedVersionIds
        .map((id) => currentState.versions.find((v) => v.id === id))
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

      const annotations = loadAnnotations(currentState.selectedVersionIds);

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
    };

    if (typeof requestIdleCallback !== 'undefined') {
      const handle = requestIdleCallback(doCompute, { timeout: 500 });
      setTimeout(() => {
        if (get().isComputing) {
          cancelIdleCallback?.(handle);
          doCompute();
        }
      }, 200);
    } else {
      setTimeout(doCompute, 0);
    }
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
        const rowHeight = 36;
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

  startEdit: (versionId: string) => {
    const { versions, selectedVersionIds } = get();
    const sourceVersion = versions.find((v) => v.id === versionId);
    if (!sourceVersion) return;

    const content = sourceVersion.lines.map((l) => l.content).join('\n');
    const author = '当前用户';
    const editingVersionId = `editing_${Date.now()}`;

    const editingVersion = parseScript(
      content,
      `${sourceVersion.name}（编辑中）`,
      'editing',
      {
        ...(sourceVersion.metadata as Record<string, string>),
      }
    );
    editingVersion.id = editingVersionId;

    const newVersions = [...versions, editingVersion];
    const newSelected = selectedVersionIds.includes(versionId)
      ? selectedVersionIds.map((id) => (id === versionId ? editingVersionId : id))
      : [...selectedVersionIds, editingVersionId].slice(0, 4);

    set({
      versions: newVersions,
      selectedVersionIds: newSelected,
      editSession: {
        versionId,
        editingVersionId,
        content,
        originalContent: content,
        cursorPosition: null,
        selections: [],
        revisions: [],
        isEditing: true,
        showRevisions: true,
        lastModified: Date.now(),
        author,
      },
    });

    get().computeDiffs();
  },

  updateContent: (newContent: string, cursorOffset?: number) => {
    const { editSession, versions } = get();
    if (!editSession || !editSession.isEditing) return;

    const oldContent = editSession.content;
    if (oldContent === newContent) return;

    const revisions = generateRevisions(oldContent, newContent, editSession.author, editSession.revisions);

    let cursorPosition: CursorPosition | null = null;
    if (cursorOffset !== undefined) {
      const linesBefore = newContent.slice(0, cursorOffset).split('\n');
      cursorPosition = {
        line: linesBefore.length - 1,
        column: linesBefore[linesBefore.length - 1].length,
        offset: cursorOffset,
      };
    }

    const editingVersion = versions.find((v) => v.id === editSession.editingVersionId);
    if (editingVersion) {
      const sourceVersion = versions.find((v) => v.id === editSession.versionId);
      const updatedVersion = parseScript(
        newContent,
        editingVersion.name,
        'editing',
        sourceVersion?.metadata ? { ...(sourceVersion.metadata as Record<string, string>) } : {}
      );
      updatedVersion.id = editingVersion.id;

      const newVersions = versions.map((v) =>
        v.id === editingVersion.id ? updatedVersion : v
      );

      set({
        versions: newVersions,
        editSession: {
          ...editSession,
          content: newContent,
          revisions,
          cursorPosition,
          lastModified: Date.now(),
        },
      });

      get().computeDiffs();
    } else {
      set({
        editSession: {
          ...editSession,
          content: newContent,
          revisions,
          cursorPosition,
          lastModified: Date.now(),
        },
      });
    }
  },

  saveAsNewVersion: (newName: string) => {
    const { editSession, versions, selectedVersionIds, computeDiffs } = get();
    if (!editSession) return;

    const sourceVersion = versions.find((v) => v.id === editSession.versionId);
    if (!sourceVersion) return;

    const newVersion = parseScript(
      editSession.content,
      newName,
      'edited',
      {
        ...(sourceVersion.metadata as Record<string, string>),
        publisher: sourceVersion.metadata.publisher
          ? `${sourceVersion.metadata.publisher} (修订版)`
          : '修订版',
      }
    );

    const newVersions = versions
      .filter((v) => v.id !== editSession.editingVersionId)
      .concat(newVersion);

    const newSelected = selectedVersionIds
      .map((id) => (id === editSession.editingVersionId ? newVersion.id : id))
      .filter((id) => id !== editSession.editingVersionId);

    set({
      versions: newVersions,
      selectedVersionIds: newSelected.slice(0, 4),
      editSession: null,
    });

    saveVersions(newVersions.filter((v) => v.source !== 'editing'));
    computeDiffs();
  },

  acceptRevision: (revisionId: string) => {
    const { editSession } = get();
    if (!editSession) return;

    const revisions = editSession.revisions.map((r) =>
      r.id === revisionId ? { ...r, accepted: true } : r
    );

    set({
      editSession: {
        ...editSession,
        revisions,
      },
    });
  },

  rejectRevision: (revisionId: string) => {
    const { editSession } = get();
    if (!editSession) return;

    const revision = editSession.revisions.find((r) => r.id === revisionId);
    if (!revision) return;

    let newContent = editSession.content;
    if (revision.type === 'insert') {
      newContent = newContent.slice(0, revision.startPos) + newContent.slice(revision.endPos);
    } else if (revision.type === 'delete') {
      newContent = newContent.slice(0, revision.startPos) + revision.oldText + newContent.slice(revision.startPos);
    } else if (revision.type === 'replace') {
      newContent = newContent.slice(0, revision.startPos) + revision.oldText + newContent.slice(revision.endPos);
    }

    const revisions = editSession.revisions.filter((r) => r.id !== revisionId);

    set({
      editSession: {
        ...editSession,
        content: newContent,
        revisions,
      },
    });
  },

  acceptAllRevisions: () => {
    const { editSession } = get();
    if (!editSession) return;

    const revisions = editSession.revisions.map((r) => ({ ...r, accepted: true }));

    set({
      editSession: {
        ...editSession,
        revisions,
      },
    });
  },

  rejectAllRevisions: () => {
    const { editSession } = get();
    if (!editSession) return;

    set({
      editSession: {
        ...editSession,
        content: editSession.originalContent,
        revisions: [],
      },
    });
  },

  toggleShowRevisions: () => {
    const { editSession } = get();
    if (!editSession) return;

    set({
      editSession: {
        ...editSession,
        showRevisions: !editSession.showRevisions,
      },
    });
  },

  cancelEdit: () => {
    const { editSession, versions, selectedVersionIds } = get();
    if (!editSession) return;

    const newVersions = versions.filter((v) => v.id !== editSession.editingVersionId);
    const newSelected = selectedVersionIds
      .filter((id) => id !== editSession.editingVersionId);

    if (newSelected.length < 2 && editSession.versionId) {
      const sourceVersionExists = newVersions.some((v) => v.id === editSession.versionId);
      if (sourceVersionExists && !newSelected.includes(editSession.versionId)) {
        newSelected.push(editSession.versionId);
      }
    }

    set({
      versions: newVersions,
      selectedVersionIds: newSelected.slice(0, 4),
      editSession: null,
    });

    if (newSelected.length >= 2) {
      get().computeDiffs();
    } else {
      set({ alignedRows: [], diffs: [], lineMarkers: {}, toc: [] });
    }
  },

  setCursorPosition: (pos: CursorPosition | null) => {
    const { editSession } = get();
    if (!editSession) return;

    set({
      editSession: {
        ...editSession,
        cursorPosition: pos,
      },
    });
  },

  setSelections: (selections: TextSelection[]) => {
    const { editSession } = get();
    if (!editSession) return;

    set({
      editSession: {
        ...editSession,
        selections,
      },
    });
  },
}));

function generateId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function findDiffRange(oldText: string, newText: string): { start: number; oldEnd: number; newEnd: number } {
  let start = 0;
  const maxStart = Math.min(oldText.length, newText.length);
  while (start < maxStart && oldText[start] === newText[start]) {
    start++;
  }

  let oldEnd = oldText.length;
  let newEnd = newText.length;
  while (oldEnd > start && newEnd > start && oldText[oldEnd - 1] === newText[newEnd - 1]) {
    oldEnd--;
    newEnd--;
  }

  return { start, oldEnd, newEnd };
}

function generateRevisions(
  oldContent: string,
  newContent: string,
  author: string,
  existingRevisions: Revision[]
): Revision[] {
  const { start, oldEnd, newEnd } = findDiffRange(oldContent, newContent);

  const oldText = oldContent.slice(start, oldEnd);
  const newText = newContent.slice(start, newEnd);

  if (oldText === '' && newText === '') {
    return existingRevisions;
  }

  const now = Date.now();
  const MERGE_THRESHOLD = 2000;

  let type: 'insert' | 'delete' | 'replace';
  if (oldText === '') {
    type = 'insert';
  } else if (newText === '') {
    type = 'delete';
  } else {
    type = 'replace';
  }

  const lastRevision = existingRevisions.length > 0
    ? existingRevisions[existingRevisions.length - 1]
    : null;

  const canMerge = lastRevision
    && lastRevision.type === type
    && (now - lastRevision.timestamp) < MERGE_THRESHOLD
    && lastRevision.accepted === null;

  if (canMerge && lastRevision) {
    const mergedRevision: Revision = {
      ...lastRevision,
      newText: type === 'insert' || type === 'replace' ? newContent.slice(lastRevision.startPos, newEnd) : lastRevision.newText,
      oldText: type === 'delete' || type === 'replace' ? oldContent.slice(lastRevision.startPos, oldEnd) : lastRevision.oldText,
      endPos: type === 'insert' || type === 'replace' ? newEnd : lastRevision.endPos,
      timestamp: now,
    };

    const newRevisions = [...existingRevisions.slice(0, -1), mergedRevision];
    return adjustRevisionsForContent(newRevisions, oldContent, newContent, start, newEnd);
  }

  const newRevision: Revision = {
    id: generateId(),
    type,
    oldText,
    newText,
    startPos: start,
    endPos: newEnd,
    author,
    timestamp: now,
    accepted: null,
  };

  return adjustRevisionsForContent([...existingRevisions, newRevision], oldContent, newContent, start, newEnd);
}

function adjustRevisionsForContent(
  revisions: Revision[],
  oldContent: string,
  newContent: string,
  changeStart: number,
  changeNewEnd: number
): Revision[] {
  const oldLen = oldContent.length - changeStart;
  const newLen = newContent.length - changeStart;
  const delta = newLen - oldLen;

  return revisions.map((rev, idx) => {
    if (idx === revisions.length - 1) return rev;

    if (rev.startPos >= changeNewEnd) {
      return {
        ...rev,
        startPos: rev.startPos + delta,
        endPos: rev.endPos + delta,
      };
    }

    return rev;
  });
}
