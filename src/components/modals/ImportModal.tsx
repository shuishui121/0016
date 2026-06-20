import React, { useState, useRef } from 'react';
import { X, Upload, FileText } from 'lucide-react';
import { parseScript } from '@/lib/scriptParser';
import type { ScriptVersion } from '@/types';

interface ImportModalProps {
  onClose: () => void;
  onImport: (version: ScriptVersion) => void;
}

export const ImportModal: React.FC<ImportModalProps> = ({ onClose, onImport }) => {
  const [step, setStep] = useState<'upload' | 'preview' | 'metadata'>('upload');
  const [fileName, setFileName] = useState('');
  const [content, setContent] = useState('');
  const [versionName, setVersionName] = useState('');
  const [dynasty, setDynasty] = useState('');
  const [publisher, setPublisher] = useState('');
  const [year, setYear] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setContent(text);
      setVersionName(file.name.replace(/\.[^/.]+$/, ''));
      setStep('preview');
    };
    reader.readAsText(file, 'UTF-8');
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const text = e.clipboardData.getData('text');
    if (text) {
      setContent(text);
      setFileName('粘贴文本');
      setVersionName('新剧本版本');
      setStep('preview');
    }
  };

  const handleImport = () => {
    const version = parseScript(content, versionName, 'imported', {
      dynasty: dynasty || undefined,
      publisher: publisher || undefined,
      year: year || undefined,
    });
    onImport(version);
    onClose();
  };

  const lineCount = content.split('\n').length;
  const charCount = content.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div
        className="relative w-full max-w-2xl rounded-lg shadow-2xl overflow-hidden flex flex-col"
        style={{
          backgroundColor: 'var(--bg-primary)',
          color: 'var(--text-primary)',
        }}
      >
        <div
          className="flex items-center justify-between px-6 py-4 border-b"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <h3 className="font-semibold text-lg">导入剧本</h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {step === 'upload' && (
            <div className="space-y-6">
              <div
                className="border-2 border-dashed rounded-lg p-12 text-center cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                style={{ borderColor: 'var(--border-color)' }}
                onClick={() => fileInputRef.current?.click()}
                onPaste={handlePaste}
                tabIndex={0}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".txt"
                  className="hidden"
                  onChange={handleFileSelect}
                />
                <Upload
                  size={48}
                  className="mx-auto mb-4 opacity-40"
                  style={{ color: 'var(--text-secondary)' }}
                />
                <p className="text-lg mb-2">点击选择或拖拽纯文本文件</p>
                <p
                  className="text-sm"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  支持 .txt 格式，或直接粘贴文本内容
                </p>
              </div>

              <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                <p className="font-medium mb-2">剧本格式说明：</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>第X折 / 第X出 → 自动识别为折数标题</li>
                  <li>【曲牌名】 → 自动识别为曲牌</li>
                  <li>（内容）/〔内容〕 → 自动识别为舞台提示</li>
                  <li>角色名： → 自动识别为念白</li>
                </ul>
              </div>
            </div>
          )}

          {step === 'preview' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm">
                <FileText size={16} style={{ color: 'var(--text-secondary)' }} />
                <span>{fileName}</span>
                <span style={{ color: 'var(--text-secondary)' }}>
                  · {lineCount} 行 · {charCount.toLocaleString()} 字
                </span>
              </div>

              <div
                className="border rounded-lg overflow-hidden"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <div
                  className="px-4 py-2 text-xs font-medium border-b"
                  style={{
                    backgroundColor: 'var(--bg-secondary)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  内容预览
                </div>
                <div
                  className="p-4 h-64 overflow-y-auto text-sm whitespace-pre-wrap"
                  style={{ fontFamily: 'var(--font-family-content)' }}
                >
                  {content.slice(0, 2000)}
                  {content.length > 2000 && (
                    <span style={{ color: 'var(--text-secondary)' }}>
                      ...（共 {charCount.toLocaleString()} 字）
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label
                    className="block text-sm font-medium mb-1"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    版本名称 *
                  </label>
                  <input
                    type="text"
                    value={versionName}
                    onChange={(e) => setVersionName(e.target.value)}
                    className="w-full px-3 py-2 rounded border text-sm"
                    style={{
                      backgroundColor: 'var(--bg-secondary)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                    placeholder="如：明万历刻本"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label
                      className="block text-sm font-medium mb-1"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      朝代
                    </label>
                    <input
                      type="text"
                      value={dynasty}
                      onChange={(e) => setDynasty(e.target.value)}
                      className="w-full px-3 py-2 rounded border text-sm"
                      style={{
                        backgroundColor: 'var(--bg-secondary)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-primary)',
                      }}
                      placeholder="明/清"
                    />
                  </div>
                  <div>
                    <label
                      className="block text-sm font-medium mb-1"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      刊刻者
                    </label>
                    <input
                      type="text"
                      value={publisher}
                      onChange={(e) => setPublisher(e.target.value)}
                      className="w-full px-3 py-2 rounded border text-sm"
                      style={{
                        backgroundColor: 'var(--bg-secondary)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-primary)',
                      }}
                      placeholder="汲古阁"
                    />
                  </div>
                  <div>
                    <label
                      className="block text-sm font-medium mb-1"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      年代
                    </label>
                    <input
                      type="text"
                      value={year}
                      onChange={(e) => setYear(e.target.value)}
                      className="w-full px-3 py-2 rounded border text-sm"
                      style={{
                        backgroundColor: 'var(--bg-secondary)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-primary)',
                      }}
                      placeholder="万历年间"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div
          className="flex items-center justify-between px-6 py-4 border-t"
          style={{ borderColor: 'var(--border-color)' }}
        >
          {step === 'preview' ? (
            <button
              onClick={() => setStep('upload')}
              className="px-4 py-2 text-sm rounded hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
            >
              返回
            </button>
          ) : (
            <div />
          )}
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm rounded hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
            >
              取消
            </button>
            {step === 'preview' && (
              <button
                onClick={handleImport}
                disabled={!versionName.trim()}
                className="px-6 py-2 text-sm rounded bg-blue-500 text-white hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                导入
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
