'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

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

export interface ThemeContextValue {
  isDark: boolean;
  toggleTheme: () => void;
  setIsDark: (dark: boolean) => void;
}

export type UseAppThemeResult = ThemeContextValue;

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useThemeController(enabled: boolean): ThemeContextValue {
  const [isDark, setIsDarkState] = useState(false);
  const hasMutatedRef = useRef(false);

  useEffect(() => {
    if (!enabled || !readStoredThemeIsDark()) {
      return;
    }

    const timerId = window.setTimeout(() => {
      if (!hasMutatedRef.current) {
        setIsDarkState(true);
      }
    }, 0);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const bg = isDark ? DARK_BODY_BG : LIGHT_BODY_BG;
    document.documentElement.style.backgroundColor = bg;
    document.body.style.backgroundColor = bg;
  }, [enabled, isDark]);

  const setIsDark = useCallback((dark: boolean) => {
    hasMutatedRef.current = true;
    setIsDarkState(dark);
    writeStoredTheme(dark);
  }, []);

  const toggleTheme = useCallback(() => {
    hasMutatedRef.current = true;
    setIsDarkState((prev) => {
      const next = !prev;
      writeStoredTheme(next);
      return next;
    });
  }, []);

  return useMemo(
    () => ({ isDark, toggleTheme, setIsDark }),
    [isDark, toggleTheme, setIsDark],
  );
}

export function useAppTheme(): UseAppThemeResult {
  const context = useContext(ThemeContext);
  const fallback = useThemeController(context === null);

  return context ?? fallback;
}
