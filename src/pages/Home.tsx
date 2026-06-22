import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useScriptStore } from '@/store/useScriptStore';
import { useTheme } from '@/hooks/useTheme';
import { SidebarTree } from '@/components/sidebar/SidebarTree';
import { Toolbar } from '@/components/toolbar/Toolbar';
import { DiffLegend } from '@/components/common/DiffLegend';
import { DiffModal } from '@/components/modals/DiffModal';
import { ImportModal } from '@/components/modals/ImportModal';
import { VersionColumn } from '@/components/reader/VersionColumn';
import { EditorPanel } from '@/components/editor/EditorPanel';
import type { Annotation, ScriptVersion, DiffSegment } from '@/types';
import { AlertCircle } from 'lucide-react';

const ROW_HEIGHT = 36;
const OVERSCAN = 15;

const Home: React.FC = () => {
  const {
    versions,
    selectedVersionIds,
    alignedRows,
    diffs,
    lineMarkers,
    toc,
    annotations,
    layout,
    theme,
    fontFamily,
    sidebarCollapsed,
    activeDiffId,
    showDiffModal,
    showImportModal,
    isComputing,
    performanceStats,
    expandedTocIds,
    currentLine,
    editSession,
    loadSampleVersions,
    addVersion,
    removeVersion,
    toggleVersionSelection,
    toggleSidebar,
    toggleTocNode,
    scrollToLine,
    setActiveDiff,
    setShowDiffModal,
    setShowImportModal,
    addAnnotation,
    updateAnnotation,
    deleteAnnotation,
    setTheme,
    setFontFamily,
    setLayout,
    loadFromLocalStorage,
    updateFps,
    setCurrentLine,
    startEdit,
    updateContent,
    saveAsNewVersion,
    acceptRevision,
    rejectRevision,
    acceptAllRevisions,
    rejectAllRevisions,
    toggleShowRevisions,
    cancelEdit,
  } = useScriptStore();

  useTheme(theme, fontFamily);

  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const lastFrameTime = useRef(performance.now());
  const frameCount = useRef(0);
  const fpsUpdateTimer = useRef<number | null>(null);

  const selectedVersions = useMemo(() => {
    return selectedVersionIds
      .map((id) => versions.find((v) => v.id === id))
      .filter((v): v is ScriptVersion => v !== undefined);
  }, [versions, selectedVersionIds]);

  const sourceVersion = useMemo(() => {
    if (!editSession) return null;
    return versions.find((v) => v.id === editSession.versionId) || null;
  }, [editSession, versions]);

  const singleVersionHeight = useMemo(() => {
    return alignedRows.length * ROW_HEIGHT;
  }, [alignedRows.length]);

  const totalHeight = useMemo(() => {
    return layout === 'horizontal'
      ? singleVersionHeight
      : singleVersionHeight * selectedVersions.length;
  }, [layout, singleVersionHeight, selectedVersions.length]);

  useEffect(() => {
    loadFromLocalStorage();
  }, [loadFromLocalStorage]);

  useEffect(() => {
    if (versions.length === 0) {
      loadSampleVersions();
    }
  }, [versions.length, loadSampleVersions]);

  useEffect(() => {
    const measureViewport = () => {
      if (containerRef.current) {
        setViewportHeight(containerRef.current.clientHeight);
      }
    };

    measureViewport();
    window.addEventListener('resize', measureViewport);
    return () => window.removeEventListener('resize', measureViewport);
  }, []);

  useEffect(() => {
    fpsUpdateTimer.current = window.setInterval(() => {
      const now = performance.now();
      const delta = now - lastFrameTime.current;
      if (delta > 0) {
        const fps = (frameCount.current * 1000) / delta;
        updateFps(fps);
      }
      frameCount.current = 0;
      lastFrameTime.current = performance.now();
    }, 1000);

    return () => {
      if (fpsUpdateTimer.current) {
        clearInterval(fpsUpdateTimer.current);
      }
    };
  }, [updateFps]);

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    const newScrollTop = target.scrollTop;
    setScrollTop(newScrollTop);

    frameCount.current++;

    const currentRowIndex = Math.floor(newScrollTop / ROW_HEIGHT);
    if (currentRowIndex >= 0 && currentRowIndex < alignedRows.length) {
      const row = alignedRows[currentRowIndex];
      const firstLine = Object.values(row.versionLines).find((l) => l !== null);
      if (firstLine) {
        setCurrentLine(firstLine.lineNumber);
      }
    }
  }, [alignedRows, setCurrentLine]);

  const handleDiffClick = useCallback((diffId: string, lineNumber: number) => {
    setActiveDiff(diffId);
    setShowDiffModal(true);
  }, [setActiveDiff, setShowDiffModal]);

  const handleAnnotationClick = useCallback((annotation: Annotation) => {
    const diff = diffs.find((d) => d.id === annotation.diffId);
    if (diff) {
      setActiveDiff(diff.id);
      setShowDiffModal(true);
    }
  }, [diffs, setActiveDiff, setShowDiffModal]);

  const handleNavigate = useCallback((lineNumber: number) => {
    scrollToLine(lineNumber);
  }, [scrollToLine]);

  const handleStartEdit = useCallback((versionId: string) => {
    startEdit(versionId);
  }, [startEdit]);

  const activeDiff = useMemo((): DiffSegment | null => {
    if (!activeDiffId) return null;
    return diffs.find((d) => d.id === activeDiffId) || null;
  }, [activeDiffId, diffs]);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.stopPropagation();
  }, []);

  const columnsContainerClass = layout === 'horizontal'
    ? 'flex flex-row'
    : 'flex flex-col';

  const getColumnWrapperStyle = (versionIndex: number): React.CSSProperties => {
    if (layout === 'horizontal') {
      return { height: '100%', flex: 1, minWidth: 0 };
    }
    return {
      width: '100%',
      height: `${singleVersionHeight}px`,
      position: 'absolute',
      top: `${versionIndex * singleVersionHeight}px`,
      left: 0,
      right: 0,
    };
  };

  const getVersionOffsetY = (versionIndex: number): number => {
    return layout === 'horizontal' ? 0 : versionIndex * singleVersionHeight;
  };

  if (editSession && sourceVersion) {
    return (
      <div
        className="h-screen flex flex-col overflow-hidden"
        style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
      >
        <Toolbar
          theme={theme}
          fontFamily={fontFamily}
          layout={layout}
          performanceStats={performanceStats}
          isComputing={isComputing}
          onThemeChange={setTheme}
          onFontChange={setFontFamily}
          onLayoutChange={setLayout}
          onImport={() => setShowImportModal(true)}
          onLoadSample={loadSampleVersions}
        />

        <div className="flex-1 flex overflow-hidden">
          <SidebarTree
            toc={toc}
            versions={versions}
            selectedVersionIds={selectedVersionIds}
            expandedIds={expandedTocIds}
            currentLine={currentLine}
            sidebarCollapsed={sidebarCollapsed}
            onToggleNode={toggleTocNode}
            onNavigate={handleNavigate}
            onToggleSidebar={toggleSidebar}
            onToggleVersion={toggleVersionSelection}
            onRemoveVersion={removeVersion}
            onOpenImport={() => setShowImportModal(true)}
          />

          <div className="flex-1 flex flex-col overflow-hidden">
            <EditorPanel
              editSession={editSession}
              sourceVersion={sourceVersion}
              onContentChange={updateContent}
              onAcceptRevision={acceptRevision}
              onRejectRevision={rejectRevision}
              onAcceptAll={acceptAllRevisions}
              onRejectAll={rejectAllRevisions}
              onToggleShowRevisions={toggleShowRevisions}
              onSaveAsNewVersion={saveAsNewVersion}
              onCancel={cancelEdit}
            />
          </div>
        </div>

        {showImportModal && (
          <ImportModal
            onClose={() => setShowImportModal(false)}
            onImport={addVersion}
          />
        )}
      </div>
    );
  }

  if (selectedVersions.length < 2) {
    return (
      <div className="h-screen flex flex-col" style={{ backgroundColor: 'var(--bg-primary)' }}>
        <Toolbar
          theme={theme}
          fontFamily={fontFamily}
          layout={layout}
          performanceStats={performanceStats}
          isComputing={isComputing}
          onThemeChange={setTheme}
          onFontChange={setFontFamily}
          onLayoutChange={setLayout}
          onImport={() => setShowImportModal(true)}
          onLoadSample={loadSampleVersions}
        />
        <div className="flex-1 flex items-center justify-center">
          <div
            className="text-center p-8 rounded-lg max-w-md"
            style={{ backgroundColor: 'var(--bg-secondary)' }}
          >
            <AlertCircle size={48} className="mx-auto mb-4 opacity-50" style={{ color: 'var(--text-secondary)' }} />
            <h3
              className="text-lg font-medium mb-2"
              style={{ color: 'var(--text-primary)' }}
            >
              请选择至少两个版本进行对比
            </h3>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              在左侧面板中勾选至少两个剧本版本，或点击"加载示例"按钮查看演示数据
            </p>
            <button
              onClick={loadSampleVersions}
              className="mt-4 px-4 py-2 rounded bg-blue-500 text-white text-sm hover:bg-blue-600 transition-colors"
            >
              加载示例数据
            </button>
          </div>
        </div>
        {showImportModal && (
          <ImportModal
            onClose={() => setShowImportModal(false)}
            onImport={addVersion}
          />
        )}
      </div>
    );
  }

  return (
    <div
      className="h-screen flex flex-col overflow-hidden"
      style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
    >
      <Toolbar
        theme={theme}
        fontFamily={fontFamily}
        layout={layout}
        performanceStats={performanceStats}
        isComputing={isComputing}
        onThemeChange={setTheme}
        onFontChange={setFontFamily}
        onLayoutChange={setLayout}
        onImport={() => setShowImportModal(true)}
        onLoadSample={loadSampleVersions}
      />

      <div className="flex-1 flex overflow-hidden">
        <SidebarTree
          toc={toc}
          versions={versions}
          selectedVersionIds={selectedVersionIds}
          expandedIds={expandedTocIds}
          currentLine={currentLine}
          sidebarCollapsed={sidebarCollapsed}
          onToggleNode={toggleTocNode}
          onNavigate={handleNavigate}
          onToggleSidebar={toggleSidebar}
          onToggleVersion={toggleVersionSelection}
          onRemoveVersion={removeVersion}
          onOpenImport={() => setShowImportModal(true)}
        />

        <div className="flex-1 flex flex-col overflow-hidden">
          <DiffLegend />

          {isComputing && (
            <div
              className="flex items-center justify-center py-8"
              style={{ backgroundColor: 'var(--bg-secondary)' }}
            >
              <div className="animate-pulse text-sm" style={{ color: 'var(--text-secondary)' }}>
                正在比对版本差异...
              </div>
            </div>
          )}

          {!isComputing && alignedRows.length === 0 && (
            <div
              className="flex items-center justify-center flex-1"
              style={{ backgroundColor: 'var(--bg-primary)' }}
            >
              <div
                className="text-center p-8 rounded-lg"
                style={{ backgroundColor: 'var(--bg-secondary)' }}
              >
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  请选择至少两个版本进行对比
                </p>
              </div>
            </div>
          )}

          {!isComputing && alignedRows.length > 0 && (
            <div
              ref={containerRef}
              className="virtual-scroll-container overflow-y-auto will-change-scroll flex-1"
              style={{ scrollBehavior: 'auto' }}
              onScroll={handleScroll}
              onWheel={handleWheel}
            >
              <div
                style={{
                  height: totalHeight,
                  position: 'relative',
                  width: '100%',
                }}
              >
                <div
                  className={columnsContainerClass}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    height: layout === 'horizontal' ? '100%' : `${totalHeight}px`,
                  }}
                >
                  {selectedVersions.map((version, idx) => (
                    <div key={version.id} style={getColumnWrapperStyle(idx)}>
                      <VersionColumn
                        version={version}
                        rows={alignedRows}
                        rowHeight={ROW_HEIGHT}
                        markers={lineMarkers[version.id]}
                        annotations={annotations}
                        showLineNumbers={idx === 0 || layout === 'vertical'}
                        activeDiffId={activeDiffId}
                        onDiffClick={handleDiffClick}
                        onAnnotationClick={handleAnnotationClick}
                        onRemove={() => removeVersion(version.id)}
                        canRemove={selectedVersions.length > 2}
                        onStartEdit={handleStartEdit}
                        canEdit={version.source !== 'editing'}
                        globalScrollTop={scrollTop}
                        viewportHeight={viewportHeight}
                        versionOffsetY={getVersionOffsetY(idx)}
                        overscan={OVERSCAN}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {showDiffModal && (
        <DiffModal
          diff={activeDiff}
          versions={selectedVersions}
          annotations={annotations}
          onClose={() => {
            setShowDiffModal(false);
            setActiveDiff(null);
          }}
          onAddAnnotation={addAnnotation}
          onUpdateAnnotation={updateAnnotation}
          onDeleteAnnotation={deleteAnnotation}
        />
      )}

      {showImportModal && (
        <ImportModal
          onClose={() => setShowImportModal(false)}
          onImport={addVersion}
        />
      )}
    </div>
  );
};

export default Home;
