import React, { useRef, useEffect, useCallback, useMemo, useState } from 'react';
import type { Revision, EditSession } from '@/types';
import { Check, X, Clock, User } from 'lucide-react';

interface ScriptEditorProps {
  editSession: EditSession;
  onContentChange: (content: string, cursorOffset: number) => void;
  onAcceptRevision: (revisionId: string) => void;
  onRejectRevision: (revisionId: string) => void;
}

interface ParsedSegment {
  type: 'text' | 'zhe' | 'qupai' | 'stage' | 'speaker' | 'speech';
  content: string;
  startPos: number;
  endPos: number;
}

function parseLineSegments(line: string, lineStartPos: number): ParsedSegment[] {
  const segments: ParsedSegment[] = [];
  const trimmed = line.trim();

  if (!trimmed) {
    segments.push({ type: 'text', content: line, startPos: lineStartPos, endPos: lineStartPos + line.length });
    return segments;
  }

  const zheMatch = line.match(/^(\s*第[一二三四五六七八九十百千万\d]+[出折])/);
  if (zheMatch) {
    const zheText = zheMatch[1];
    segments.push({
      type: 'zhe',
      content: zheText,
      startPos: lineStartPos,
      endPos: lineStartPos + zheText.length,
    });
    const rest = line.slice(zheText.length);
    if (rest) {
      segments.push({
        type: 'text',
        content: rest,
        startPos: lineStartPos + zheText.length,
        endPos: lineStartPos + line.length,
      });
    }
    return segments;
  }

  const qupaiMatch = line.match(/^(\s*【[^】]+】)/);
  if (qupaiMatch) {
    const qupaiText = qupaiMatch[1];
    segments.push({
      type: 'qupai',
      content: qupaiText,
      startPos: lineStartPos,
      endPos: lineStartPos + qupaiText.length,
    });
    const rest = line.slice(qupaiText.length);
    if (rest) {
      segments.push({
        type: 'text',
        content: rest,
        startPos: lineStartPos + qupaiText.length,
        endPos: lineStartPos + line.length,
      });
    }
    return segments;
  }

  const stageMatch = line.match(/^(\s*[（(〔\[][^）)〕\]]+[）)〕\]])/);
  if (stageMatch) {
    const stageText = stageMatch[1];
    segments.push({
      type: 'stage',
      content: stageText,
      startPos: lineStartPos,
      endPos: lineStartPos + stageText.length,
    });
    const rest = line.slice(stageText.length);
    if (rest) {
      segments.push({
        type: 'text',
        content: rest,
        startPos: lineStartPos + stageText.length,
        endPos: lineStartPos + line.length,
      });
    }
    return segments;
  }

  const speechMatch = line.match(/^(\s*)([^：:]+)(：)(.+)/);
  if (speechMatch && speechMatch[2].length < 10) {
    const [, prefix, speaker, colon, content] = speechMatch;
    let pos = lineStartPos;
    if (prefix) {
      segments.push({ type: 'text', content: prefix, startPos: pos, endPos: pos + prefix.length });
      pos += prefix.length;
    }
    segments.push({ type: 'speaker', content: speaker, startPos: pos, endPos: pos + speaker.length });
    pos += speaker.length;
    segments.push({ type: 'text', content: colon, startPos: pos, endPos: pos + colon.length });
    pos += colon.length;
    segments.push({ type: 'speech', content: content, startPos: pos, endPos: pos + content.length });
    return segments;
  }

  segments.push({ type: 'text', content: line, startPos: lineStartPos, endPos: lineStartPos + line.length });
  return segments;
}

function getRevisionAtPosition(revisions: Revision[], pos: number): Revision | null {
  for (const rev of revisions) {
    if (pos >= rev.startPos && pos < rev.endPos) {
      return rev;
    }
  }
  return null;
}

function getRevisionsInRange(revisions: Revision[], start: number, end: number): Revision[] {
  return revisions.filter((rev) => rev.endPos > start && rev.startPos < end);
}

interface RenderNode {
  type: 'segment' | 'revision-insert' | 'revision-delete' | 'revision-replace-new' | 'revision-replace-old';
  content: string;
  startPos: number;
  endPos: number;
  segmentType?: ParsedSegment['type'];
  revision?: Revision;
}

