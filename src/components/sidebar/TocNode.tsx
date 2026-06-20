import React from 'react';
import type { TocNode } from '@/types';
import { ChevronRight, ChevronDown } from 'lucide-react';

interface TocNodeProps {
  node: TocNode;
  level: number;
  expandedIds: Set<string>;
  currentLine: number;
  onToggle: (nodeId: string) => void;
  onNavigate: (lineNumber: number) => void;
}

export const TocNodeItem: React.FC<TocNodeProps> = ({
  node,
  level,
  expandedIds,
  currentLine,
  onToggle,
  onNavigate,
}) => {
  const hasChildren = node.children && node.children.length > 0;
  const isExpanded = expandedIds.has(node.id);
  const isActive = currentLine >= node.startLine && currentLine <= node.endLine;

  const getNodeTypeIcon = () => {
    if (node.type === 'zhe') {
      return <span className="w-2 h-2 rounded-full bg-amber-500 flex-shrink-0" />;
    }
    return <span className="w-1.5 h-1.5 rounded-full bg-blue-400 flex-shrink-0" />;
  };

  return (
    <div>
      <div
        className={`flex items-center gap-1.5 py-1.5 px-2 cursor-pointer rounded transition-colors text-sm ${
          isActive
            ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 font-medium'
            : 'hover:bg-black/5 dark:hover:bg-white/10'
        }`}
        style={{ paddingLeft: `${level * 12 + 8}px` }}
        onClick={() => {
          if (hasChildren) {
            onToggle(node.id);
          }
          onNavigate(node.startLine);
        }}
      >
        {hasChildren ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggle(node.id);
            }}
            className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/20 transition-colors"
          >
            {isExpanded ? (
              <ChevronDown size={14} className="opacity-60" />
            ) : (
              <ChevronRight size={14} className="opacity-60" />
            )}
          </button>
        ) : (
          <span className="w-6" />
        )}
        {getNodeTypeIcon()}
        <span className="flex-1 truncate">{node.name}</span>
        {node.diffCount > 0 && (
          <span className="text-xs px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 flex-shrink-0">
            {node.diffCount}
          </span>
        )}
      </div>
      {hasChildren && isExpanded && (
        <div>
          {node.children!.map((child) => (
            <TocNodeItem
              key={child.id}
              node={child}
              level={level + 1}
              expandedIds={expandedIds}
              currentLine={currentLine}
              onToggle={onToggle}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      )}
    </div>
  );
};
