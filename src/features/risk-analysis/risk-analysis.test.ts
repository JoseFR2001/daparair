import { describe, expect, it, vi } from 'vitest';
import { HeuristicZoneAnalyzer } from '@/features/aws-client/bedrockAnalyzer';
import { InMemoryHexagonRepository } from '@/features/aws-client/dynamoRepository';
import {
  GoogleNewsRssAdapter,
  parseGoogleNewsRssXml,
} from './adapters/googleNewsRssAdapter';
import { NominatimAdapter } from './adapters/nominatimAdapter';
import {
  OpenMeteoAdapter,
  mapWmoCodeToWeather,
} from './adapters/openMeteoAdapter';
import {
  AnalyzeZoneUseCase,
  NonLandLocationError,
} from './analyzeZoneUseCase';
import {
  H3_RESOLUTION,
  getNeighborH3Cells,
  h3ToBoundary,
  h3ToCenter,
  latLngToH3,
} from './h3Utils';
import {
  isAllowedShortMapsUrl,
  parseCoordinatesOrMapsUrl,
  resolveLocationInput,
} from './locationParser';
import { scoreToRiskLevel } from './scoring';
import { SubmitReportUseCase } from './submitReportUseCase';
import {
  CompareNeighborsRequestSchema,
  CompareNeighborsResponseSchema,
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

describe('H3 neighbor cells and use-case neighbor lookup', () => {
  it('returns 6 distinct valid resolution-8 neighbor cells excluding the center cell', () => {
    const center = latLngToH3(-26.1849, -58.1731);
    const neighbors = getNeighborH3Cells(center);

    expect(neighbors).toHaveLength(6);
    expect(new Set(neighbors).size).toBe(6);
    expect(neighbors).not.toContain(center);

    for (const cell of neighbors) {
      expect(cell).toMatch(/^[0-9a-f]{15}$/);
      const coords = h3ToCenter(cell);
      expect(coords.lat).toBeGreaterThanOrEqual(-90);
      expect(coords.lat).toBeLessThanOrEqual(90);
      expect(coords.lng).toBeGreaterThanOrEqual(-180);
      expect(coords.lng).toBeLessThanOrEqual(180);
      expect(latLngToH3(coords.lat, coords.lng)).toBe(cell);
    }
  });

  it('populates cached and uncached neighbors in AnalyzeZoneUseCase without invoking analyzer for neighbors', async () => {
    const repository = new InMemoryHexagonRepository();
    const analyzer = new HeuristicZoneAnalyzer();
    const analyzeZoneSpy = vi.spyOn(analyzer, 'analyzeZone');

    const centerIndex = latLngToH3(-26.1849, -58.1731);
    const [cachedNeighborId] = getNeighborH3Cells(centerIndex);
    const cachedNeighborCenter = h3ToCenter(cachedNeighborId);

    await repository.save({
      h3Index: cachedNeighborId,
      lat: cachedNeighborCenter.lat,
      lng: cachedNeighborCenter.lng,
      city: 'Formosa',
      neighborhood: 'San Martín',
      country: 'Argentina',
      riskLevel: 'MODERATE',
      riskScore: 48,
      aiSummary: 'Se registró 1 alerta reciente de clima en la zona.',
      preventiveAdvice: 'Circular con precaución.',
      categories: { security: 0, weather: 1, infrastructure: 0 },
      recentEvents: [],
      sources: [],
      updatedAt: new Date().toISOString(),
    });

    const weatherAdapter = {
      fetchZoneSignals: vi.fn().mockResolvedValue({
        temperatureC: 23,
        precipitationMm: 0.4,
        windSpeedKmh: 14,
        weatherCode: 51,
        conditionLabel: 'Llovizna leve',
        isAlert: false,
      }),
    };
    const geocodeAdapter = {
      fetchZoneSignals: vi.fn().mockResolvedValue({
        city: 'Formosa',
        neighborhood: 'Centro',
        country: 'Argentina',
        isLand: true,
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

    const result = await useCase.execute({ lat: -26.1849, lng: -58.1731 });

    expect(analyzeZoneSpy).toHaveBeenCalledTimes(1);
    expect(result.neighbors).toHaveLength(6);

    const cachedNeighbor = result.neighbors?.find(
      (n) => n.h3Index === cachedNeighborId,
    );
    expect(cachedNeighbor).toMatchObject({
      h3Index: cachedNeighborId,
      riskLevel: 'MODERATE',
      riskScore: 48,
      neighborhood: 'San Martín',
    });
    expect(cachedNeighbor?.boundary.length).toBeGreaterThanOrEqual(5);

    const uncachedNeighbors =
      result.neighbors?.filter((n) => n.h3Index !== cachedNeighborId) ?? [];
    expect(uncachedNeighbors).toHaveLength(5);
    for (const neighbor of uncachedNeighbors) {
      expect(neighbor.riskLevel).toBeUndefined();
      expect(neighbor.riskScore).toBeUndefined();
      expect(neighbor.boundary.length).toBeGreaterThanOrEqual(5);
    }

    const cachedResult = await useCase.execute({ lat: -26.1849, lng: -58.1731 });
    expect(cachedResult.cacheHit).toBe(true);
    expect(cachedResult.neighbors).toHaveLength(6);
    expect(analyzeZoneSpy).toHaveBeenCalledTimes(1);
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

  it('validates allowed Google Maps short URLs and rejects unsafe hosts/schemes', () => {
    expect(isAllowedShortMapsUrl('https://maps.app.goo.gl/abc123XYZ')).toBe(true);
    expect(isAllowedShortMapsUrl('https://goo.gl/maps/xyz789')).toBe(true);

    expect(isAllowedShortMapsUrl('http://127.0.0.1')).toBe(false);
    expect(isAllowedShortMapsUrl('http://maps.app.goo.gl/abc123')).toBe(false);
    expect(isAllowedShortMapsUrl('https://evil.com')).toBe(false);
    expect(isAllowedShortMapsUrl('https://maps.app.goo.gl.evil.com/abc')).toBe(false);
    expect(isAllowedShortMapsUrl('https://goo.gl/other/123')).toBe(false);
    expect(isAllowedShortMapsUrl('javascript:alert(1)')).toBe(false);
  });

  it('expands allowed short Google Maps URLs embedded in shared text', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      url: 'https://www.google.com/maps/place/Formosa/@-26.1849,-58.1731,15z/data=!3m1!4b1',
    }) as unknown as typeof fetch;

    const resolved = await resolveLocationInput(
      'Ubicación: https://maps.app.goo.gl/xyz123',
      mockFetch,
    );

    expect(mockFetch).toHaveBeenCalledWith(
      'https://maps.app.goo.gl/xyz123',
      expect.objectContaining({ redirect: 'follow' }),
    );
    expect(resolved).toEqual({
      lat: -26.1849,
      lng: -58.1731,
      source: 'google-maps-url',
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
      isLand: true,
    });
  });

  it('marks ocean coordinates as non-land when Nominatim returns Unable to geocode or no country', async () => {
    const unableToGeocodeFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ error: 'Unable to geocode' }),
    }) as unknown as typeof fetch;

    const noCountryFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ address: { body_of_water: 'Atlantic Ocean' } }),
    }) as unknown as typeof fetch;

    const adapter1 = new NominatimAdapter(unableToGeocodeFetch);
    const meta1 = await adapter1.fetchZoneSignals(-35.0, -30.0);
    expect(meta1.isLand).toBe(false);

    const adapter2 = new NominatimAdapter(noCountryFetch);
    const meta2 = await adapter2.fetchZoneSignals(-35.0, -30.0);
    expect(meta2.isLand).toBe(false);
  });

  it('defaults isLand to true when Nominatim network fails or returns non-200', async () => {
    const failingFetch = vi
      .fn()
      .mockRejectedValue(new Error('Network timeout')) as unknown as typeof fetch;
    const rateLimitedFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
    }) as unknown as typeof fetch;

    const adapter1 = new NominatimAdapter(failingFetch);
    expect((await adapter1.fetchZoneSignals(-26.1849, -58.1731)).isLand).toBe(true);

    const adapter2 = new NominatimAdapter(rateLimitedFetch);
    expect((await adapter2.fetchZoneSignals(-26.1849, -58.1731)).isLand).toBe(true);
  });

  it('returns empty array from GoogleNewsRssAdapter for generic city names without calling fetch', async () => {
    const mockFetch = vi.fn() as unknown as typeof fetch;
    const adapter = new GoogleNewsRssAdapter(mockFetch);

    expect(await adapter.fetchByLocation('Área general', 'Área general')).toEqual([]);
    expect(await adapter.fetchByLocation('Zona consultada', '')).toEqual([]);
    expect(await adapter.fetchByLocation('Zona sin identificar', '')).toEqual([]);
    expect(await adapter.fetchByLocation('   ', '')).toEqual([]);
    expect(mockFetch).not.toHaveBeenCalled();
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
        isLand: true,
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

  it('rejects ocean/non-land coordinates with NonLandLocationError and never invokes news or AI analyzer', async () => {
    const repository = new InMemoryHexagonRepository();
    const analyzer = new HeuristicZoneAnalyzer();
    const analyzeZoneSpy = vi.spyOn(analyzer, 'analyzeZone');

    const weatherAdapter = {
      fetchZoneSignals: vi.fn().mockResolvedValue(undefined),
    };
    const geocodeAdapter = {
      fetchZoneSignals: vi.fn().mockResolvedValue({
        city: 'Zona sin identificar',
        neighborhood: 'Área general',
        country: 'Desconocido',
        isLand: false,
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

    await expect(
      useCase.execute({ lat: -35.0, lng: -30.0 }),
    ).rejects.toBeInstanceOf(NonLandLocationError);

    expect(newsAdapter.fetchByLocation).not.toHaveBeenCalled();
    expect(analyzeZoneSpy).not.toHaveBeenCalled();
  });

  it('accepts relevant citizen reports and updates the hexagon risk record', async () => {
    const repository = new InMemoryHexagonRepository();
    const analyzer = new HeuristicZoneAnalyzer();
    const geocodeAdapter = {
      fetchZoneSignals: vi.fn().mockResolvedValue({
        city: 'Formosa',
        neighborhood: 'Centro',
        country: 'Argentina',
        isLand: true,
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
        isLand: true,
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

describe('CompareNeighbors schemas (types.ts)', () => {
  it('validates a CompareNeighborsRequest payload with a non-empty h3Index', () => {
    const valid = CompareNeighborsRequestSchema.safeParse({
      h3Index: '88a8100c39fffff',
    });
    expect(valid.success).toBe(true);

    const empty = CompareNeighborsRequestSchema.safeParse({ h3Index: '   ' });
    expect(empty.success).toBe(false);
  });

  it('parses a valid CompareNeighborsResponseSchema payload', () => {
    const center = latLngToH3(-26.1849, -58.1731);
    const neighborIds = getNeighborH3Cells(center);
    const neighbors = neighborIds.map((id, idx) => {
      const coords = h3ToCenter(id);
      return {
        h3Index: id,
        lat: coords.lat,
        lng: coords.lng,
        boundary: h3ToBoundary(id),
        riskLevel: idx % 2 === 0 ? ('LOW' as const) : ('MODERATE' as const),
        riskScore: idx % 2 === 0 ? 18 : 47,
        neighborhood: 'Centro',
      };
    });

    const parsed = CompareNeighborsResponseSchema.safeParse({
      neighbors,
      analyzedCount: 4,
      cachedCount: 2,
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.neighbors).toHaveLength(6);
      expect(parsed.data.analyzedCount).toBe(4);
      expect(parsed.data.cachedCount).toBe(2);
    }
  });

  it('rejects negative counts or invalid risk scores in CompareNeighborsResponseSchema', () => {
    const negativeCount = CompareNeighborsResponseSchema.safeParse({
      neighbors: [],
      analyzedCount: -1,
      cachedCount: 0,
    });
    expect(negativeCount.success).toBe(false);

    const invalidScore = CompareNeighborsResponseSchema.safeParse({
      neighbors: [
        {
          h3Index: '88a8100c39fffff',
          lat: -26.1849,
          lng: -58.1731,
          boundary: [[-26.18, -58.17]],
          riskLevel: 'HIGH',
          riskScore: 150,
        },
      ],
      analyzedCount: 1,
      cachedCount: 0,
    });
    expect(invalidScore.success).toBe(false);
  });
});
