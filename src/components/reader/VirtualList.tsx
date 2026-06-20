import React, { useEffect, useCallback } from 'react';
import { useVirtualScroll } from '@/hooks/useVirtualScroll';
import type { AlignedRow } from '@/types';

interface VirtualListProps {
  rows: AlignedRow[];
  rowHeight?: number;
  overscan?: number;
  children: (props: { row: AlignedRow; index: number }) => React.ReactNode;
  onScroll?: (scrollTop: number) => void;
  onFpsUpdate?: (fps: number) => void;
  scrollToIndex?: number;
}

export const VirtualList: React.FC<VirtualListProps> = ({
  rows,
  rowHeight = 32,
  overscan = 10,
  children,
  onScroll,
  onFpsUpdate,
  scrollToIndex,
}) => {
  const {
    containerRef,
    visibleStartIndex,
    visibleEndIndex,
    offsetY,
    totalHeight,
    handleScroll,
    setTotalRows,
    scrollToIndex: scrollTo,
    measureViewport,
  } = useVirtualScroll<HTMLDivElement>({
    rowHeight,
    overscan,
    onScroll,
    onFpsUpdate,
  });

  useEffect(() => {
    setTotalRows(rows.length);
    measureViewport();
  }, [rows.length, setTotalRows, measureViewport]);

  useEffect(() => {
    if (scrollToIndex !== undefined && scrollToIndex >= 0) {
      scrollTo(scrollToIndex);
    }
  }, [scrollToIndex, scrollTo]);

  const visibleRows = React.useMemo(() => {
    return rows.slice(visibleStartIndex, visibleEndIndex).map((row, idx) => ({
      row,
      index: visibleStartIndex + idx,
    }));
  }, [rows, visibleStartIndex, visibleEndIndex]);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.stopPropagation();
  }, []);

  return (
    <div
      ref={containerRef}
      className="virtual-scroll-container overflow-y-auto will-change-scroll"
      style={{
        height: '100%',
        width: '100%',
        scrollBehavior: 'auto',
      }}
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
          style={{
            transform: `translate3d(0, ${offsetY}px, 0)`,
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            willChange: 'transform',
          }}
        >
          {visibleRows.map(({ row, index }) => (
            <div
              key={row.id}
              style={{
                height: rowHeight,
                boxSizing: 'border-box',
                width: '100%',
              }}
              className="flex"
            >
              {children({ row, index })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
