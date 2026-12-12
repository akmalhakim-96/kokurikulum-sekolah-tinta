import { useState, useEffect } from 'react';

export interface ViewportState {
  width: number;
  isMobile: boolean;  // < 768px
  isTablet: boolean;  // 768px - 1023px
  isDesktop: boolean; // >= 1024px
}

export function useViewport(): ViewportState {
  const [width, setWidth] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth;
    }
    return 1200;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const handleResize = () => {
      // Debounce slightly for fluid 60fps responsiveness
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        setWidth(window.innerWidth);
      }, 50);
    };

    window.addEventListener('resize', handleResize, { passive: true });
    // Initial sync
    setWidth(window.innerWidth);

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const isMobile = width < 768;
  const isTablet = width >= 768 && width < 1024;
  const isDesktop = width >= 1024;

  return {
    width,
    isMobile,
    isTablet,
    isDesktop
  };
}
