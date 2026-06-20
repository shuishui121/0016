import React from 'react';
import type { ScriptLine, LineDiffMarker, Annotation } from '@/types';
import { DiffHighlighter } from './DiffHighlighter';
import { MessageSquare } from 'lucide-react';

interface LineContentProps {
  line: ScriptLine | null;
  markers: LineDiffMarker[] | undefined;
  versionId: string;
  lineNumber: number;
  annotations: Annotation[];
  showLineNumbers: boolean;
  onDiffClick?: (diffId: string, lineNumber: number) => void;
  onAnnotationClick?: (annotation: Annotation) => void;
  activeDiffId?: string | null;
}

export const LineContent: React.FC<LineContentProps> = ({
  line,
  markers,
  versionId,
  lineNumber,
  annotations,
  showLineNumbers,
  onDiffClick,
  onAnnotationClick,
  activeDiffId,
}) => {
  const lineAnnotations = annotations.filter((a) => a.lineNumber === lineNumber);
  const hasAnnotation = lineAnnotations.length > 0;

  const getLineTypeClass = (): string => {
    if (!line) return '';
    switch (line.type) {
      case 'zhe':
        return 'font-bold text-lg mt-4 mb-2';
      case 'qupai':
        return 'font-semibold text-base mt-3 mb-1';
      case 'title':
        return 'font-bold text-xl';
      case 'stage':
        return 'italic';
      case 'speech':
        return 'pl-4';
      default:
        return '';
    }
  };

  return (
    <div className={`flex items-start gap-2 py-1 px-2 hover:bg-black/5 dark:hover:bg-white/5 transition-colors ${getLineTypeClass()}`}>
      {showLineNumbers && (
        <span
          className="select-none text-right opacity-50 text-xs flex-shrink-0 pt-0.5"
          style={{ width: '3rem' }}
        >
          {line?.lineNumber || ''}
        </span>
      )}
      <div className="flex-1 min-w-0 flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <DiffHighlighter
            line={line}
            markers={markers}
            versionId={versionId}
            onDiffClick={onDiffClick}
            activeDiffId={activeDiffId}
          />
        </div>
        {hasAnnotation && (
          <button
            className="flex-shrink-0 text-blue-500 hover:text-blue-600 transition-colors p-0.5"
            onClick={(e) => {
              e.stopPropagation();
              onAnnotationClick?.(lineAnnotations[0]);
            }}
            title={`${lineAnnotations.length}条批注`}
          >
            <MessageSquare size={14} className="inline" />
            {lineAnnotations.length > 1 && (
              <span className="text-xs ml-0.5">{lineAnnotations.length}</span>
            )}
          </button>
        )}
      </div>
    </div>
  );
};
