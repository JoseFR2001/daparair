import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AnalyzeResponse } from '@/features/risk-analysis/types';
import { BotSimulator } from './BotSimulator';

const mockAnalyzeResponse: AnalyzeResponse = {
  record: {
    h3Index: '8828308281fffff',
    lat: -26.1849,
    lng: -58.1731,
    city: 'Formosa',
    neighborhood: 'Centro',
    country: 'Argentina',
    riskLevel: 'MODERATE',
    riskScore: 52,
    aiSummary: 'Se registran lluvias intermitentes y cortes parciales de tránsito.',
    preventiveAdvice: 'Evitar avenidas anegadas y circular con precaución.',
    categories: {
      security: 0,
      weather: 2,
      infrastructure: 1,
    },
    recentEvents: [],
    sources: [],
    weather: {
      temperatureC: 27,
      precipitationMm: 4.5,
      windSpeedKmh: 20,
      weatherCode: 61,
      conditionLabel: 'Lluvia moderada',
      isAlert: false,
    },
    updatedAt: '2026-12-12T03:00:00.000Z',
  },
  cacheHit: true,
  latencyMs: 45,
  boundary: [
    [-26.18, -58.17],
    [-26.19, -58.18],
  ],
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('BotSimulator', () => {
  it('opens the chat drawer, sends a quick-action pin to /api/analyze, and triggers onSelectLocation', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockAnalyzeResponse,
    });
    vi.stubGlobal('fetch', fetchMock);

    const onSelectLocation = vi.fn();

    render(
      <BotSimulator
        onSelectLocation={onSelectLocation}
        currentLocation={{ lat: -26.18, lng: -58.17 }}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Probar Bot/i }));

    expect(
      screen.getByText(/Soy el asistente situacional de ¿DaParaIr\?/i),
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: /Usar ubicación actual/i }),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole('button', { name: /Pin: Formosa Centro/i }),
    );

    await waitFor(() => {
      expect(screen.getByText('🟡 Precaución Moderada')).toBeTruthy();
    });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/analyze',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ lat: -26.1849, lng: -58.1731 }),
      }),
    );

    expect(screen.getByText('< 100ms DynamoDB')).toBeTruthy();
    expect(
      screen.getByText(mockAnalyzeResponse.record.aiSummary),
    ).toBeTruthy();
    expect(
      screen.getByText(mockAnalyzeResponse.record.preventiveAdvice),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Ver en el mapa/i }));

    expect(onSelectLocation).toHaveBeenCalledWith(
      -26.1849,
      -58.1731,
      mockAnalyzeResponse,
    );
  });
});
