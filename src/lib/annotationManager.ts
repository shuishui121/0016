import type { Annotation, ScriptVersion } from '@/types';

function generateId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function getAnnotationKey(versionIds: string[]): string {
  const sorted = [...versionIds].sort();
  return `annotations_${sorted.join('_')}`;
}

const PREFERENCES_KEY = 'app_preferences';
const VERSIONS_KEY = 'script_versions';

export function loadAnnotations(versionIds: string[]): Annotation[] {
  try {
    const key = getAnnotationKey(versionIds);
    const data = localStorage.getItem(key);
    if (data) {
      return JSON.parse(data);
    }
  } catch (e) {
    console.error('Failed to load annotations:', e);
  }
  return [];
}

export function saveAnnotations(versionIds: string[], annotations: Annotation[]): void {
  try {
    const key = getAnnotationKey(versionIds);
    localStorage.setItem(key, JSON.stringify(annotations));
  } catch (e) {
    console.error('Failed to save annotations:', e);
  }
}

export function addAnnotation(
  versionIds: string[],
  diffId: string,
  lineNumber: number,
  content: string
): Annotation {
  const annotations = loadAnnotations(versionIds);
  const now = Date.now();
  const annotation: Annotation = {
    id: generateId(),
    diffId,
    versionIds,
    content,
    createdAt: now,
    updatedAt: now,
    lineNumber,
  };
  annotations.push(annotation);
  saveAnnotations(versionIds, annotations);
  return annotation;
}

export function updateAnnotation(
  versionIds: string[],
  annotationId: string,
  content: string
): Annotation | null {
  const annotations = loadAnnotations(versionIds);
  const idx = annotations.findIndex((a) => a.id === annotationId);
  if (idx !== -1) {
    annotations[idx].content = content;
    annotations[idx].updatedAt = Date.now();
    saveAnnotations(versionIds, annotations);
    return annotations[idx];
  }
  return null;
}

export function deleteAnnotation(versionIds: string[], annotationId: string): boolean {
  const annotations = loadAnnotations(versionIds);
  const filtered = annotations.filter((a) => a.id !== annotationId);
  if (filtered.length !== annotations.length) {
    saveAnnotations(versionIds, filtered);
    return true;
  }
  return false;
}

export function getAnnotationsForDiff(
  versionIds: string[],
  diffId: string
): Annotation[] {
  const annotations = loadAnnotations(versionIds);
  return annotations.filter((a) => a.diffId === diffId);
}

export function getAnnotationsForLine(
  versionIds: string[],
  lineNumber: number
): Annotation[] {
  const annotations = loadAnnotations(versionIds);
  return annotations.filter((a) => a.lineNumber === lineNumber);
}

export interface SavedPreferences {
  theme: string;
  fontFamily: string;
  layout: string;
  sidebarCollapsed: boolean;
}

export function loadPreferences(): SavedPreferences | null {
  try {
    const data = localStorage.getItem(PREFERENCES_KEY);
    if (data) {
      return JSON.parse(data);
    }
  } catch (e) {
    console.error('Failed to load preferences:', e);
  }
  return null;
}

export function savePreferences(prefs: SavedPreferences): void {
  try {
    localStorage.setItem(PREFERENCES_KEY, JSON.stringify(prefs));
  } catch (e) {
    console.error('Failed to save preferences:', e);
  }
}

export function saveVersions(versions: ScriptVersion[]): void {
  try {
    const toSave = versions.map((v) => ({
      id: v.id,
      name: v.name,
      source: v.source,
      lines: v.lines,
      metadata: v.metadata,
    }));
    localStorage.setItem(VERSIONS_KEY, JSON.stringify(toSave));
  } catch (e) {
    console.error('Failed to save versions:', e);
  }
}

export function loadVersions(): ScriptVersion[] {
  try {
    const data = localStorage.getItem(VERSIONS_KEY);
    if (data) {
      return JSON.parse(data);
    }
  } catch (e) {
    console.error('Failed to load versions:', e);
  }
  return [];
}

export function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}