function buildRenderNodes(
  content: string,
  revisions: Revision[],
  showRevisions: boolean
): RenderNode[] {
  const nodes: RenderNode[] = [];
  const lines = content.split('\n');
  let pos = 0;

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const line = lines[lineIdx];
    const lineStart = pos;
    const lineEnd = pos + line.length;

    const lineSegments = parseLineSegments(line, lineStart);

    if (!showRevisions || revisions.length === 0) {
      for (const seg of lineSegments) {
        nodes.push({
          type: 'segment',
          content: seg.content,
          startPos: seg.startPos,
          endPos: seg.endPos,
          segmentType: seg.type,
        });
      }
    } else {
      const lineRevisions = getRevisionsInRange(revisions, lineStart, lineEnd);

      if (lineRevisions.length === 0) {
        for (const seg of lineSegments) {
          nodes.push({
            type: 'segment',
            content: seg.content,
            startPos: seg.startPos,
            endPos: seg.endPos,
            segmentType: seg.type,
          });
        }
      } else {
        for (const seg of lineSegments) {
          const segRevisions = getRevisionsInRange(lineRevisions, seg.startPos, seg.endPos);

          if (segRevisions.length === 0) {
            nodes.push({
              type: 'segment',
              content: seg.content,
              startPos: seg.startPos,
              endPos: seg.endPos,
              segmentType: seg.type,
            });
          } else {
            let cursor = seg.startPos;

            for (const rev of segRevisions) {
              if (rev.startPos > cursor) {
                nodes.push({
                  type: 'segment',
                  content: content.slice(cursor, rev.startPos),
                  startPos: cursor,
                  endPos: rev.startPos,
                  segmentType: seg.type,
                });
              }

              if (rev.type === 'insert') {
                nodes.push({
                  type: 'revision-insert',
                  content: content.slice(rev.startPos, rev.endPos),
                  startPos: rev.startPos,
                  endPos: rev.endPos,
                  segmentType: seg.type,
                  revision: rev,
                });
              } else if (rev.type === 'delete') {
                nodes.push({
                  type: 'revision-delete',
                  content: rev.oldText,
                  startPos: rev.startPos,
                  endPos: rev.startPos,
                  segmentType: seg.type,
                  revision: rev,
                });
              } else if (rev.type === 'replace') {
                nodes.push({
                  type: 'revision-replace-old',
                  content: rev.oldText,
                  startPos: rev.startPos,
                  endPos: rev.startPos,
                  segmentType: seg.type,
                  revision: rev,
                });
                nodes.push({
                  type: 'revision-replace-new',
                  content: content.slice(rev.startPos, rev.endPos),
                  startPos: rev.startPos,
                  endPos: rev.endPos,
                  segmentType: seg.type,
                  revision: rev,
                });
              }

              cursor = rev.endPos;
            }

            if (cursor < seg.endPos) {
              nodes.push({
                type: 'segment',
                content: content.slice(cursor, seg.endPos),
                startPos: cursor,
                endPos: seg.endPos,
                segmentType: seg.type,
              });
            }
          }
        }
      }
    }

    if (lineIdx < lines.length - 1) {
      pos = lineEnd + 1;
    } else {
      pos = lineEnd;
    }
  }

  return nodes;
}

function getSegmentClass(type: ParsedSegment['type']): string {
  switch (type) {
    case 'zhe':
      return 'font-bold text-lg';
    case 'qupai':
      return 'font-semibold';
    case 'stage':
      return 'italic';
    case 'speaker':
      return 'font-medium';
    case 'speech':
      return '';
    default:
      return '';
  }
}

function getSegmentStyle(type: ParsedSegment['type']): React.CSSProperties {
  const base: React.CSSProperties = { fontFamily: 'var(--font-family-content)' };
  switch (type) {
    case 'zhe':
      return { ...base, color: 'var(--text-primary)' };
    case 'qupai':
      return { ...base, color: '#7c3aed' };
    case 'stage':
      return { ...base, color: '#059669' };
    case 'speaker':
      return { ...base, color: '#dc2626' };
    default:
      return base;
  }
}

