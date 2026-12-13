import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { APP_THEME_STORAGE_KEY, useAppTheme } from './useAppTheme';

function ThemeProbe() {
  const { isDark, toggleTheme } = useAppTheme();

  return (
    <div>
      <span data-testid="theme-state">{isDark ? 'dark' : 'light'}</span>
      <button type="button" onClick={toggleTheme}>
        Toggle theme
      </button>
    </div>
  );
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  document.body.style.backgroundColor = '';
});

describe('useAppTheme', () => {
  it('defaults to light mode and syncs body background color', () => {
    render(<ThemeProbe />);

    expect(screen.getByTestId('theme-state').textContent).toBe('light');
    expect(document.body.style.backgroundColor).toBe('rgb(247, 248, 250)');
  });

  it('hydrates dark mode from localStorage on mount', async () => {
    window.localStorage.setItem(APP_THEME_STORAGE_KEY, 'dark');

    render(<ThemeProbe />);

    await waitFor(() => {
      expect(screen.getByTestId('theme-state').textContent).toBe('dark');
      expect(document.body.style.backgroundColor).toBe('rgb(9, 14, 26)');
    });
  });

  it('toggles theme, persists to localStorage, and updates body background color', () => {
    render(<ThemeProbe />);

    const button = screen.getByRole('button', { name: 'Toggle theme' });
    fireEvent.click(button);

    expect(screen.getByTestId('theme-state').textContent).toBe('dark');
    expect(window.localStorage.getItem(APP_THEME_STORAGE_KEY)).toBe('dark');
    expect(document.body.style.backgroundColor).toBe('rgb(9, 14, 26)');

    fireEvent.click(button);

    expect(screen.getByTestId('theme-state').textContent).toBe('light');
    expect(window.localStorage.getItem(APP_THEME_STORAGE_KEY)).toBe('light');
    expect(document.body.style.backgroundColor).toBe('rgb(247, 248, 250)');
  });
});
