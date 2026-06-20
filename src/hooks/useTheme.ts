import { useEffect } from 'react';
import type { ThemeType, FontFamilyType } from '@/types';

const FONT_SONG = '"SimSun", "STSong", "宋体", serif';
const FONT_FANGSONG = '"FangSong", "STFangsong", "仿宋", serif';

export function useTheme(theme: ThemeType, fontFamily: FontFamilyType) {
  useEffect(() => {
    const root = document.documentElement;

    switch (theme) {
      case 'light':
        root.style.setProperty('--bg-primary', '#F5F0E1');
        root.style.setProperty('--bg-secondary', '#E8E0CC');
        root.style.setProperty('--text-primary', '#2C2C2C');
        root.style.setProperty('--text-secondary', '#5C5C5C');
        root.style.setProperty('--border-color', '#D4C8B0');
        root.style.setProperty('--sidebar-bg', '#EDE7D4');
        root.style.setProperty('--toolbar-bg', '#EDE7D4');
        break;
      case 'dark':
        root.style.setProperty('--bg-primary', '#1A1A2E');
        root.style.setProperty('--bg-secondary', '#16213E');
        root.style.setProperty('--text-primary', '#E0E0E0');
        root.style.setProperty('--text-secondary', '#A0A0A0');
        root.style.setProperty('--border-color', '#2D3A5A');
        root.style.setProperty('--sidebar-bg', '#16213E');
        root.style.setProperty('--toolbar-bg', '#16213E');
        break;
      case 'eye-care':
      default:
        root.style.setProperty('--bg-primary', '#FAF6E8');
        root.style.setProperty('--bg-secondary', '#F2EDD8');
        root.style.setProperty('--text-primary', '#3D3D3D');
        root.style.setProperty('--text-secondary', '#6B6B6B');
        root.style.setProperty('--border-color', '#E0D8C0');
        root.style.setProperty('--sidebar-bg', '#F5F0DC');
        root.style.setProperty('--toolbar-bg', '#F5F0DC');
        break;
    }

    root.style.setProperty(
      '--diff-unique',
      'rgba(147, 197, 253, 0.4)'
    );
    root.style.setProperty(
      '--diff-variation',
      'rgba(251, 191, 36, 0.5)'
    );
    root.style.setProperty(
      '--diff-missing',
      'rgba(156, 163, 175, 0.3)'
    );

    root.style.setProperty(
      '--font-family-content',
      fontFamily === 'song' ? FONT_SONG : FONT_FANGSONG
    );

    root.classList.toggle('dark', theme === 'dark');
  }, [theme, fontFamily]);

  const getThemeClass = (): string => {
    return `theme-${theme}`;
  };

  const getFontClass = (): string => {
    return `font-${fontFamily}`;
  };

  return {
    getThemeClass,
    getFontClass,
    theme,
    fontFamily,
  };
}
