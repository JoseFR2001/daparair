import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { LocationSuggestion } from '@/features/risk-analysis/types';
import { LocationModal } from './LocationModal';

const FORMOSA_SUGGESTIONS: LocationSuggestion[] = [
  {
    id: 'formosa-ar',
    label: 'Formosa, Formosa, Argentina',
    city: 'Formosa',
    neighborhood: 'Formosa',
    country: 'Argentina',
    lat: -26.1849,
    lng: -58.1731,
  },
  {
    id: 'formosa-br',
    label: 'Formosa, Goiás, Brasil',
    city: 'Formosa',
    neighborhood: 'Formosa',
    country: 'Brasil',
    lat: -15.5372,
    lng: -47.3344,
  },
];

describe('LocationModal', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('renders semantic search landmark, accessible combobox attributes, and /terminos link', () => {
    const onAnalyze = vi.fn();
    const { container } = render(
      <LocationModal onAnalyze={onAnalyze} isLoading={false} error={null} />,
    );

    const searchLandmark = container.querySelector('search');
    expect(searchLandmark).not.toBeNull();
    expect(searchLandmark?.querySelector('form')).not.toBeNull();

    const combobox = screen.getByRole('combobox', {
      name: 'Buscar barrio, dirección o enlace de Google Maps',
    });
    expect(combobox.getAttribute('type')).toBe('search');
    expect(combobox.getAttribute('name')).toBe('location');
    expect(combobox.getAttribute('aria-autocomplete')).toBe('list');
    expect(combobox.getAttribute('aria-expanded')).toBe('false');
    expect(combobox.getAttribute('aria-invalid')).toBe('false');
    expect(combobox.getAttribute('aria-describedby')).toBeNull();
    expect(combobox.getAttribute('enterkeyhint')).toBe('search');
    expect(combobox.getAttribute('autocomplete')).toBe('off');
    expect(combobox.getAttribute('spellcheck')).toBe('false');

    const termsLink = screen.getByRole('link', {
      name: 'Términos y privacidad',
    });
    expect(termsLink.getAttribute('href')).toBe('/terminos');
    expect(
      screen.getByText('Info orientativa. Ante emergencias, llamá al 911.'),
    ).not.toBeNull();
  });

  it('sets aria-invalid and links aria-describedby on empty submit, then clears on input', () => {
    const onAnalyze = vi.fn();
    render(
      <LocationModal onAnalyze={onAnalyze} isLoading={false} error={null} />,
    );

    const combobox = screen.getByRole('combobox');
    const submitBtn = screen.getByRole('button', { name: 'Analizar' });

    fireEvent.click(submitBtn);

    expect(onAnalyze).not.toHaveBeenCalled();
    expect(combobox.getAttribute('aria-invalid')).toBe('true');

    const describedById = combobox.getAttribute('aria-describedby');
    expect(describedById).toBeTruthy();

    const statusRegion = screen.getByRole('status');
    expect(statusRegion.id).toBe(describedById);
    expect(statusRegion.getAttribute('aria-live')).toBe('polite');
    expect(statusRegion.textContent).toContain('Ingresá un link de Google Maps');

    fireEvent.change(combobox, { target: { value: 'Fo' } });
    expect(combobox.getAttribute('aria-invalid')).toBe('false');
    expect(combobox.getAttribute('aria-describedby')).toBeNull();
  });

  it('fetches debounced suggestions and selects the highlighted option via ArrowDown + Enter', async () => {
    const onAnalyze = vi.fn();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ suggestions: FORMOSA_SUGGESTIONS }),
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <LocationModal onAnalyze={onAnalyze} isLoading={false} error={null} />,
    );

    const combobox = screen.getByRole('combobox');
    fireEvent.change(combobox, { target: { value: 'Formosa' } });

    expect(fetchMock).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      '/api/locations/search?q=Formosa',
    );
    expect(combobox.getAttribute('aria-expanded')).toBe('true');

    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(2);
    expect(options[0]?.textContent).toContain('Formosa, Formosa, Argentina');
    expect(options[1]?.textContent).toContain('Formosa, Goiás, Brasil');

    fireEvent.keyDown(combobox, { key: 'ArrowDown' });
    expect(options[0]?.getAttribute('aria-selected')).toBe('true');
    expect(combobox.getAttribute('aria-activedescendant')).toBe(options[0]?.id);

    fireEvent.keyDown(combobox, { key: 'ArrowDown' });
    expect(options[1]?.getAttribute('aria-selected')).toBe('true');
    expect(combobox.getAttribute('aria-activedescendant')).toBe(options[1]?.id);

    fireEvent.keyDown(combobox, { key: 'ArrowUp' });
    expect(options[0]?.getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(combobox, { key: 'Enter' });

    expect(onAnalyze).toHaveBeenCalledTimes(1);
    expect(onAnalyze).toHaveBeenCalledWith({
      lat: -26.1849,
      lng: -58.1731,
    });
    expect(combobox.getAttribute('aria-expanded')).toBe('false');
  });

  it('does not reopen suggestions dropdown after a failed form submission and positions listbox upward on landing', async () => {
    const onAnalyze = vi.fn();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ suggestions: FORMOSA_SUGGESTIONS }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const { rerender } = render(
      <LocationModal
        onAnalyze={onAnalyze}
        isLoading={false}
        error={null}
        variant="landing"
      />,
    );

    const combobox = screen.getByRole('combobox');
    fireEvent.change(combobox, { target: { value: 'Formosa' } });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    const listbox = screen.getByRole('listbox');
    expect(listbox.className).toContain('bottom-full');
    expect(listbox.className).toContain('mb-2');
    expect(combobox.getAttribute('aria-expanded')).toBe('true');
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Analizar' }));
    expect(onAnalyze).toHaveBeenCalledWith({ input: 'Formosa' });
    expect(combobox.getAttribute('aria-expanded')).toBe('false');

    rerender(
      <LocationModal
        onAnalyze={onAnalyze}
        isLoading={true}
        error={null}
        variant="landing"
      />,
    );

    rerender(
      <LocationModal
        onAnalyze={onAnalyze}
        isLoading={false}
        error="No pudimos encontrar esa ubicación."
        variant="landing"
      />,
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(400);
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(combobox.getAttribute('aria-expanded')).toBe('false');
    expect(screen.getByRole('status').textContent).toContain(
      'No pudimos encontrar esa ubicación.',
    );
  });

  it('closes the suggestions dropdown on Escape and ignores Enter during IME composition', async () => {
    const onAnalyze = vi.fn();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ suggestions: FORMOSA_SUGGESTIONS }),
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <LocationModal onAnalyze={onAnalyze} isLoading={false} error={null} />,
    );

    const combobox = screen.getByRole('combobox');
    fireEvent.change(combobox, { target: { value: 'Formosa' } });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(combobox.getAttribute('aria-expanded')).toBe('true');

    fireEvent.keyDown(combobox, { key: 'ArrowDown' });

    const composingEnter = new KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true,
      cancelable: true,
    });
    Object.defineProperty(composingEnter, 'isComposing', { value: true });
    combobox.dispatchEvent(composingEnter);
    expect(onAnalyze).not.toHaveBeenCalled();

    fireEvent.keyDown(combobox, { key: 'Escape' });
    expect(combobox.getAttribute('aria-expanded')).toBe('false');
  });

  it('skips autocomplete fetch for Google Maps URLs and submits directly', async () => {
    const onAnalyze = vi.fn();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    render(
      <LocationModal onAnalyze={onAnalyze} isLoading={false} error={null} />,
    );

    const combobox = screen.getByRole('combobox');
    const mapsUrl = 'https://maps.app.goo.gl/abc123XYZ';
    fireEvent.change(combobox, { target: { value: mapsUrl } });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(400);
    });

    expect(fetchMock).not.toHaveBeenCalled();

    const submitBtn = screen.getByRole('button', { name: 'Analizar' });
    fireEvent.click(submitBtn);

    expect(onAnalyze).toHaveBeenCalledTimes(1);
    expect(onAnalyze).toHaveBeenCalledWith({ input: mapsUrl });
  });

  it('skips autocomplete fetch for raw coordinates and submits numeric lat/lng directly', async () => {
    const onAnalyze = vi.fn();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    render(
      <LocationModal onAnalyze={onAnalyze} isLoading={false} error={null} />,
    );

    const combobox = screen.getByRole('combobox');
    fireEvent.change(combobox, { target: { value: '-26.1849, -58.1731' } });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(400);
    });

    expect(fetchMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Analizar' }));

    expect(onAnalyze).toHaveBeenCalledWith({
      lat: -26.1849,
      lng: -58.1731,
    });
  });
});
