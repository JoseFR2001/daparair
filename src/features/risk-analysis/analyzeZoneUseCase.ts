import type { AiAnalyzer, HexagonRepository, RiskReader } from './ports';
import {
  GoogleNewsRssAdapter,
  type NewsSourceAdapter,
} from './adapters/googleNewsRssAdapter';
import { NominatimAdapter } from './adapters/nominatimAdapter';
import { OpenMeteoAdapter } from './adapters/openMeteoAdapter';
import type { DataSourceAdapter, LocationMetadata } from './adapters/types';
import {
  getNeighborH3Cells,
  h3ToBoundary,
  h3ToCenter,
  latLngToH3,
} from './h3Utils';
import {
  LocationResolutionError,
  resolveLocationInput,
} from './locationParser';
import { sanitizePiiText } from './pii';
import {
  AnalyzeResponseSchema,
  HexagonRiskRecordSchema,
  type AnalyzeRequest,
  type AnalyzeResponse,
  type CategoriesCount,
  type NeighborHex,
  type RecentEvent,
  type SourceLink,
  type WeatherSnapshot,
} from './types';

const DEFAULT_CACHE_TTL_MS = 30 * 60 * 1000;

export class NonLandLocationError extends Error {
  constructor(
    message = 'Esa ubicación está sobre agua (océano, río o lago) o sin cobertura terrestre. Tocá sobre tierra firme o elegí un lugar.',
  ) {
    super(message);
    this.name = 'NonLandLocationError';
  }
}

export interface AnalyzeZoneDependencies {
  repository: HexagonRepository;
  analyzer: AiAnalyzer;
  weatherAdapter?: DataSourceAdapter<WeatherSnapshot | undefined>;
  geocodeAdapter?: DataSourceAdapter<LocationMetadata>;
  newsAdapter?: NewsSourceAdapter;
  cacheTtlMs?: number;
  fetchImpl?: typeof fetch;
}

export async function loadNeighborHexes(
  h3Index: string,
  repository: RiskReader,
): Promise<NeighborHex[]> {
  const neighborIds = getNeighborH3Cells(h3Index);
  const cachedRecords = await repository.getManyByH3Indices(neighborIds);

  return neighborIds.map((id) => {
    const center = h3ToCenter(id);
    const boundary = h3ToBoundary(id);
    const cached = cachedRecords.get(id);

    if (!cached) {
      return {
        h3Index: id,
        lat: center.lat,
        lng: center.lng,
        boundary,
      };
    }

    return {
      h3Index: id,
      lat: center.lat,
      lng: center.lng,
      boundary,
      riskLevel: cached.riskLevel,
      riskScore: cached.riskScore,
      neighborhood: cached.neighborhood || cached.city,
    };
  });
}

function countCategories(
  events: RecentEvent[],
  sources: SourceLink[],
): CategoriesCount {
  const counts: CategoriesCount = {
    security: 0,
    weather: 0,
    infrastructure: 0,
  };

  const seenUrls = new Set<string>();

  for (const event of events) {
    counts[event.type] += 1;
    if (event.url) {
      seenUrls.add(event.url);
    }
  }

  for (const source of sources) {
    if (!seenUrls.has(source.url)) {
      counts[source.category] += 1;
    }
  }

  return counts;
}

export class AnalyzeZoneUseCase {
  private readonly repository: HexagonRepository;
  private readonly analyzer: AiAnalyzer;
  private readonly weatherAdapter: DataSourceAdapter<WeatherSnapshot | undefined>;
  private readonly geocodeAdapter: DataSourceAdapter<LocationMetadata>;
  private readonly newsAdapter: NewsSourceAdapter;
  private readonly cacheTtlMs: number;
  private readonly fetchImpl: typeof fetch;

  constructor(deps: AnalyzeZoneDependencies) {
    this.repository = deps.repository;
    this.analyzer = deps.analyzer;
    this.fetchImpl = deps.fetchImpl ?? fetch;
    this.weatherAdapter =
      deps.weatherAdapter ?? new OpenMeteoAdapter(this.fetchImpl);
    this.geocodeAdapter =
      deps.geocodeAdapter ?? new NominatimAdapter(this.fetchImpl);
    this.newsAdapter =
      deps.newsAdapter ?? new GoogleNewsRssAdapter(this.fetchImpl);
    this.cacheTtlMs = deps.cacheTtlMs ?? DEFAULT_CACHE_TTL_MS;
  }

  async execute(request: AnalyzeRequest): Promise<AnalyzeResponse> {
    const startTime = Date.now();
    const { lat, lng } = await this.resolveCoordinates(request);

    const h3Index = latLngToH3(lat, lng);
    const boundary = h3ToBoundary(h3Index);

    const existing = await this.repository.getByH3Index(h3Index);
    if (existing && !request.forceRefresh) {
      const updatedMs = Date.parse(existing.updatedAt);
      if (Number.isFinite(updatedMs) && Date.now() - updatedMs < this.cacheTtlMs) {
        const neighbors = await loadNeighborHexes(h3Index, this.repository);
        return AnalyzeResponseSchema.parse({
          record: existing,
          cacheHit: true,
          latencyMs: Date.now() - startTime,
          boundary,
          neighbors,
        });
      }
    }

    const [weather, locationMeta] = await Promise.all([
      this.weatherAdapter.fetchZoneSignals(lat, lng),
      this.geocodeAdapter.fetchZoneSignals(lat, lng),
    ]);

    if (!locationMeta.isLand) {
      throw new NonLandLocationError();
    }

    const rawSources = await this.newsAdapter.fetchByLocation(
      locationMeta.city,
      locationMeta.neighborhood,
      locationMeta.country,
    );
    const sources = rawSources.map((source) => ({
      ...source,
      title: sanitizePiiText(source.title),
    }));

    const analysis = await this.analyzer.analyzeZone({
      lat,
      lng,
      city: locationMeta.city,
      neighborhood: locationMeta.neighborhood,
      country: locationMeta.country,
      weather,
      sources,
      existingEvents: existing?.recentEvents ?? [],
    });

    const categories = countCategories(analysis.recentEvents, sources);

    const record = HexagonRiskRecordSchema.parse({
      h3Index,
      lat,
      lng,
      city: locationMeta.city,
      neighborhood: locationMeta.neighborhood,
      country: locationMeta.country,
      riskLevel: analysis.riskLevel,
      riskScore: analysis.riskScore,
      aiSummary: analysis.aiSummary,
      preventiveAdvice: analysis.preventiveAdvice,
      categories,
      recentEvents: analysis.recentEvents,
      sources,
      weather,
      updatedAt: new Date().toISOString(),
    });

    await this.repository.save(record);
    const neighbors = await loadNeighborHexes(h3Index, this.repository);

    return AnalyzeResponseSchema.parse({
      record,
      cacheHit: false,
      latencyMs: Date.now() - startTime,
      boundary,
      neighbors,
    });
  }

  private async resolveCoordinates(
    request: AnalyzeRequest,
  ): Promise<{ lat: number; lng: number }> {
    if (request.lat !== undefined && request.lng !== undefined) {
      return { lat: request.lat, lng: request.lng };
    }

    if (request.input) {
      const resolved = await resolveLocationInput(request.input, this.fetchImpl);
      return { lat: resolved.lat, lng: resolved.lng };
    }

    throw new LocationResolutionError(
      'Debe proporcionar coordenadas (lat y lng) o un texto/enlace de ubicación.',
    );
  }
}
