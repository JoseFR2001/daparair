import { describe, expect, it, vi } from 'vitest';
import { HeuristicZoneAnalyzer } from '@/features/aws-client/bedrockAnalyzer';
import { InMemoryHexagonRepository } from '@/features/aws-client/dynamoRepository';
import { parseGoogleNewsRssXml } from './adapters/googleNewsRssAdapter';
import { NominatimAdapter } from './adapters/nominatimAdapter';
import {
  OpenMeteoAdapter,
  mapWmoCodeToWeather,
} from './adapters/openMeteoAdapter';
import { AnalyzeZoneUseCase } from './analyzeZoneUseCase';
import { H3_RESOLUTION, h3ToBoundary, latLngToH3 } from './h3Utils';
import {
  parseCoordinatesOrMapsUrl,
  resolveLocationInput,
} from './locationParser';
import { scoreToRiskLevel } from './scoring';
import { SubmitReportUseCase } from './submitReportUseCase';
import {
  HttpUrlSchema,
  RecentEventSchema,
  SourceLinkSchema,
  SubmitReportResponseSchema,
} from './types';

describe('H3 geospatial utilities (h3Utils.ts)', () => {
  it('converts coordinates to a resolution-8 H3 index and valid polygon boundary', () => {
    const h3Index = latLngToH3(-26.1849, -58.1731);
    const boundary = h3ToBoundary(h3Index);

    expect(H3_RESOLUTION).toBe(8);
    expect(h3Index).toMatch(/^[0-9a-f]{15}$/);
    expect(boundary.length).toBeGreaterThanOrEqual(5);
    expect(boundary[0]).toHaveLength(2);
  });

  it('throws RangeError for out-of-range coordinates', () => {
    expect(() => latLngToH3(95, 0)).toThrow(RangeError);
    expect(() => latLngToH3(0, 200)).toThrow(RangeError);
  });
});

describe('Location parser (locationParser.ts)', () => {
  it('parses direct coordinate pairs', () => {
    const parsed = parseCoordinatesOrMapsUrl('-26.1849, -58.1731');
    expect(parsed).toEqual({
      lat: -26.1849,
      lng: -58.1731,
      source: 'coordinates',
    });
  });

  it('parses Google Maps @lat,lng URLs', () => {
    const parsed = parseCoordinatesOrMapsUrl(
      'https://www.google.com/maps/place/Formosa/@-26.1849,-58.1731,15z/data=!3m1!4b1',
    );
    expect(parsed).toEqual({
      lat: -26.1849,
      lng: -58.1731,
      source: 'google-maps-url',
    });
  });

  it('parses Google Maps q=lat,lng URLs', () => {
    const parsed = parseCoordinatesOrMapsUrl(
      'https://maps.google.com/?q=-34.6037,-58.3816',
    );
    expect(parsed).toEqual({
      lat: -34.6037,
      lng: -58.3816,
      source: 'google-maps-url',
    });
  });

  it('parses Google Maps !3dlat!4dlng URLs', () => {
    const parsed = parseCoordinatesOrMapsUrl(
      'https://www.google.com/maps/place/Obelisco/@-34.60,-58.38,15z/data=!3m1!4b1!4m6!3m5!1s0x0!8m2!3d-34.603722!4d-58.381592',
    );
    expect(parsed).toEqual({
      lat: -34.603722,
      lng: -58.381592,
      source: 'google-maps-url',
    });
  });

  it('falls back to Nominatim forward geocoding for place names', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [{ lat: '-26.1849', lon: '-58.1731' }],
    }) as unknown as typeof fetch;

    const resolved = await resolveLocationInput('Formosa, Argentina', mockFetch);
    expect(resolved).toEqual({
      lat: -26.1849,
      lng: -58.1731,
      source: 'geocoding',
    });
  });
});

