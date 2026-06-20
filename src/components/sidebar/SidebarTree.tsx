import React from 'react';
import type { TocNode as TocNodeType, ScriptVersion } from '@/types';
import { TocNodeItem } from './TocNode';
import { BookOpen, X, Plus } from 'lucide-react';

interface SidebarTreeProps {
  toc: TocNodeType[];
  versions: ScriptVersion[];
  selectedVersionIds: string[];
  expandedIds: Set<string>;
  currentLine: number;
  sidebarCollapsed: boolean;
  onToggleNode: (nodeId: string) => void;
  onNavigate: (lineNumber: number) => void;
  onToggleSidebar: () => void;
  onToggleVersion: (versionId: string) => void;
  onRemoveVersion: (versionId: string) => void;
  onOpenImport: () => void;
}

export const SidebarTree: React.FC<SidebarTreeProps> = ({
  toc,
  versions,
  selectedVersionIds,
  expandedIds,
  currentLine,
  sidebarCollapsed,
  onToggleNode,
  onNavigate,
  onToggleSidebar,
  onToggleVersion,
  onRemoveVersion,
  onOpenImport,
}) => {
  if (sidebarCollapsed) {
    return (
      <div
        className="h-full flex items-center justify-center border-r cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
        style={{
          width: '32px',
          backgroundColor: 'var(--sidebar-bg)',
          borderColor: 'var(--border-color)',
        }}
        onClick={onToggleSidebar}
      >
        <BookOpen size={18} className="opacity-60" />
      </div>
    );
  }

  return (
    <div
      className="h-full flex flex-col border-r overflow-hidden"
      style={{
        width: '280px',
        backgroundColor: 'var(--sidebar-bg)',
        borderColor: 'var(--border-color)',
      }}
    >
      <div
        className="flex items-center justify-between px-4 py-3 border-b"
        style={{ borderColor: 'var(--border-color)' }}
      >
        <h2
          className="font-semibold text-sm"
          style={{ color: 'var(--text-primary)' }}
        >
          版本与目录
        </h2>
        <button
          onClick={onToggleSidebar}
          className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
          style={{ color: 'var(--text-secondary)' }}
        >
          <X size={16} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div
          className="px-3 py-3 border-b"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <div
            className="text-xs font-medium mb-2"
            style={{ color: 'var(--text-secondary)' }}
          >
            已选版本 ({selectedVersionIds.length}/4)
          </div>
          <div className="space-y-1.5">
            {versions.map((version) => (
              <div
                key={version.id}
                className={`flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer transition-colors ${
                  selectedVersionIds.includes(version.id)
                    ? 'bg-blue-100 dark:bg-blue-900/30'
                    : 'hover:bg-black/5 dark:hover:bg-white/5'
                }`}
                onClick={() => onToggleVersion(version.id)}
              >
                <input
                  type="checkbox"
                  checked={selectedVersionIds.includes(version.id)}
                  onChange={() => {}}
                  className="w-4 h-4 rounded cursor-pointer"
                />
                <span
                  className="flex-1 text-sm truncate"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {version.name}
                </span>
                {versions.length > 2 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveVersion(version.id);
                    }}
                    className="p-0.5 rounded opacity-50 hover:opacity-100 hover:bg-black/10 dark:hover:bg-white/20 transition-all"
                    title="移除版本"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            ))}
            <button
              onClick={onOpenImport}
              className="w-full flex items-center justify-center gap-1.5 px-2 py-2 rounded border border-dashed hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
              style={{
                borderColor: 'var(--border-color)',
                color: 'var(--text-secondary)',
              }}
            >
              <Plus size={14} />
              <span className="text-xs">导入新剧本</span>
            </button>
          </div>
        </div>

        {toc.length > 0 && (
          <div className="px-2 py-3">
            <div
              className="text-xs font-medium mb-2 px-2"
              style={{ color: 'var(--text-secondary)' }}
            >
              目录导航
            </div>
            <div className="space-y-0.5">
              {toc.map((node) => (
                <TocNodeItem
                  key={node.id}
                  node={node}
                  level={0}
                  expandedIds={expandedIds}
                  currentLine={currentLine}
                  onToggle={onToggleNode}
                  onNavigate={onNavigate}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
