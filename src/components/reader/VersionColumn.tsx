import React from 'react';
import type { ScriptVersion, AlignedRow, LineDiffMarker, Annotation } from '@/types';
import { LineContent } from './LineContent';
import { X, Edit3 } from 'lucide-react';

interface VersionColumnProps {
  version: ScriptVersion;
  rows: AlignedRow[];
  rowHeight: number;
  markers: LineDiffMarker[] | undefined;
  annotations: Annotation[];
  showLineNumbers: boolean;
  activeDiffId?: string | null;
  onDiffClick?: (diffId: string, lineNumber: number) => void;
  onAnnotationClick?: (annotation: Annotation) => void;
  onRemove?: () => void;
  canRemove?: boolean;
  onStartEdit?: (versionId: string) => void;
  canEdit?: boolean;
  globalScrollTop: number;
  viewportHeight: number;
  versionOffsetY?: number;
  overscan?: number;
}

export const VersionColumn: React.FC<VersionColumnProps> = ({
  version,
  rows,
  rowHeight,
  markers,
  annotations,
  showLineNumbers,
  activeDiffId,
  onDiffClick,
  onAnnotationClick,
  onRemove,
  canRemove = false,
  onStartEdit,
  canEdit = true,
  globalScrollTop,
  viewportHeight,
  versionOffsetY = 0,
  overscan = 15,
}) => {
  const localScrollTop = Math.max(0, globalScrollTop - versionOffsetY);

  const visibleStartIndex = React.useMemo(() => {
    return Math.max(0, Math.floor(localScrollTop / rowHeight) - overscan);
  }, [localScrollTop, rowHeight, overscan]);

  const visibleEndIndex = React.useMemo(() => {
    return Math.min(
      rows.length,
      Math.ceil((localScrollTop + viewportHeight) / rowHeight) + overscan
    );
  }, [localScrollTop, viewportHeight, rowHeight, overscan, rows.length]);

  const visibleRows = React.useMemo(() => {
    return rows.slice(visibleStartIndex, visibleEndIndex).map((row, idx) => ({
      row,
      index: visibleStartIndex + idx,
    }));
  }, [rows, visibleStartIndex, visibleEndIndex]);

  return (
    <div
      className="h-full flex flex-col border-l first:border-l-0"
      style={{
        borderColor: 'var(--border-color)',
        backgroundColor: 'var(--bg-primary)',
      }}
    >
      <div
        className="flex items-center justify-between px-4 py-2 border-b font-medium text-sm flex-shrink-0"
        style={{
          borderColor: 'var(--border-color)',
          backgroundColor: 'var(--bg-secondary)',
          color: 'var(--text-primary)',
        }}
      >
        <div className="flex flex-col">
          <span>{version.name}</span>
          {version.metadata.publisher && (
            <span
              className="text-xs opacity-60"
              style={{ color: 'var(--text-secondary)' }}
            >
              {version.metadata.dynasty && `${version.metadata.dynasty} · `}
              {version.metadata.publisher}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          {canEdit && onStartEdit && version.source !== 'editing' && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onStartEdit(version.id);
              }}
              className="p-1 rounded opacity-70 hover:opacity-100 hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-all text-blue-600 dark:text-blue-400"
              title="编辑该版本"
            >
              <Edit3 size={14} />
            </button>
          )}
          {canRemove && onRemove && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onRemove();
              }}
              className="p-1 rounded opacity-50 hover:opacity-100 hover:bg-black/10 dark:hover:bg-white/20 transition-all"
              title="移除该版本"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      <div
        className="flex-1 relative"
        style={{ backgroundColor: 'var(--bg-primary)', overflow: 'visible' }}
      >
        {visibleRows.map(({ row, index }) => {
          const line = row.versionLines[version.id];
          const lineNumber = line?.lineNumber || index + 1;

          return (
            <div
              key={row.id}
              style={{
                height: rowHeight,
                boxSizing: 'border-box',
                width: '100%',
                position: 'absolute',
                top: index * rowHeight,
                left: 0,
                right: 0,
              }}
              className={row.hasDiff ? 'bg-amber-50/30 dark:bg-amber-900/10' : ''}
            >
              <LineContent
                line={line}
                markers={markers}
                versionId={version.id}
                lineNumber={lineNumber}
                annotations={annotations}
                showLineNumbers={showLineNumbers}
                onDiffClick={onDiffClick}
                onAnnotationClick={onAnnotationClick}
                activeDiffId={activeDiffId}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};
