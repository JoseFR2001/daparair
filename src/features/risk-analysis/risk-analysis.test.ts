import { describe, expect, it, vi } from 'vitest';
import { HeuristicZoneAnalyzer } from '@/features/aws-client/bedrockAnalyzer';
import { InMemoryHexagonRepository } from '@/features/aws-client/dynamoRepository';
import {
  GoogleNewsRssAdapter,
  parseGoogleNewsRssXml,
  resolveGoogleNewsLocale,
} from './adapters/googleNewsRssAdapter';
import {
  NominatimAdapter,
  WATER_BODY_TYPES,
  isWaterBodyFeature,
} from './adapters/nominatimAdapter';
import {
  OpenMeteoAdapter,
  mapWmoCodeToWeather,
} from './adapters/openMeteoAdapter';
import {
  AnalyzeZoneUseCase,
  CITIZEN_REPORT_SOURCE,
  NonLandLocationError,
  filterActiveRecentEvents,
} from './analyzeZoneUseCase';
import { CompareNeighborsUseCase } from './compareNeighborsUseCase';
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
import { searchLocationSuggestions } from './locationSearch';
import { GET as locationSearchRouteGet } from '@/app/api/locations/search/route';
import { scoreToRiskLevel } from './scoring';
import { SubmitReportUseCase } from './submitReportUseCase';
import {
  AnalyzeRequestSchema,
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
    expect(mapWmoCodeToWeather(48)).toEqual({
      label: 'Niebla con escarcha',
      isSevereCode: true,
    });
  });

  it('flags extreme heat (>= 38 C) and freezing fog (code 48) as alerts in OpenMeteoAdapter', async () => {
    const heatFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        current: {
          temperature_2m: 39.2,
          precipitation: 0,
          wind_speed_10m: 12,
          weather_code: 0,
        },
      }),
    }) as unknown as typeof fetch;

    const heatAdapter = new OpenMeteoAdapter(heatFetch);
    const heatSnapshot = await heatAdapter.fetchZoneSignals(-26.1849, -58.1731);
    expect(heatSnapshot?.isAlert).toBe(true);
    expect(heatSnapshot?.conditionLabel).toBe('Despejado · Calor extremo');

    const fogFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        current: {
          temperature_2m: 1.5,
          precipitation: 0,
          wind_speed_10m: 8,
          weather_code: 48,
        },
      }),
    }) as unknown as typeof fetch;

    const fogAdapter = new OpenMeteoAdapter(fogFetch);
    const fogSnapshot = await fogAdapter.fetchZoneSignals(-41.1335, -71.3103);
    expect(fogSnapshot?.isAlert).toBe(true);
    expect(fogSnapshot?.conditionLabel).toBe('Niebla con escarcha');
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

  it('rejects rivers, bays, lakes, and water polygons while allowing dry-land rural roads in NominatimAdapter', async () => {
    expect(WATER_BODY_TYPES.has('river')).toBe(true);
    expect(isWaterBodyFeature({ category: 'waterway', type: 'river' })).toBe(true);
    expect(isWaterBodyFeature({ class: 'natural', type: 'bay' })).toBe(true);
    expect(isWaterBodyFeature({ addresstype: 'lake' })).toBe(true);
    expect(isWaterBodyFeature({ category: 'highway', type: 'primary' })).toBe(false);

    const riverFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        category: 'waterway',
        type: 'river',
        addresstype: 'river',
        address: {
          city: 'Formosa',
          state: 'Formosa',
          country: 'Argentina',
        },
      }),
    }) as unknown as typeof fetch;

    const bayFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        class: 'natural',
        type: 'bay',
        address: {
          state: 'Buenos Aires',
          country: 'Argentina',
        },
      }),
    }) as unknown as typeof fetch;

    const lakeFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        category: 'natural',
        type: 'water',
        addresstype: 'lake',
        address: {
          state: 'Río Negro',
          country: 'Argentina',
        },
      }),
    }) as unknown as typeof fetch;

    const bareCountryFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        address: {
          country: 'Argentina',
        },
      }),
    }) as unknown as typeof fetch;

    const ruralHighwayFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        category: 'highway',
        type: 'trunk',
        addresstype: 'road',
        address: {
          road: 'Ruta Nacional 40',
          county: 'Departamento Lácar',
          state: 'Neuquén',
          country: 'Argentina',
        },
      }),
    }) as unknown as typeof fetch;

    expect((await new NominatimAdapter(riverFetch).fetchZoneSignals(-26.183, -58.156)).isLand).toBe(false);
    expect((await new NominatimAdapter(bayFetch).fetchZoneSignals(-34.5, -58.2)).isLand).toBe(false);
    expect((await new NominatimAdapter(lakeFetch).fetchZoneSignals(-41.1, -71.3)).isLand).toBe(false);
    expect((await new NominatimAdapter(bareCountryFetch).fetchZoneSignals(-38.0, -56.0)).isLand).toBe(false);

    const highwayMeta = await new NominatimAdapter(ruralHighwayFetch).fetchZoneSignals(-40.15, -71.35);
    expect(highwayMeta).toEqual({
      city: 'Departamento Lácar',
      neighborhood: 'Ruta Nacional 40',
      country: 'Argentina',
      isLand: true,
    });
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

  it('parses Google News RSS XML into categorized SourceLink items sorted by freshness and recency', () => {
    const nowMs = Date.parse('2026-12-13T12:00:00.000Z');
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
            <title>Corte de tránsito por accidente en avenida céntrica - Radio Uno</title>
            <link>https://news.google.com/rss/articles/2</link>
            <pubDate>Fri, 11 Dec 2026 15:00:00 GMT</pubDate>
            <source url="https://radiouno.com">Radio Uno</source>
          </item>
        </channel>
      </rss>
    `;

    const items = parseGoogleNewsRssXml(sampleXml, 8, nowMs);

    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({
      title: 'Corte de tránsito por accidente en avenida céntrica',
      source: 'Radio Uno',
      category: 'infrastructure',
    });
    expect(items[1]).toMatchObject({
      title: 'Alerta meteorológica por tormenta fuerte en Formosa',
      source: 'Diario Norte',
      category: 'weather',
    });
  });

  it('filters expired 30d and 72h ephemeral articles and classifies new weather/infrastructure keywords', () => {
    const nowMs = Date.parse('2026-12-13T12:00:00.000Z');
    const sampleXml = `
      <rss version="2.0">
        <channel>
          <item>
            <title>Robo antiguo en el centro - Medio Viejo</title>
            <link>https://news.google.com/rss/articles/old-35d</link>
            <pubDate>Sun, 08 Nov 2026 12:00:00 GMT</pubDate>
            <source>Medio Viejo</source>
          </item>
          <item>
            <title>Piquete y corte de ruta en acceso - Medio Pasado</title>
            <link>https://news.google.com/rss/articles/ephemeral-5d</link>
            <pubDate>Tue, 08 Dec 2026 12:00:00 GMT</pubDate>
            <source>Medio Pasado</source>
          </item>
          <item>
            <title>Derrumbe e incendio forestal por ola de calor - Diario Ruta</title>
            <link>https://news.google.com/rss/articles/recent-10d</link>
            <pubDate>Thu, 03 Dec 2026 12:00:00 GMT</pubDate>
            <source>Diario Ruta</source>
          </item>
          <item>
            <title>Choque y vuelco múltiple en autopista - Vial Hoy</title>
            <link>https://news.google.com/rss/articles/fresh-1d</link>
            <pubDate>Sat, 12 Dec 2026 12:00:00 GMT</pubDate>
            <source>Vial Hoy</source>
          </item>
        </channel>
      </rss>
    `;

    const items = parseGoogleNewsRssXml(sampleXml, 8, nowMs);
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({
      title: 'Choque y vuelco múltiple en autopista',
      category: 'infrastructure',
    });
    expect(items[1]).toMatchObject({
      title: 'Derrumbe e incendio forestal por ola de calor',
      category: 'weather',
    });
  });

  it('resolves dynamic Google News locales and sends when:30d query', async () => {
    expect(resolveGoogleNewsLocale('México')).toEqual({
      hl: 'es-419',
      gl: 'MX',
      ceid: 'MX:es-419',
    });
    expect(resolveGoogleNewsLocale('Brasil')).toEqual({
      hl: 'es-419',
      gl: 'BR',
      ceid: 'BR:es-419',
    });
    expect(resolveGoogleNewsLocale('España')).toEqual({
      hl: 'es',
      gl: 'ES',
      ceid: 'ES:es',
    });
    expect(resolveGoogleNewsLocale('Desconocido')).toEqual({
      hl: 'es-419',
      gl: 'AR',
      ceid: 'AR:es-419',
    });

    const mockFetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      text: async () => '<rss><channel></channel></rss>',
    });

    const adapter = new GoogleNewsRssAdapter(
      mockFetchSpy as unknown as typeof fetch,
    );
    await adapter.fetchByLocation('Ciudad de México', 'Roma Norte', 'México');

    const requestedUrl = String(mockFetchSpy.mock.calls[0]?.[0] ?? '');
    expect(requestedUrl).toContain('gl=MX');
    expect(requestedUrl).toContain('ceid=MX%3Aes-419');
    expect(decodeURIComponent(requestedUrl)).toContain('when:30d');
    expect(decodeURIComponent(requestedUrl)).toContain('derrumbe');
    expect(decodeURIComponent(requestedUrl)).not.toContain('obra');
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

  it('always resolves location metadata server-side, strips untrusted client fields, and enforces water-body rejection', async () => {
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

    const parsed = AnalyzeRequestSchema.parse({
      lat: -35.0,
      lng: -30.0,
      resolvedMeta: {
        city: 'Ciudad Falsa',
        neighborhood: 'Centro Falso',
        country: 'Argentina',
      },
    });
    expect('resolvedMeta' in parsed).toBe(false);

    const useCase = new AnalyzeZoneUseCase({
      repository,
      analyzer,
      weatherAdapter,
      geocodeAdapter,
      newsAdapter,
    });

    await expect(useCase.execute(parsed)).rejects.toBeInstanceOf(
      NonLandLocationError,
    );

    expect(geocodeAdapter.fetchZoneSignals).toHaveBeenCalledTimes(1);
    expect(newsAdapter.fetchByLocation).not.toHaveBeenCalled();
    expect(analyzeZoneSpy).not.toHaveBeenCalled();
  });

  it('redacts PII from news source titles before persisting to repository and returning to clients', async () => {
    const repository = new InMemoryHexagonRepository();
    const analyzer = new HeuristicZoneAnalyzer();
    const weatherAdapter = {
      fetchZoneSignals: vi.fn().mockResolvedValue({
        temperatureC: 25,
        precipitationMm: 0,
        windSpeedKmh: 10,
        weatherCode: 0,
        conditionLabel: 'Despejado',
        isAlert: false,
      }),
    };
    const geocodeAdapter = {
      fetchZoneSignals: vi.fn().mockResolvedValue({
        city: 'Buenos Aires',
        neighborhood: 'Balvanera',
        country: 'Argentina',
        isLand: true,
      }),
    };
    const newsAdapter = {
      fetchByLocation: vi.fn().mockResolvedValue([
        {
          title:
            'Choque de auto patente AB-123-CD en Av. Corrientes 1234 con testigo DNI 35.123.456',
          url: 'https://example.com/news/pii-1',
          source: 'Diario Urbano',
          publishedAt: new Date().toISOString(),
          category: 'infrastructure' as const,
        },
      ]),
    };

    const useCase = new AnalyzeZoneUseCase({
      repository,
      analyzer,
      weatherAdapter,
      geocodeAdapter,
      newsAdapter,
    });

    const result = await useCase.execute({ lat: -34.6037, lng: -58.3816 });
    const returnedTitle = result.record.sources[0]?.title ?? '';
    const stored = await repository.getByH3Index(result.record.h3Index);
    const storedTitle = stored?.sources[0]?.title ?? '';

    for (const title of [returnedTitle, storedTitle]) {
      expect(title).not.toContain('AB-123-CD');
      expect(title).not.toContain('1234');
      expect(title).not.toContain('35.123.456');
      expect(title).toContain('[vehículo]');
      expect(title).toContain('Av. Corrientes (zona)');
      expect(title).toContain('[documento]');
    }
  });

  it('compares neighbors using getManyByH3Indices and gracefully skips non-land neighbors', async () => {
    const repository = new InMemoryHexagonRepository();
    const getManySpy = vi.spyOn(repository, 'getManyByH3Indices');
    const center = latLngToH3(-26.1849, -58.1731);
    const neighborIds = getNeighborH3Cells(center);

    const cachedId = neighborIds[0];
    const cachedCenter = h3ToCenter(cachedId);
    await repository.save({
      h3Index: cachedId,
      lat: cachedCenter.lat,
      lng: cachedCenter.lng,
      city: 'Formosa',
      neighborhood: 'San Martín',
      country: 'Argentina',
      riskLevel: 'LOW',
      riskScore: 15,
      aiSummary: 'Sin alertas recientes.',
      preventiveAdvice: 'Mantener precaución habitual.',
      categories: { security: 0, weather: 0, infrastructure: 0 },
      recentEvents: [],
      sources: [],
      updatedAt: new Date().toISOString(),
    });

    const waterNeighborId = neighborIds[1];
    const mockAnalyzeZone = {
      execute: vi.fn().mockImplementation(async ({ lat, lng }: { lat: number; lng: number }) => {
        const cellId = latLngToH3(lat, lng);
        if (cellId === waterNeighborId) {
          throw new NonLandLocationError();
        }
        return {
          record: {
            h3Index: cellId,
            lat,
            lng,
            city: 'Formosa',
            neighborhood: 'Centro',
            country: 'Argentina',
            riskLevel: 'MODERATE' as const,
            riskScore: 42,
            aiSummary: 'Resumen',
            preventiveAdvice: 'Consejo',
            categories: { security: 1, weather: 0, infrastructure: 0 },
            recentEvents: [],
            sources: [],
            updatedAt: new Date().toISOString(),
          },
          cacheHit: false,
          latencyMs: 10,
          boundary: h3ToBoundary(cellId),
        };
      }),
    };

    const compareUseCase = new CompareNeighborsUseCase({
      repository,
      analyzeZoneUseCase: mockAnalyzeZone,
    });

    const result = await compareUseCase.execute({ h3Index: center });

    expect(getManySpy).toHaveBeenCalledTimes(1);
    expect(mockAnalyzeZone.execute).toHaveBeenCalledTimes(5);
    expect(result.neighbors).toHaveLength(6);
    expect(result.cachedCount).toBe(1);
    expect(result.analyzedCount).toBe(4);
    expect(
      result.neighbors.find((n) => n.h3Index === waterNeighborId)?.riskLevel,
    ).toBeUndefined();
    await expect(
      compareUseCase.execute({ h3Index: 'invalid-cell' }),
    ).rejects.toBeInstanceOf(RangeError);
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

  it('rejects citizen reports on water/non-land coordinates with NonLandLocationError', async () => {
    const repository = new InMemoryHexagonRepository();
    const saveSpy = vi.spyOn(repository, 'save');
    const analyzer = new HeuristicZoneAnalyzer();
    const analyzeReportSpy = vi.spyOn(analyzer, 'analyzeReport');
    const geocodeAdapter = {
      fetchZoneSignals: vi.fn().mockResolvedValue({
        city: 'Zona sin identificar',
        neighborhood: 'Área general',
        country: 'Desconocido',
        isLand: false,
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

    await expect(
      useCase.execute({
        lat: -35.0,
        lng: -30.0,
        description: 'Tormenta severa con fuerte oleaje reportada en la zona.',
      }),
    ).rejects.toBeInstanceOf(NonLandLocationError);

    expect(analyzeReportSpy).not.toHaveBeenCalled();
    expect(saveSpy).not.toHaveBeenCalled();
    expect(weatherAdapter.fetchZoneSignals).not.toHaveBeenCalled();
  });

  it('refreshes weather every 10 minutes on cached hexagons without re-running AI', async () => {
    const repository = new InMemoryHexagonRepository();
    const analyzer = new HeuristicZoneAnalyzer();
    const analyzeZoneSpy = vi.spyOn(analyzer, 'analyzeZone');
    const h3Index = latLngToH3(-26.1848, -58.1731);
    const elevenMinutesAgo = new Date(Date.now() - 11 * 60 * 1000).toISOString();

    await repository.save({
      h3Index,
      lat: -26.1848,
      lng: -58.1731,
      city: 'Formosa',
      neighborhood: 'San Martín',
      country: 'Argentina',
      riskLevel: 'LOW',
      riskScore: 20,
      aiSummary: 'Sin alertas recientes.',
      preventiveAdvice: 'Precaución habitual.',
      categories: { security: 0, weather: 0, infrastructure: 0 },
      recentEvents: [],
      sources: [],
      weather: {
        temperatureC: 29,
        precipitationMm: 0,
        windSpeedKmh: 10,
        weatherCode: 3,
        conditionLabel: 'Nublado',
        isAlert: false,
      },
      weatherUpdatedAt: elevenMinutesAgo,
      updatedAt: elevenMinutesAgo,
    });

    const weatherAdapter = {
      fetchZoneSignals: vi.fn().mockResolvedValue({
        temperatureC: 22,
        precipitationMm: 2.4,
        windSpeedKmh: 14,
        weatherCode: 61,
        conditionLabel: 'Lluvia leve',
        isAlert: false,
      }),
    };

    const useCase = new AnalyzeZoneUseCase({
      repository,
      analyzer,
      weatherAdapter,
      geocodeAdapter: {
        fetchZoneSignals: vi.fn(),
      },
      newsAdapter: {
        fetchByLocation: vi.fn().mockResolvedValue([]),
      },
    });

    const result = await useCase.execute({ lat: -26.1848, lng: -58.1731 });

    expect(result.cacheHit).toBe(true);
    expect(result.record.weather?.temperatureC).toBe(22);
    expect(result.record.weather?.conditionLabel).toBe('Lluvia leve');
    expect(weatherAdapter.fetchZoneSignals).toHaveBeenCalledTimes(1);
    expect(analyzeZoneSpy).not.toHaveBeenCalled();
  });

  it('keeps citizen reports persisted in recentEvents but ignores ones older than 30 minutes', async () => {
    const now = Date.now();
    const expiredReport = {
      date: '2026-12-14',
      type: 'weather' as const,
      description: 'Llovizna previa hace 45 minutos.',
      source: CITIZEN_REPORT_SOURCE,
      createdAt: new Date(now - 45 * 60 * 1000).toISOString(),
    };
    const activeReport = {
      date: '2026-12-14',
      type: 'weather' as const,
      description: 'Lluvia actual hace 10 minutos.',
      source: CITIZEN_REPORT_SOURCE,
      createdAt: new Date(now - 10 * 60 * 1000).toISOString(),
    };

    const filtered = filterActiveRecentEvents([expiredReport, activeReport], now);
    expect(filtered).toEqual([activeReport]);

    const repository = new InMemoryHexagonRepository();
    const analyzer = new HeuristicZoneAnalyzer();
    const analyzeZoneSpy = vi.spyOn(analyzer, 'analyzeZone');
    const h3Index = latLngToH3(-26.1848, -58.1731);
    const fortyMinutesAgo = new Date(now - 40 * 60 * 1000).toISOString();

    await repository.save({
      h3Index,
      lat: -26.1848,
      lng: -58.1731,
      city: 'Formosa',
      neighborhood: 'San Martín',
      country: 'Argentina',
      riskLevel: 'MODERATE',
      riskScore: 45,
      aiSummary: 'Reporte anterior.',
      preventiveAdvice: 'Precaución.',
      categories: { security: 0, weather: 1, infrastructure: 0 },
      recentEvents: [expiredReport],
      sources: [],
      updatedAt: fortyMinutesAgo,
    });

    const useCase = new AnalyzeZoneUseCase({
      repository,
      analyzer,
      weatherAdapter: { fetchZoneSignals: vi.fn().mockResolvedValue(undefined) },
      geocodeAdapter: {
        fetchZoneSignals: vi.fn().mockResolvedValue({
          city: 'Formosa',
          neighborhood: 'San Martín',
          country: 'Argentina',
          isLand: true,
        }),
      },
      newsAdapter: { fetchByLocation: vi.fn().mockResolvedValue([]) },
    });

    const result = await useCase.execute({ lat: -26.1848, lng: -58.1731 });
    expect(analyzeZoneSpy).toHaveBeenCalledWith(
      expect.objectContaining({ existingEvents: [] }),
    );
    expect(result.record.categories.weather).toBe(0);
    expect(result.record.recentEvents).toContainEqual(expiredReport);
  });

  it('uses empirical storm phrasing for WMO codes 96 and 99 instead of claiming hail fell', () => {
    expect(mapWmoCodeToWeather(96).label).toBe(
      'Tormenta eléctrica fuerte (posible caída de granizo)',
    );
    expect(mapWmoCodeToWeather(99).label).toBe(
      'Tormenta eléctrica severa (posible caída de granizo)',
    );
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

describe('Location search service and route (/api/locations/search)', () => {
  it('returns empty suggestions without calling fetch for short queries, coordinates, or Maps URLs', async () => {
    const mockFetch = vi.fn() as unknown as typeof fetch;

    expect(await searchLocationSuggestions('ab', mockFetch)).toEqual({
      suggestions: [],
    });
    expect(
      await searchLocationSuggestions('-26.1849, -58.1731', mockFetch),
    ).toEqual({ suggestions: [] });
    expect(
      await searchLocationSuggestions(
        'https://maps.app.goo.gl/abc123XYZ',
        mockFetch,
      ),
    ).toEqual({ suggestions: [] });
    expect(
      await searchLocationSuggestions(
        'https://maps.google.com/?q=-34.6037,-58.3816',
        mockFetch,
      ),
    ).toEqual({ suggestions: [] });

    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('filters water bodies, deduplicates labels, and caps results at 5 suggestions', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [
        {
          place_id: 1,
          lat: '-26.1849',
          lon: '-58.1731',
          category: 'boundary',
          type: 'administrative',
          address: {
            city: 'Formosa',
            state: 'Formosa',
            country: 'Argentina',
          },
        },
        {
          place_id: 2,
          lat: '-26.185',
          lon: '-58.174',
          category: 'place',
          type: 'city',
          address: {
            city: 'Formosa',
            state: 'Formosa',
            country: 'Argentina',
          },
        },
        {
          place_id: 3,
          lat: '-26.183',
          lon: '-58.156',
          category: 'waterway',
          type: 'river',
          address: {
            city: 'Formosa',
            state: 'Formosa',
            country: 'Argentina',
          },
        },
        {
          place_id: 4,
          lat: '-15.5372',
          lon: '-47.3342',
          category: 'place',
          type: 'city',
          address: {
            city: 'Formosa',
            state: 'Goiás',
            country: 'Brasil',
          },
        },
        {
          place_id: 5,
          lat: '-30.0',
          lon: '-50.0',
          category: 'natural',
          type: 'sea',
          address: {},
        },
      ],
    }) as unknown as typeof fetch;

    const result = await searchLocationSuggestions('Formosa', mockFetch);
    expect(result.suggestions).toHaveLength(2);
    expect(result.suggestions[0]).toMatchObject({
      id: '1',
      label: 'Formosa, Argentina',
      city: 'Formosa',
      neighborhood: 'Formosa',
      country: 'Argentina',
    });
    expect(result.suggestions[1]).toMatchObject({
      id: '4',
      label: 'Formosa, Goiás, Brasil',
      city: 'Formosa',
      country: 'Brasil',
    });
  });

  it('validates q param and returns Cache-Control header in GET /api/locations/search', async () => {
    const missingResponse = await locationSearchRouteGet(
      new Request('http://localhost/api/locations/search'),
    );
    expect(missingResponse.status).toBe(400);

    const shortResponse = await locationSearchRouteGet(
      new Request('http://localhost/api/locations/search?q=ab'),
    );
    expect(shortResponse.status).toBe(200);
    expect(shortResponse.headers.get('cache-control')).toBe(
      'public, max-age=300',
    );
    expect(await shortResponse.json()).toEqual({ suggestions: [] });
  });
});
