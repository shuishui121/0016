import React from 'react';
import type { ThemeType, FontFamilyType, LayoutType, PerformanceStats } from '@/types';
import { Sun, Moon, Eye, AlignLeft, AlignJustify, Upload, BookOpen } from 'lucide-react';

interface ToolbarProps {
  theme: ThemeType;
  fontFamily: FontFamilyType;
  layout: LayoutType;
  performanceStats: PerformanceStats;
  isComputing: boolean;
  onThemeChange: (theme: ThemeType) => void;
  onFontChange: (font: FontFamilyType) => void;
  onLayoutChange: (layout: LayoutType) => void;
  onImport: () => void;
  onLoadSample: () => void;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  theme,
  fontFamily,
  layout,
  performanceStats,
  isComputing,
  onThemeChange,
  onFontChange,
  onLayoutChange,
  onImport,
  onLoadSample,
}) => {
  return (
    <div
      className="h-12 flex items-center justify-between px-4 border-b"
      style={{
        backgroundColor: 'var(--toolbar-bg)',
        borderColor: 'var(--border-color)',
      }}
    >
      <div className="flex items-center gap-4">
        <h1
          className="font-bold text-lg flex items-center gap-2"
          style={{ color: 'var(--text-primary)' }}
        >
          <BookOpen size={20} />
          <span>戏曲剧本多版本对比阅读器</span>
        </h1>
      </div>

      <div className="flex items-center gap-6">
        {performanceStats.totalChars > 0 && (
          <div
            className="flex items-center gap-4 text-xs"
            style={{ color: 'var(--text-secondary)' }}
          >
            <span>
              总字数: <strong style={{ color: 'var(--text-primary)' }}>{performanceStats.totalChars.toLocaleString()}</strong>
            </span>
            <span>
              差异数: <strong style={{ color: '#f59e0b' }}>{performanceStats.totalDiffs}</strong>
            </span>
            <span>
              比对耗时: <strong style={{ color: 'var(--text-primary)' }}>{performanceStats.diffTimeMs.toFixed(0)}ms</strong>
            </span>
            <span>
              帧率: <strong style={{ color: performanceStats.fps >= 50 ? '#10b981' : '#ef4444' }}>{performanceStats.fps} FPS</strong>
            </span>
          </div>
        )}

        {isComputing && (
          <span
            className="text-xs animate-pulse"
            style={{ color: '#f59e0b' }}
          >
            正在比对...
          </span>
        )}

        <div
          className="flex items-center gap-1 p-1 rounded"
          style={{ backgroundColor: 'var(--bg-secondary)' }}
        >
          <button
            onClick={() => onThemeChange('light')}
            className={`p-1.5 rounded transition-colors ${
              theme === 'light' ? 'bg-blue-500 text-white' : 'opacity-60 hover:opacity-100'
            }`}
            title="日间模式"
          >
            <Sun size={16} />
          </button>
          <button
            onClick={() => onThemeChange('eye-care')}
            className={`p-1.5 rounded transition-colors ${
              theme === 'eye-care' ? 'bg-blue-500 text-white' : 'opacity-60 hover:opacity-100'
            }`}
            title="护眼模式"
          >
            <Eye size={16} />
          </button>
          <button
            onClick={() => onThemeChange('dark')}
            className={`p-1.5 rounded transition-colors ${
              theme === 'dark' ? 'bg-blue-500 text-white' : 'opacity-60 hover:opacity-100'
            }`}
            title="夜间模式"
          >
            <Moon size={16} />
          </button>
        </div>

        <div
          className="flex items-center gap-1 p-1 rounded text-xs"
          style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
        >
          <button
            onClick={() => onFontChange('song')}
            className={`px-2 py-1 rounded transition-colors ${
              fontFamily === 'song' ? 'bg-blue-500 text-white' : 'hover:bg-black/10 dark:hover:bg-white/10'
            }`}
          >
            宋体
          </button>
          <button
            onClick={() => onFontChange('fangsong')}
            className={`px-2 py-1 rounded transition-colors ${
              fontFamily === 'fangsong' ? 'bg-blue-500 text-white' : 'hover:bg-black/10 dark:hover:bg-white/10'
            }`}
          >
            仿宋
          </button>
        </div>

        <div
          className="flex items-center gap-1 p-1 rounded"
          style={{ backgroundColor: 'var(--bg-secondary)' }}
        >
          <button
            onClick={() => onLayoutChange('horizontal')}
            className={`p-1.5 rounded transition-colors ${
              layout === 'horizontal' ? 'bg-blue-500 text-white' : 'opacity-60 hover:opacity-100'
            }`}
            title="左右分栏"
          >
            <AlignJustify size={16} />
          </button>
          <button
            onClick={() => onLayoutChange('vertical')}
            className={`p-1.5 rounded transition-colors ${
              layout === 'vertical' ? 'bg-blue-500 text-white' : 'opacity-60 hover:opacity-100'
            }`}
            title="上下分栏"
          >
            <AlignLeft size={16} />
          </button>
        </div>

        <button
          onClick={onImport}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-blue-500 hover:bg-blue-600 text-white text-sm transition-colors"
        >
          <Upload size={14} />
          导入剧本
        </button>

        <button
          onClick={onLoadSample}
          className="px-3 py-1.5 rounded text-sm transition-colors"
          style={{
            backgroundColor: 'var(--bg-secondary)',
            color: 'var(--text-primary)',
          }}
        >
          加载示例
        </button>
      </div>
    </div>
  );
};
