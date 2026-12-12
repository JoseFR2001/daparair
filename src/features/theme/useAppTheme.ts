'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export const APP_THEME_STORAGE_KEY = 'daparair-theme';
const DARK_BODY_BG = '#090E1A';
const LIGHT_BODY_BG = '#F7F8FA';

function readStoredThemeIsDark(): boolean {
  try {
    return window.localStorage.getItem(APP_THEME_STORAGE_KEY) === 'dark';
  } catch {
    return false;
  }
}

function writeStoredTheme(isDark: boolean): void {
  try {
    window.localStorage.setItem(
      APP_THEME_STORAGE_KEY,
      isDark ? 'dark' : 'light',
    );
  } catch {
    return;
  }
}

export interface UseAppThemeResult {
  isDark: boolean;
  toggleTheme: () => void;
}

export function useAppTheme(): UseAppThemeResult {
  const [isDark, setIsDark] = useState(false);
  const hasToggledRef = useRef(false);

  useEffect(() => {
    if (!readStoredThemeIsDark()) {
      return;
    }

    const timerId = window.setTimeout(() => {
      if (!hasToggledRef.current) {
        setIsDark(true);
      }
    }, 0);

    return () => {
      window.clearTimeout(timerId);
    };
  }, []);

  useEffect(() => {
    const bg = isDark ? DARK_BODY_BG : LIGHT_BODY_BG;
    document.documentElement.style.backgroundColor = bg;
    document.body.style.backgroundColor = bg;
  }, [isDark]);

  const toggleTheme = useCallback(() => {
    hasToggledRef.current = true;
    setIsDark((prev) => {
      const next = !prev;
      writeStoredTheme(next);
      return next;
    });
  }, []);

  return { isDark, toggleTheme };
}
