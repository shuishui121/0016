export type LineType = 'text' | 'title' | 'qupai' | 'zhe' | 'speech' | 'stage';

export type DiffType = 'same' | 'unique' | 'variation' | 'missing';

export type ThemeType = 'light' | 'dark' | 'eye-care';

export type FontFamilyType = 'song' | 'fangsong';

export type LayoutType = 'horizontal' | 'vertical';

export interface ScriptLineMetadata {
  zheName?: string;
  qupaiName?: string;
  speaker?: string;
}

export interface ScriptLine {
  id: string;
  lineNumber: number;
  content: string;
  type: LineType;
  metadata?: ScriptLineMetadata;
}

export interface ScriptVersionMetadata {
  dynasty?: string;
  publisher?: string;
  year?: string;
}

export interface ScriptVersion {
  id: string;
  name: string;
  source: string;
  lines: ScriptLine[];
  metadata: ScriptVersionMetadata;
}

export interface DiffSegment {
  id: string;
  type: DiffType;
  content: string;
  versionIds: string[];
  startLine: number;
  endLine: number;
  startChar: number;
  endChar: number;
}

export interface DiffMarkerSegment {
  start: number;
  end: number;
  type: DiffType;
  diffId: string;
}

export interface LineDiffMarker {
  lineId: string;
  versionId: string;
  segments: DiffMarkerSegment[];
}

export interface AlignedRow {
  id: string;
  rowIndex: number;
  versionLines: Record<string, ScriptLine | null>;
  hasDiff: boolean;
  diffIds: string[];
}

export interface Annotation {
  id: string;
  diffId: string;
  versionIds: string[];
  content: string;
  createdAt: number;
  updatedAt: number;
  lineNumber: number;
}

export interface TocNode {
  id: string;
  name: string;
  type: 'zhe' | 'qupai';
  startLine: number;
  endLine: number;
  diffCount: number;
  children?: TocNode[];
}

export interface AppPreferences {
  theme: ThemeType;
  fontFamily: FontFamilyType;
  layout: LayoutType;
  sidebarCollapsed: boolean;
}

export interface PerformanceStats {
  diffTimeMs: number;
  totalChars: number;
  totalDiffs: number;
  fps: number;
}

export interface VirtualScrollState {
  scrollTop: number;
  viewportHeight: number;
  rowHeight: number;
  totalRows: number;
  overscan: number;
  visibleStartIndex: number;
  visibleEndIndex: number;
  offsetY: number;
  totalHeight: number;
}

export type RevisionType = 'insert' | 'delete' | 'replace';

export interface Revision {
  id: string;
  type: RevisionType;
  oldText: string;
  newText: string;
  startPos: number;
  endPos: number;
  author: string;
  timestamp: number;
  accepted: boolean | null;
  lineNumber?: number;
}

export interface CursorPosition {
  line: number;
  column: number;
  offset: number;
}

export interface TextSelection {
  start: CursorPosition;
  end: CursorPosition;
  text: string;
}

export interface EditSession {
  versionId: string;
  editingVersionId: string;
  content: string;
  originalContent: string;
  cursorPosition: CursorPosition | null;
  selections: TextSelection[];
  revisions: Revision[];
  isEditing: boolean;
  showRevisions: boolean;
  lastModified: number;
  author: string;
}

export type ExportFormat = 'html' | 'markdown';

