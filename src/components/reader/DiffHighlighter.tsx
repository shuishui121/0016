import React from 'react';
import type { LineDiffMarker, DiffMarkerSegment, ScriptLine } from '@/types';

interface DiffHighlighterProps {
  line: ScriptLine | null;
  markers: LineDiffMarker[] | undefined;
  versionId: string;
  onDiffClick?: (diffId: string, lineNumber: number) => void;
  activeDiffId?: string | null;
}

export const DiffHighlighter: React.FC<DiffHighlighterProps> = ({
  line,
  markers,
  versionId,
  onDiffClick,
  activeDiffId,
}) => {
  if (!line) {
    return (
      <div className="w-full h-full border-2 border-dashed rounded opacity-40" style={{ borderColor: 'var(--border-color)' }} />
    );
  }

  const lineMarker = markers?.find((m) => m.lineId === line.id);

  if (!lineMarker || lineMarker.segments.length === 0) {
    return (
      <span className="whitespace-pre-wrap" style={{ fontFamily: 'var(--font-family-content)' }}>
        {line.content || '\u00A0'}
      </span>
    );
  }

  const segments: Array<{ text: string; seg?: DiffMarkerSegment }> = [];
  let lastEnd = 0;

  const sortedSegments = [...lineMarker.segments].sort((a, b) => a.start - b.start);

  for (const seg of sortedSegments) {
    if (seg.start > lastEnd) {
      segments.push({ text: line.content.slice(lastEnd, seg.start) });
    }
    segments.push({
      text: line.content.slice(seg.start, seg.end),
      seg,
    });
    lastEnd = seg.end;
  }

  if (lastEnd < line.content.length) {
    segments.push({ text: line.content.slice(lastEnd) });
  }

  const getDiffStyle = (type: string, isActive: boolean): React.CSSProperties => {
    const base: React.CSSProperties = {
      borderRadius: '2px',
      padding: '0 2px',
      cursor: 'pointer',
      transition: 'all 0.15s ease',
    };

    if (type === 'unique') {
      base.backgroundColor = 'var(--diff-unique)';
    } else if (type === 'variation') {
      base.backgroundColor = 'var(--diff-variation)';
    } else if (type === 'missing') {
      base.backgroundColor = 'var(--diff-missing)';
    }

    if (isActive) {
      base.boxShadow = '0 0 0 2px rgba(59, 130, 246, 0.6)';
      base.transform = 'scale(1.02)';
    }

    return base;
  };

  return (
    <span style={{ fontFamily: 'var(--font-family-content)' }} className="whitespace-pre-wrap">
      {segments.map((seg, idx) => {
        if (!seg.seg) {
          return <React.Fragment key={idx}>{seg.text || '\u00A0'}</React.Fragment>;
        }

        const isActive = activeDiffId === seg.seg.diffId;

        return (
          <span
            key={idx}
            style={getDiffStyle(seg.seg.type, isActive)}
            onClick={(e) => {
              e.stopPropagation();
              onDiffClick?.(seg.seg!.diffId, line.lineNumber);
            }}
            className="hover:brightness-110 inline-block"
            title={`点击查看各版本差异详情`}
          >
            {seg.text || '\u00A0'}
          </span>
        );
      })}
    </span>
  );
};
