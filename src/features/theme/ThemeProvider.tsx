'use client';

import type { ReactNode } from 'react';
import { ThemeContext, useThemeController } from './useAppTheme';

export { ThemeContext };

export interface ThemeProviderProps {
  children: ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const value = useThemeController(true);

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}