function formatTimestamp(ts: number): string {
  const date = new Date(ts);
  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const ScriptEditor: React.FC<ScriptEditorProps> = ({
  editSession,
  onContentChange,
  onAcceptRevision,
  onRejectRevision,
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const [hoveredRevision, setHoveredRevision] = useState<string | null>(null);
  const [tooltipPosition, setTooltipPosition] = useState<{ x: number; y: number } | null>(null);

  const renderNodes = useMemo(() => {
    return buildRenderNodes(editSession.content, editSession.revisions, editSession.showRevisions);
  }, [editSession.content, editSession.revisions, editSession.showRevisions]);

  const handleInput = useCallback(() => {
    if (!editorRef.current) return;

    const content = editorRef.current.innerText;

    const selection = window.getSelection();
    let cursorOffset = 0;
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      const preCaretRange = range.cloneRange();
      preCaretRange.selectNodeContents(editorRef.current);
      preCaretRange.setEnd(range.endContainer, range.endOffset);
      cursorOffset = preCaretRange.toString().length;
    }

    onContentChange(content, cursorOffset);
  }, [onContentChange]);

  useEffect(() => {
    if (!editorRef.current) return;

    const currentContent = editorRef.current.innerText;
    if (currentContent !== editSession.content) {
      editorRef.current.innerText = editSession.content;
    }
  }, [editSession.content]);

  const handleRevisionMouseEnter = (e: React.MouseEvent, revisionId: string) => {
    setHoveredRevision(revisionId);
    setTooltipPosition({ x: e.clientX, y: e.clientY });
  };

  const handleRevisionMouseLeave = () => {
    setHoveredRevision(null);
    setTooltipPosition(null);
  };

  const handleAcceptRevision = (e: React.MouseEvent, revisionId: string) => {
    e.stopPropagation();
    onAcceptRevision(revisionId);
  };

  const handleRejectRevision = (e: React.MouseEvent, revisionId: string) => {
    e.stopPropagation();
    onRejectRevision(revisionId);
  };

  const renderNodeElement = (node: RenderNode, index: number) => {
    const key = `${node.type}-${node.startPos}-${index}`;

    if (node.type === 'segment') {
      return (
        <span
          key={key}
          className={getSegmentClass(node.segmentType!)}
          style={getSegmentStyle(node.segmentType!)}
        >
          {node.content || '\u00A0'}
        </span>
      );
    }

    const isHovered = hoveredRevision === node.revision?.id;
    const isAccepted = node.revision?.accepted === true;
    const isRejected = node.revision?.accepted === false;

    let revisionStyle: React.CSSProperties = {};
    let revisionClass = '';

    if (node.type === 'revision-insert' || node.type === 'revision-replace-new') {
      revisionStyle = {
        textDecoration: 'underline',
        textDecorationColor: '#22c55e',
        textDecorationThickness: '2px',
        textUnderlineOffset: '2px',
        backgroundColor: isAccepted ? 'rgba(34, 197, 94, 0.15)' : 'rgba(34, 197, 94, 0.08)',
      };
      revisionClass = 'revision-insert';
    } else if (node.type === 'revision-delete' || node.type === 'revision-replace-old') {
      revisionStyle = {
        textDecoration: 'line-through',
        textDecorationColor: '#ef4444',
        textDecorationThickness: '2px',
        backgroundColor: isRejected ? 'rgba(239, 68, 68, 0.15)' : 'rgba(239, 68, 68, 0.08)',
      };
      revisionClass = 'revision-delete';
    }

    if (isHovered) {
      revisionStyle.boxShadow = '0 0 0 2px rgba(59, 130, 246, 0.5)';
      revisionStyle.borderRadius = '2px';
    }

    if (node.revision?.accepted === true) {
      revisionStyle.opacity = 0.7;
    }

    return (
      <span
        key={key}
        className={`${revisionClass} ${getSegmentClass(node.segmentType!)} relative cursor-pointer inline-block`}
        style={{ ...revisionStyle, ...getSegmentStyle(node.segmentType!) }}
        onMouseEnter={(e) => handleRevisionMouseEnter(e, node.revision!.id)}
        onMouseLeave={handleRevisionMouseLeave}
      >
        {node.content || '\u00A0'}
        {isHovered && node.revision && (
          <div
            className="absolute z-50 -top-12 left-1/2 -translate-x-1/2 bg-white dark:bg-gray-800 rounded-lg shadow-lg border px-3 py-2 text-xs whitespace-nowrap"
            style={{ borderColor: 'var(--border-color)' }}
          >
            <div className="flex items-center gap-2 mb-1">
              <User size={12} />
              <span>{node.revision.author}</span>
            </div>
            <div className="flex items-center gap-2 mb-2">
              <Clock size={12} />
              <span>{formatTimestamp(node.revision.timestamp)}</span>
            </div>
            {node.revision.accepted === null && (
              <div className="flex items-center gap-1">
                <button
                  onClick={(e) => handleAcceptRevision(e, node.revision!.id)}
                  className="p-1 rounded bg-green-500 text-white hover:bg-green-600 transition-colors"
                  title="接受"
                >
                  <Check size={12} />
                </button>
                <button
                  onClick={(e) => handleRejectRevision(e, node.revision!.id)}
                  className="p-1 rounded bg-red-500 text-white hover:bg-red-600 transition-colors"
                  title="拒绝"
                >
                  <X size={12} />
                </button>
              </div>
            )}
            {node.revision.accepted === true && (
              <span className="text-green-600 text-xs">已接受</span>
            )}
            {node.revision.accepted === false && (
              <span className="text-red-600 text-xs">已拒绝</span>
            )}
          </div>
        )}
      </span>
    );
  };

  return (
    <div className="h-full flex flex-col">
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={handleInput}
        className="flex-1 p-4 overflow-y-auto outline-none whitespace-pre-wrap leading-relaxed"
        style={{
          backgroundColor: 'var(--bg-primary)',
          color: 'var(--text-primary)',
          fontFamily: 'var(--font-family-content)',
        }}
      >
        {renderNodes.map((node, idx) => renderNodeElement(node, idx))}
      </div>
    </div>
  );
};
