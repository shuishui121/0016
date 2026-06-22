import React, { useState } from 'react';
import type { EditSession, ScriptVersion, ExportFormat } from '@/types';
import { ScriptEditor } from './ScriptEditor';
import { exportScript } from '@/lib/exportUtils';
import {
  Save,
  X,
  Eye,
  EyeOff,
  CheckCircle,
  XCircle,
  Download,
  FileText,
  Code,
  Edit3,
} from 'lucide-react';

interface EditorPanelProps {
  editSession: EditSession;
  sourceVersion: ScriptVersion;
  onContentChange: (content: string, cursorOffset: number) => void;
  onAcceptRevision: (revisionId: string) => void;
  onRejectRevision: (revisionId: string) => void;
  onAcceptAll: () => void;
  onRejectAll: () => void;
  onToggleShowRevisions: () => void;
  onSaveAsNewVersion: (newName: string) => void;
  onCancel: () => void;
}

export const EditorPanel: React.FC<EditorPanelProps> = ({
  editSession,
  sourceVersion,
  onContentChange,
  onAcceptRevision,
  onRejectRevision,
  onAcceptAll,
  onRejectAll,
  onToggleShowRevisions,
  onSaveAsNewVersion,
  onCancel,
}) => {
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [newVersionName, setNewVersionName] = useState(`${sourceVersion.name}（修订版）`);
  const [showExportMenu, setShowExportMenu] = useState(false);

  const handleSave = () => {
    setShowSaveDialog(true);
  };

  const handleConfirmSave = () => {
    if (newVersionName.trim()) {
      onSaveAsNewVersion(newVersionName.trim());
      setShowSaveDialog(false);
    }
  };

  const handleExport = (format: ExportFormat) => {
    exportScript(editSession, sourceVersion.name, format);
    setShowExportMenu(false);
  };

  const pendingRevisions = editSession.revisions.filter((r) => r.accepted === null);

  return (
    <div className="h-full flex flex-col" style={{ backgroundColor: 'var(--bg-primary)' }}>
      <div
        className="flex items-center justify-between px-4 py-2 border-b"
        style={{
          backgroundColor: 'var(--toolbar-bg)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div className="flex items-center gap-3">
          <Edit3 size={18} style={{ color: '#3b82f6' }} />
          <div>
            <div className="font-medium text-sm" style={{ color: 'var(--text-primary)' }}>
              编辑模式 - {sourceVersion.name}
            </div>
            <div className="text-xs opacity-60" style={{ color: 'var(--text-secondary)' }}>
              {pendingRevisions.length} 处待确认修订
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onToggleShowRevisions}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded text-sm transition-colors"
            style={{
              backgroundColor: editSession.showRevisions ? '#dbeafe' : 'var(--bg-secondary)',
              color: editSession.showRevisions ? '#1d4ed8' : 'var(--text-primary)',
            }}
            title={editSession.showRevisions ? '隐藏修订标记' : '显示修订标记'}
          >
            {editSession.showRevisions ? <Eye size={14} /> : <EyeOff size={14} />}
            <span>{editSession.showRevisions ? '显示修订' : '隐藏修订'}</span>
          </button>

          <button
            onClick={onAcceptAll}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded text-sm bg-green-500 text-white hover:bg-green-600 transition-colors"
            title="接受所有修订"
          >
            <CheckCircle size={14} />
            <span>全部接受</span>
          </button>

          <button
            onClick={onRejectAll}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded text-sm bg-red-500 text-white hover:bg-red-600 transition-colors"
            title="拒绝所有修订"
          >
            <XCircle size={14} />
            <span>全部拒绝</span>
          </button>

          <div className="relative">
            <button
              onClick={() => setShowExportMenu(!showExportMenu)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded text-sm transition-colors"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                color: 'var(--text-primary)',
              }}
              title="导出"
            >
              <Download size={14} />
              <span>导出</span>
            </button>

            {showExportMenu && (
              <div
                className="absolute right-0 top-full mt-1 rounded-lg shadow-lg border py-1 z-50 min-w-[140px]"
                style={{
                  backgroundColor: 'var(--bg-primary)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <button
                  onClick={() => handleExport('html')}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-black/5 dark:hover:bg-white/5 transition-colors text-left"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <FileText size={14} />
                  <span>导出为 HTML</span>
                </button>
                <button
                  onClick={() => handleExport('markdown')}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-black/5 dark:hover:bg-white/5 transition-colors text-left"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <Code size={14} />
                  <span>导出为 Markdown</span>
                </button>
              </div>
            )}
          </div>

          <button
            onClick={handleSave}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded text-sm bg-blue-500 text-white hover:bg-blue-600 transition-colors"
            title="保存为新版本"
          >
            <Save size={14} />
            <span>保存新版本</span>
          </button>

          <button
            onClick={onCancel}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded text-sm transition-colors"
            style={{
              backgroundColor: 'var(--bg-secondary)',
              color: 'var(--text-primary)',
            }}
            title="取消编辑"
          >
            <X size={14} />
            <span>取消</span>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        <ScriptEditor
          editSession={editSession}
          onContentChange={onContentChange}
          onAcceptRevision={onAcceptRevision}
          onRejectRevision={onRejectRevision}
        />
      </div>

      {showSaveDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div
            className="rounded-lg shadow-xl p-6 w-96"
            style={{
              backgroundColor: 'var(--bg-primary)',
              border: '1px solid var(--border-color)',
            }}
          >
            <h3 className="text-lg font-medium mb-4" style={{ color: 'var(--text-primary)' }}>
              保存为新版本
            </h3>
            <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
              输入新版本的名称，将基于当前编辑内容创建一个新的剧本版本。
            </p>
            <input
              type="text"
              value={newVersionName}
              onChange={(e) => setNewVersionName(e.target.value)}
              className="w-full px-3 py-2 rounded border text-sm mb-4"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-primary)',
              }}
              placeholder="请输入版本名称"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleConfirmSave();
                }
              }}
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowSaveDialog(false)}
                className="px-4 py-2 rounded text-sm transition-colors"
                style={{
                  backgroundColor: 'var(--bg-secondary)',
                  color: 'var(--text-primary)',
                }}
              >
                取消
              </button>
              <button
                onClick={handleConfirmSave}
                className="px-4 py-2 rounded text-sm bg-blue-500 text-white hover:bg-blue-600 transition-colors"
                disabled={!newVersionName.trim()}
              >
                确认保存
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