describe('External data adapters', () => {
  it('maps WMO weather codes to Spanish labels and alert flags', () => {
    expect(mapWmoCodeToWeather(0)).toEqual({
      label: 'Despejado',
      isSevereCode: false,
    });
    expect(mapWmoCodeToWeather(95)).toEqual({
      label: 'Tormenta eléctrica',
      isSevereCode: true,
    });
  });

  it('fetches and normalizes live weather in OpenMeteoAdapter', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        current: {
          temperature_2m: 28.4,
          precipitation: 12.5,
          wind_speed_10m: 30,
          weather_code: 65,
        },
      }),
    }) as unknown as typeof fetch;

    const adapter = new OpenMeteoAdapter(mockFetch);
    const snapshot = await adapter.fetchZoneSignals(-26.1849, -58.1731);

    expect(snapshot).toEqual({
      temperatureC: 28.4,
      precipitationMm: 12.5,
      windSpeedKmh: 30,
      weatherCode: 65,
      conditionLabel: 'Lluvia intensa',
      isAlert: true,
    });
  });

  it('reverse geocodes coordinates in NominatimAdapter', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        address: {
          city: 'Formosa',
          suburb: 'San Martín',
          country: 'Argentina',
        },
      }),
    }) as unknown as typeof fetch;

    const adapter = new NominatimAdapter(mockFetch);
    const meta = await adapter.fetchZoneSignals(-26.1849, -58.1731);

    expect(meta).toEqual({
      city: 'Formosa',
      neighborhood: 'San Martín',
      country: 'Argentina',
    });
  });

  it('parses Google News RSS XML into categorized SourceLink items', () => {
    const sampleXml = `
      <rss version="2.0">
        <channel>
          <item>
            <title>Alerta meteorológica por tormenta fuerte en Formosa - Diario Norte</title>
            <link>https://news.google.com/rss/articles/1</link>
            <pubDate>Fri, 11 Dec 2026 14:00:00 GMT</pubDate>
            <source url="https://diarionorte.com">Diario Norte</source>
          </item>
          <item>
            <title>Corte de tránsito por obra en avenida céntrica - Radio Uno</title>
            <link>https://news.google.com/rss/articles/2</link>
            <pubDate>Fri, 11 Dec 2026 15:00:00 GMT</pubDate>
            <source url="https://radiouno.com">Radio Uno</source>
          </item>
        </channel>
      </rss>
    `;

    const items = parseGoogleNewsRssXml(sampleXml);

    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({
      title: 'Alerta meteorológica por tormenta fuerte en Formosa',
      source: 'Diario Norte',
      category: 'weather',
    });
    expect(items[1]).toMatchObject({
      title: 'Corte de tránsito por obra en avenida céntrica',
      source: 'Radio Uno',
      category: 'infrastructure',
    });
  });
});

describe('Risk analysis use cases', () => {
  it('analyzes a zone, caches it, and serves cache hits on subsequent calls', async () => {
    const repository = new InMemoryHexagonRepository();
    const analyzer = new HeuristicZoneAnalyzer();
    const weatherAdapter = {
      fetchZoneSignals: vi.fn().mockResolvedValue({
        temperatureC: 24,
        precipitationMm: 0,
        windSpeedKmh: 12,
        weatherCode: 0,
        conditionLabel: 'Despejado',
        isAlert: false,
      }),
    };
    const geocodeAdapter = {
      fetchZoneSignals: vi.fn().mockResolvedValue({
        city: 'Formosa',
        neighborhood: 'Centro',
        country: 'Argentina',
      }),
    };
    const newsAdapter = {
      fetchByLocation: vi.fn().mockResolvedValue([]),
    };

    const useCase = new AnalyzeZoneUseCase({
      repository,
      analyzer,
      weatherAdapter,
      geocodeAdapter,
      newsAdapter,
    });

    const first = await useCase.execute({ lat: -26.1849, lng: -58.1731 });
    expect(first.cacheHit).toBe(false);
    expect(first.record.city).toBe('Formosa');
    expect(first.boundary.length).toBeGreaterThanOrEqual(5);

    const second = await useCase.execute({ lat: -26.1849, lng: -58.1731 });
    expect(second.cacheHit).toBe(true);
    expect(weatherAdapter.fetchZoneSignals).toHaveBeenCalledTimes(1);

    const refreshed = await useCase.execute({
      lat: -26.1849,
      lng: -58.1731,
      forceRefresh: true,
    });
    expect(refreshed.cacheHit).toBe(false);
    expect(weatherAdapter.fetchZoneSignals).toHaveBeenCalledTimes(2);
  });

  it('accepts relevant citizen reports and updates the hexagon risk record', async () => {
    const repository = new InMemoryHexagonRepository();
    const analyzer = new HeuristicZoneAnalyzer();
    const geocodeAdapter = {
      fetchZoneSignals: vi.fn().mockResolvedValue({
        city: 'Formosa',
        neighborhood: 'Centro',
        country: 'Argentina',
      }),
    };
    const weatherAdapter = {
      fetchZoneSignals: vi.fn().mockResolvedValue(undefined),
    };

    const useCase = new SubmitReportUseCase({
      repository,
      analyzer,
      geocodeAdapter,
      weatherAdapter,
    });

    const result = await useCase.execute({
      lat: -26.1849,
      lng: -58.1731,
      description: 'Corte total de tránsito por semáforo dañado en la esquina principal.',
    });

    expect(result.accepted).toBe(true);
    expect(result.record?.categories.infrastructure).toBe(1);
    expect(result.record?.recentEvents).toHaveLength(1);
    expect(result.boundary.length).toBeGreaterThanOrEqual(5);
  });

  it('rejects irrelevant citizen reports without polluting the repository', async () => {
    const repository = new InMemoryHexagonRepository();
    const analyzer = new HeuristicZoneAnalyzer();
    const geocodeAdapter = {
      fetchZoneSignals: vi.fn().mockResolvedValue({
        city: 'Formosa',
        neighborhood: 'Centro',
        country: 'Argentina',
      }),
    };
    const weatherAdapter = {
      fetchZoneSignals: vi.fn().mockResolvedValue(undefined),
    };

    const useCase = new SubmitReportUseCase({
      repository,
      analyzer,
      geocodeAdapter,
      weatherAdapter,
    });

    const result = await useCase.execute({
      lat: -26.1849,
      lng: -58.1731,
      description: 'Hola probando si funciona este formulario de ejemplo.',
    });

    expect(result.accepted).toBe(false);
    const stored = await repository.getByH3Index(latLngToH3(-26.1849, -58.1731));
    expect(stored).toBeNull();
  });
});

