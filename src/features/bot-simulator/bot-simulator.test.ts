import { describe, expect, it } from 'vitest';
import type {
  AnalyzeResponse,
  RiskLevel,
  WeatherSnapshot,
} from '@/features/risk-analysis/types';
import {
  formatBotReply,
  formatSemaphoreBadge,
  formatSourceBadge,
  formatWeatherLine,
} from './formatBotReply';

function createAnalyzeResponse(
  overrides: {
    riskLevel?: RiskLevel;
    riskScore?: number;
    cacheHit?: boolean;
    latencyMs?: number;
    city?: string;
    neighborhood?: string;
    country?: string;
    weather?: WeatherSnapshot;
  } = {},
): AnalyzeResponse {
  return {
    record: {
      h3Index: '8828308281fffff',
      lat: -26.1849,
      lng: -58.1731,
      city: overrides.city ?? 'Formosa',
      neighborhood: overrides.neighborhood ?? 'Centro',
      country: overrides.country ?? 'Argentina',
      riskLevel: overrides.riskLevel ?? 'LOW',
      riskScore: overrides.riskScore ?? 22,
      aiSummary: 'Actividad urbana habitual sin incidentes críticos recientes.',
      preventiveAdvice: 'Mantener precauciones estándar al circular.',
      categories: {
        security: 0,
        weather: 1,
        infrastructure: 0,
      },
      recentEvents: [],
      sources: [],
      weather: overrides.weather,
      updatedAt: '2026-12-12T03:00:00.000Z',
    },
    cacheHit: overrides.cacheHit ?? true,
    latencyMs: overrides.latencyMs ?? 42,
    boundary: [
      [-26.18, -58.17],
      [-26.19, -58.18],
    ],
  };
}

describe('formatSemaphoreBadge', () => {
  it('returns green badge for LOW risk', () => {
    expect(formatSemaphoreBadge('LOW')).toBe('🟢 Precaución Baja');
  });

  it('returns yellow badge for MODERATE risk', () => {
    expect(formatSemaphoreBadge('MODERATE')).toBe('🟡 Precaución Moderada');
  });

  it('returns red badge for HIGH risk', () => {
    expect(formatSemaphoreBadge('HIGH')).toBe('🔴 Alerta Alta');
  });
});

describe('formatSourceBadge', () => {
  it('returns "< 100ms DynamoDB" on fast cache hit', () => {
    expect(formatSourceBadge(true, 38)).toBe('< 100ms DynamoDB');
  });

  it('returns rounded ms with DynamoDB on slower cache hit', () => {
    expect(formatSourceBadge(true, 124.6)).toBe('125ms DynamoDB');
  });

  it('returns "Bedrock IA" on cache miss', () => {
    expect(formatSourceBadge(false, 1450)).toBe('Bedrock IA');
  });
});

describe('formatWeatherLine', () => {
  it('returns null when weather snapshot is absent', () => {
    expect(formatWeatherLine(undefined)).toBeNull();
  });

  it('formats temperature, condition, and wind speed', () => {
    const weather: WeatherSnapshot = {
      temperatureC: 24.4,
      precipitationMm: 0,
      windSpeedKmh: 14.8,
      weatherCode: 2,
      conditionLabel: 'Parcialmente nublado',
      isAlert: false,
    };

    expect(formatWeatherLine(weather)).toBe(
      'Clima: 24°C · Parcialmente nublado · Viento 15 km/h',
    );
  });

  it('includes precipitation and weather alert when present', () => {
    const weather: WeatherSnapshot = {
      temperatureC: 19.2,
      precipitationMm: 12.5,
      windSpeedKmh: 45,
      weatherCode: 95,
      conditionLabel: 'Tormenta eléctrica',
      isAlert: true,
    };

    expect(formatWeatherLine(weather)).toBe(
      'Clima: 19°C · Tormenta eléctrica · Viento 45 km/h · Lluvia 12.5 mm · Alerta meteorológica',
    );
  });
});

describe('formatBotReply', () => {
  it('formats a LOW risk response with DynamoDB cache hit metadata', () => {
    const response = createAnalyzeResponse({
      riskLevel: 'LOW',
      riskScore: 18,
      cacheHit: true,
      latencyMs: 34,
    });

    const formatted = formatBotReply(response);

    expect(formatted.riskLevel).toBe('LOW');
    expect(formatted.semaphoreBadge).toBe('🟢 Precaución Baja');
    expect(formatted.sourceBadge).toBe('< 100ms DynamoDB');
    expect(formatted.latencyLabel).toBe('34 ms');
    expect(formatted.cacheHit).toBe(true);
    expect(formatted.locationTitle).toBe('Centro, Formosa');
    expect(formatted.aiSummary).toBe(response.record.aiSummary);
    expect(formatted.preventiveAdvice).toBe(response.record.preventiveAdvice);
    expect(formatted.weatherLine).toBeNull();
    expect(formatted.coordinatesLabel).toBe('-26.1849, -58.1731');
  });

  it('formats a MODERATE risk response with Bedrock IA metadata and weather', () => {
    const response = createAnalyzeResponse({
      riskLevel: 'MODERATE',
      riskScore: 54,
      cacheHit: false,
      latencyMs: 1280,
      weather: {
        temperatureC: 29.7,
        precipitationMm: 3.2,
        windSpeedKmh: 22,
        weatherCode: 61,
        conditionLabel: 'Lluvia ligera',
        isAlert: false,
      },
    });

    const formatted = formatBotReply(response);

    expect(formatted.riskLevel).toBe('MODERATE');
    expect(formatted.semaphoreBadge).toBe('🟡 Precaución Moderada');
    expect(formatted.sourceBadge).toBe('Bedrock IA');
    expect(formatted.latencyLabel).toBe('1280 ms');
    expect(formatted.cacheHit).toBe(false);
    expect(formatted.riskScore).toBe(54);
    expect(formatted.weatherLine).toBe(
      'Clima: 30°C · Lluvia ligera · Viento 22 km/h · Lluvia 3.2 mm',
    );
  });

  it('formats a HIGH risk response and falls back to city and country when neighborhood duplicates city', () => {
    const response = createAnalyzeResponse({
      riskLevel: 'HIGH',
      riskScore: 87,
      cacheHit: false,
      latencyMs: 1620,
      city: 'Buenos Aires',
      neighborhood: 'Buenos Aires',
      country: 'Argentina',
    });

    const formatted = formatBotReply(response);

    expect(formatted.riskLevel).toBe('HIGH');
    expect(formatted.semaphoreBadge).toBe('🔴 Alerta Alta');
    expect(formatted.sourceBadge).toBe('Bedrock IA');
    expect(formatted.locationTitle).toBe('Buenos Aires, Argentina');
    expect(formatted.riskScore).toBe(87);
  });
});
