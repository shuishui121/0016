import React, { useState } from 'react';
import type { DiffSegment, ScriptVersion, Annotation } from '@/types';
import { X, MessageSquare, Plus, Trash2 } from 'lucide-react';
import { formatDate } from '@/lib/annotationManager';

interface DiffModalProps {
  diff: DiffSegment | null;
  versions: ScriptVersion[];
  annotations: Annotation[];
  onClose: () => void;
  onAddAnnotation: (diffId: string, lineNumber: number, content: string) => void;
  onUpdateAnnotation: (annotationId: string, content: string) => void;
  onDeleteAnnotation: (annotationId: string) => void;
}

export const DiffModal: React.FC<DiffModalProps> = ({
  diff,
  versions,
  annotations,
  onClose,
  onAddAnnotation,
  onUpdateAnnotation,
  onDeleteAnnotation,
}) => {
  const [newAnnotation, setNewAnnotation] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState('');

  if (!diff) return null;

  const diffAnnotations = annotations.filter((a) => a.diffId === diff.id);

  const getVersionContent = (versionId: string): string => {
    if (diff.versionIds.includes(versionId)) {
      return diff.content;
    }
    const version = versions.find((v) => v.id === versionId);
    if (version) {
      const line = version.lines.find(
        (l) => l.lineNumber >= diff.startLine && l.lineNumber <= diff.endLine
      );
      if (line) {
        return line.content.slice(diff.startChar, diff.endChar) || '(无内容)';
      }
    }
    return '(缺失)';
  };

  const handleAddAnnotation = () => {
    if (newAnnotation.trim()) {
      onAddAnnotation(diff.id, diff.startLine, newAnnotation.trim());
      setNewAnnotation('');
    }
  };

  const handleStartEdit = (annotation: Annotation) => {
    setEditingId(annotation.id);
    setEditingContent(annotation.content);
  };

  const handleSaveEdit = () => {
    if (editingId && editingContent.trim()) {
      onUpdateAnnotation(editingId, editingContent.trim());
      setEditingId(null);
      setEditingContent('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
      />
      <div
        className="relative w-full max-w-3xl max-h-[80vh] rounded-lg shadow-2xl overflow-hidden flex flex-col"
        style={{
          backgroundColor: 'var(--bg-primary)',
          color: 'var(--text-primary)',
        }}
      >
        <div
          className="flex items-center justify-between px-6 py-4 border-b"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <h3 className="font-semibold text-lg">差异详情对照</h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <div className="mb-6">
            <div
              className="text-sm mb-3 font-medium"
              style={{ color: 'var(--text-secondary)' }}
            >
              位置：第 {diff.startLine} 行，字符 {diff.startChar}-{diff.endChar}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr
                    className="border-b"
                    style={{ borderColor: 'var(--border-color)' }}
                  >
                    <th
                      className="text-left py-2 px-3 font-medium"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      版本
                    </th>
                    <th
                      className="text-left py-2 px-3 font-medium"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      内容
                    </th>
                    <th
                      className="text-left py-2 px-3 font-medium"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      状态
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {versions.map((version) => {
                    const content = getVersionContent(version.id);
                    const hasDiff = diff.versionIds.includes(version.id);

                    return (
                      <tr
                        key={version.id}
                        className="border-b last:border-b-0"
                        style={{ borderColor: 'var(--border-color)' }}
                      >
                        <td
                          className="py-3 px-3 font-medium whitespace-nowrap"
                          style={{ width: '150px' }}
                        >
                          {version.name}
                        </td>
                        <td
                          className="py-3 px-3"
                          style={{
                            fontFamily: 'var(--font-family-content)',
                            backgroundColor: hasDiff ? 'var(--diff-variation)' : 'transparent',
                          }}
                        >
                          {content || '(空)'}
                        </td>
                        <td
                          className="py-3 px-3 whitespace-nowrap"
                          style={{ width: '100px' }}
                        >
                          {hasDiff ? (
                            <span className="text-xs px-2 py-1 rounded bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                              有差异
                            </span>
                          ) : (
                            <span className="text-xs px-2 py-1 rounded bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300">
                              相同
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 mb-3">
              <MessageSquare size={16} style={{ color: 'var(--text-secondary)' }} />
              <span
                className="font-medium"
                style={{ color: 'var(--text-secondary)' }}
              >
                批注 ({diffAnnotations.length})
              </span>
            </div>

            <div className="space-y-3 mb-4">
              {diffAnnotations.map((annotation) => (
                <div
                  key={annotation.id}
                  className="p-3 rounded-lg"
                  style={{ backgroundColor: 'var(--bg-secondary)' }}
                >
                  {editingId === annotation.id ? (
                    <div className="space-y-2">
                      <textarea
                        value={editingContent}
                        onChange={(e) => setEditingContent(e.target.value)}
                        className="w-full p-2 rounded border text-sm"
                        style={{
                          backgroundColor: 'var(--bg-primary)',
                          borderColor: 'var(--border-color)',
                          color: 'var(--text-primary)',
                        }}
                        rows={3}
                        autoFocus
                      />
                      <div className="flex gap-2 justify-end">
                        <button
                          onClick={() => setEditingId(null)}
                          className="px-3 py-1 text-sm rounded hover:bg-black/10 dark:hover:bg-white/10"
                        >
                          取消
                        </button>
                        <button
                          onClick={handleSaveEdit}
                          className="px-3 py-1 text-sm rounded bg-blue-500 text-white hover:bg-blue-600"
                        >
                          保存
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className="text-sm flex-1"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {annotation.content}
                        </p>
                        <div className="flex gap-1 flex-shrink-0">
                          <button
                            onClick={() => handleStartEdit(annotation)}
                            className="p-1 rounded opacity-50 hover:opacity-100 hover:bg-black/10 dark:hover:bg-white/10 transition-all"
                            title="编辑"
                          >
                            <Plus size={14} className="rotate-45" />
                          </button>
                          <button
                            onClick={() => onDeleteAnnotation(annotation.id)}
                            className="p-1 rounded opacity-50 hover:opacity-100 hover:bg-red-100 dark:hover:bg-red-900/30 text-red-500 transition-all"
                            title="删除"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                      <div
                        className="text-xs mt-1"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {formatDate(annotation.createdAt)}
                      </div>
                    </>
                  )}
                </div>
              ))}
              {diffAnnotations.length === 0 && (
                <div
                  className="text-sm py-4 text-center"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  暂无批注
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newAnnotation}
                onChange={(e) => setNewAnnotation(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleAddAnnotation();
                  }
                }}
                placeholder="添加批注..."
                className="flex-1 px-3 py-2 rounded border text-sm"
                style={{
                  backgroundColor: 'var(--bg-secondary)',
                  borderColor: 'var(--border-color)',
                  color: 'var(--text-primary)',
                }}
              />
              <button
                onClick={handleAddAnnotation}
                disabled={!newAnnotation.trim()}
                className="px-4 py-2 rounded bg-blue-500 text-white text-sm hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                添加
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
