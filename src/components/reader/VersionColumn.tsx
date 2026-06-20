import React from 'react';
import type { ScriptVersion, AlignedRow, LineDiffMarker, Annotation } from '@/types';
import { LineContent } from './LineContent';
import { X } from 'lucide-react';

interface VersionColumnProps {
  version: ScriptVersion;
  rows: AlignedRow[];
  visibleStartIndex: number;
  visibleEndIndex: number;
  offsetY: number;
  rowHeight: number;
  markers: LineDiffMarker[] | undefined;
  annotations: Annotation[];
  showLineNumbers: boolean;
  activeDiffId?: string | null;
  onDiffClick?: (diffId: string, lineNumber: number) => void;
  onAnnotationClick?: (annotation: Annotation) => void;
  onRemove?: () => void;
  canRemove?: boolean;
}

export const VersionColumn: React.FC<VersionColumnProps> = ({
  version,
  rows,
  visibleStartIndex,
  visibleEndIndex,
  offsetY,
  rowHeight,
  markers,
  annotations,
  showLineNumbers,
  activeDiffId,
  onDiffClick,
  onAnnotationClick,
  onRemove,
  canRemove = false,
}) => {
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
        {canRemove && onRemove && (
          <button
            onClick={onRemove}
            className="p-1 rounded opacity-50 hover:opacity-100 hover:bg-black/10 dark:hover:bg-white/20 transition-all"
            title="移除该版本"
          >
            <X size={14} />
          </button>
        )}
      </div>

      <div
        className="flex-1 relative overflow-hidden"
        style={{ backgroundColor: 'var(--bg-primary)' }}
      >
        <div
          style={{
            transform: `translate3d(0, ${offsetY}px, 0)`,
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            willChange: 'transform',
          }}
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
    </div>
  );
};
