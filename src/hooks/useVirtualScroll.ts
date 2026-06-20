import { useState, useEffect, useRef, useCallback, useMemo } from 'react';

interface UseVirtualScrollOptions {
  rowHeight: number;
  overscan?: number;
  onScroll?: (scrollTop: number) => void;
  onFpsUpdate?: (fps: number) => void;
}

export function useVirtualScroll<T extends HTMLElement = HTMLDivElement>(
  options: UseVirtualScrollOptions
) {
  const { rowHeight, overscan = 10, onScroll, onFpsUpdate } = options;
  const containerRef = useRef<T>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(0);
  const [totalRows, setTotalRows] = useState(0);

  const lastFrameTime = useRef(performance.now());
  const frameCount = useRef(0);
  const fpsUpdateInterval = useRef<number | null>(null);

  const visibleStartIndex = useMemo(() => {
    return Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
  }, [scrollTop, rowHeight, overscan]);

  const visibleEndIndex = useMemo(() => {
    return Math.min(
      totalRows,
      Math.ceil((scrollTop + viewportHeight) / rowHeight) + overscan
    );
  }, [scrollTop, viewportHeight, rowHeight, overscan, totalRows]);

  const offsetY = useMemo(() => {
    return Math.max(0, visibleStartIndex * rowHeight);
  }, [visibleStartIndex, rowHeight]);

  const totalHeight = useMemo(() => {
    return totalRows * rowHeight;
  }, [totalRows, rowHeight]);

  const measureViewport = useCallback(() => {
    if (containerRef.current) {
      setViewportHeight(containerRef.current.clientHeight);
    }
  }, []);

  const handleScroll = useCallback(
    (e: React.UIEvent<T>) => {
      const target = e.currentTarget;
      const newScrollTop = target.scrollTop;
      setScrollTop(newScrollTop);

      frameCount.current++;
      const now = performance.now();
      const delta = now - lastFrameTime.current;
      if (delta >= 1000) {
        const fps = (frameCount.current * 1000) / delta;
        onFpsUpdate?.(fps);
        frameCount.current = 0;
        lastFrameTime.current = now;
      }

      onScroll?.(newScrollTop);
    },
    [onScroll, onFpsUpdate]
  );

  useEffect(() => {
    measureViewport();
    window.addEventListener('resize', measureViewport);
    return () => window.removeEventListener('resize', measureViewport);
  }, [measureViewport]);

  const setTotal = useCallback((count: number) => {
    setTotalRows(count);
    measureViewport();
  }, [measureViewport]);

  const scrollToIndex = useCallback(
    (index: number) => {
      if (containerRef.current) {
        containerRef.current.scrollTop = index * rowHeight;
      }
    },
    [rowHeight]
  );

  const scrollToLine = useCallback(
    (lineNumber: number, rows: Array<{ rowIndex: number; hasDiff: boolean }>) => {
      const targetRow = rows.find((row, idx) => {
        return idx === lineNumber;
      });
      if (targetRow && containerRef.current) {
        containerRef.current.scrollTop = targetRow.rowIndex * rowHeight;
      }
    },
    [rowHeight]
  );

  useEffect(() => {
    return () => {
      if (fpsUpdateInterval.current) {
        clearInterval(fpsUpdateInterval.current);
      }
    };
  }, []);

  return {
    containerRef,
    scrollTop,
    viewportHeight,
    rowHeight,
    totalRows,
    overscan,
    visibleStartIndex,
    visibleEndIndex,
    offsetY,
    totalHeight,
    handleScroll,
    setTotalRows: setTotal,
    scrollToIndex,
    scrollToLine,
    measureViewport,
  };
}