describe('Domain schema security and scoring invariants', () => {
  it('accepts http/https URLs and rejects javascript: URLs in HttpUrlSchema', () => {
    expect(HttpUrlSchema.safeParse('https://example.com/news').success).toBe(true);
    expect(HttpUrlSchema.safeParse('http://example.com/news').success).toBe(true);
    expect(HttpUrlSchema.safeParse('javascript:alert(1)').success).toBe(false);
    expect(HttpUrlSchema.safeParse('data:text/html,<h1>x</h1>').success).toBe(false);

    expect(
      SourceLinkSchema.safeParse({
        title: 'Noticia',
        url: 'javascript:alert(1)',
        source: 'Fuente',
        category: 'security',
      }).success,
    ).toBe(false);

    expect(
      RecentEventSchema.safeParse({
        date: '2026-01-01',
        type: 'security',
        description: 'Incidente reportado',
        source: 'Fuente',
        url: 'javascript:void(0)',
      }).success,
    ).toBe(false);
  });

  it('parses accepted and rejected responses with SubmitReportResponseSchema', () => {
    const acceptedPayload = {
      accepted: true,
      message: 'Reporte anonimizado e incorporado al radar situacional.',
      analysis: {
        isRelevant: true,
        category: 'infrastructure',
        severity: 6,
        extractedLocation: 'Centro, Formosa',
        anonymizedSummary: 'Semáforo sin funcionar en avenida principal.',
        preventiveAdvice: 'Circular con precaución.',
      },
      record: {
        h3Index: '88a8100c39fffff',
        lat: -26.1849,
        lng: -58.1731,
        city: 'Formosa',
        neighborhood: 'Centro',
        country: 'Argentina',
        riskLevel: 'MODERATE',
        riskScore: 54,
        aiSummary: 'Actualización por reporte ciudadano.',
        preventiveAdvice: 'Circular con precaución.',
        categories: { security: 0, weather: 0, infrastructure: 1 },
        recentEvents: [],
        sources: [],
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      cacheHit: false,
      latencyMs: 42,
      boundary: [
        [-26.18, -58.17],
        [-26.19, -58.17],
      ],
    };

    const rejectedPayload = {
      accepted: false,
      message: 'El reporte no contiene señales relevantes de riesgo urbano o climático.',
      analysis: {
        isRelevant: false,
        category: 'irrelevant',
        severity: 1,
        extractedLocation: 'Centro, Formosa',
        anonymizedSummary: 'Mensaje de prueba sin incidentes.',
        preventiveAdvice: 'El mensaje no describe un evento de riesgo urbano o climático accionable.',
      },
      cacheHit: false,
      latencyMs: 12,
      boundary: [
        [-26.18, -58.17],
        [-26.19, -58.17],
      ],
    };

    const parsedAccepted = SubmitReportResponseSchema.safeParse(acceptedPayload);
    expect(parsedAccepted.success).toBe(true);
    if (parsedAccepted.success) {
      expect(parsedAccepted.data.accepted).toBe(true);
      expect(parsedAccepted.data.record?.h3Index).toBe('88a8100c39fffff');
    }

    const parsedRejected = SubmitReportResponseSchema.safeParse(rejectedPayload);
    expect(parsedRejected.success).toBe(true);
    if (parsedRejected.success) {
      expect(parsedRejected.data.accepted).toBe(false);
      expect(parsedRejected.data.record).toBeUndefined();
    }
  });

  it('maps risk scores to LOW, MODERATE, and HIGH thresholds', () => {
    expect(scoreToRiskLevel(0)).toBe('LOW');
    expect(scoreToRiskLevel(34)).toBe('LOW');
    expect(scoreToRiskLevel(35)).toBe('MODERATE');
    expect(scoreToRiskLevel(64)).toBe('MODERATE');
    expect(scoreToRiskLevel(65)).toBe('HIGH');
    expect(scoreToRiskLevel(100)).toBe('HIGH');
  });
});
