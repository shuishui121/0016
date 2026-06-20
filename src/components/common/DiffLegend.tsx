import React from 'react';

export const DiffLegend: React.FC = () => {
  return (
    <div
      className="flex items-center gap-4 px-4 py-2 text-xs border-b"
      style={{
        backgroundColor: 'var(--bg-secondary)',
        borderColor: 'var(--border-color)',
        color: 'var(--text-secondary)',
      }}
    >
      <span className="font-medium">差异图例：</span>
      <div className="flex items-center gap-1.5">
        <span
          className="w-4 h-4 rounded"
          style={{ backgroundColor: 'var(--diff-unique)' }}
        />
        <span>独有文字</span>
      </div>
      <div className="flex items-center gap-1.5">
        <span
          className="w-4 h-4 rounded"
          style={{ backgroundColor: 'var(--diff-variation)' }}
        />
        <span>字句出入</span>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="w-4 h-4 rounded border-2 border-dashed border-gray-400 opacity-50" />
        <span>整段缺失</span>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="w-4 h-4 rounded bg-amber-50/50 border border-amber-200" />
        <span>有差异的行</span>
      </div>
    </div>
  );
};
