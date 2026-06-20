import { useRef, useCallback, useEffect } from 'react';

export function useSyncScroll(containerCount: number) {
  const containerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const isScrolling = useRef<boolean>(false);
  const activeContainer = useRef<number>(-1);
  const scrollTimeout = useRef<number | null>(null);

  const registerContainer = useCallback((index: number, element: HTMLDivElement | null) => {
    containerRefs.current[index] = element;
  }, []);

  const syncScrollTo = useCallback((sourceIndex: number, scrollTop: number) => {
    if (isScrolling.current && activeContainer.current !== sourceIndex) return;

    isScrolling.current = true;
    activeContainer.current = sourceIndex;

    for (let i = 0; i < containerCount; i++) {
      if (i !== sourceIndex && containerRefs.current[i]) {
        containerRefs.current[i]!.scrollTop = scrollTop;
      }
    }

    if (scrollTimeout.current) {
      clearTimeout(scrollTimeout.current);
    }

    scrollTimeout.current = window.setTimeout(() => {
      isScrolling.current = false;
      activeContainer.current = -1;
    }, 100);
  }, [containerCount]);

  const createScrollHandler = useCallback(
    (index: number) => {
      return (e: React.UIEvent<HTMLDivElement>) => {
        const scrollTop = e.currentTarget.scrollTop;
        syncScrollTo(index, scrollTop);
      };
    },
    [syncScrollTo]
  );

  const scrollAllTo = useCallback((scrollTop: number) => {
    for (let i = 0; i < containerCount; i++) {
      if (containerRefs.current[i]) {
        containerRefs.current[i]!.scrollTop = scrollTop;
      }
    }
  }, [containerCount]);

  useEffect(() => {
    return () => {
      if (scrollTimeout.current) {
        clearTimeout(scrollTimeout.current);
      }
    };
  }, []);

  return {
    registerContainer,
    createScrollHandler,
    scrollAllTo,
    containerRefs,
  };
}
