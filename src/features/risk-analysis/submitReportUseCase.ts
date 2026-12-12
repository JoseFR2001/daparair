import type { AiAnalyzer, HexagonRepository } from './ports';
import { scoreToRiskLevel } from './scoring';
import { NominatimAdapter } from './adapters/nominatimAdapter';
import { OpenMeteoAdapter } from './adapters/openMeteoAdapter';
import type { DataSourceAdapter, LocationMetadata } from './adapters/types';
import { loadNeighborHexes } from './analyzeZoneUseCase';
import { h3ToBoundary, latLngToH3 } from './h3Utils';
import {
  HexagonRiskRecordSchema,
  type BedrockAnalysisOutput,
  type HexagonRiskRecord,
  type NeighborHex,
  type RecentEvent,
  type ReportRequest,
  type WeatherSnapshot,
} from './types';

export interface SubmitReportDependencies {
  repository: HexagonRepository;
  analyzer: AiAnalyzer;
  weatherAdapter?: DataSourceAdapter<WeatherSnapshot | undefined>;
  geocodeAdapter?: DataSourceAdapter<LocationMetadata>;
}

export interface SubmitReportResult {
  accepted: boolean;
  message: string;
  analysis: BedrockAnalysisOutput;
  record?: HexagonRiskRecord;
  cacheHit: boolean;
  latencyMs: number;
  boundary: Array<[number, number]>;
  neighbors?: NeighborHex[];
}

export class SubmitReportUseCase {
  private readonly repository: HexagonRepository;
  private readonly analyzer: AiAnalyzer;
  private readonly weatherAdapter: DataSourceAdapter<WeatherSnapshot | undefined>;
  private readonly geocodeAdapter: DataSourceAdapter<LocationMetadata>;

  constructor(deps: SubmitReportDependencies) {
    this.repository = deps.repository;
    this.analyzer = deps.analyzer;
    this.weatherAdapter = deps.weatherAdapter ?? new OpenMeteoAdapter();
    this.geocodeAdapter = deps.geocodeAdapter ?? new NominatimAdapter();
  }

  async execute(request: ReportRequest): Promise<SubmitReportResult> {
    const startTime = Date.now();
    const h3Index = latLngToH3(request.lat, request.lng);
    const boundary = h3ToBoundary(h3Index);

    const existing = await this.repository.getByH3Index(h3Index);
    const locationMeta: LocationMetadata = existing
      ? {
          city: existing.city,
          neighborhood: existing.neighborhood,
          country: existing.country,
          isLand: true,
        }
      : await this.geocodeAdapter.fetchZoneSignals(request.lat, request.lng);

    const weather =
      existing?.weather ??
      (await this.weatherAdapter.fetchZoneSignals(request.lat, request.lng));

    const analysis = await this.analyzer.analyzeReport({
      lat: request.lat,
      lng: request.lng,
      city: locationMeta.city,
      neighborhood: locationMeta.neighborhood,
      description: request.description,
      preferredCategory: request.category,
    });

    if (!analysis.isRelevant || analysis.category === 'irrelevant') {
      const neighbors = await loadNeighborHexes(h3Index, this.repository);
      return {
        accepted: false,
        message:
          'El reporte no contiene señales relevantes de riesgo urbano o climático.',
        analysis,
        record: existing ?? undefined,
        cacheHit: Boolean(existing),
        latencyMs: Date.now() - startTime,
        boundary,
        neighbors,
      };
    }

    const newEvent: RecentEvent = {
      date: new Date().toISOString().slice(0, 10),
      type: analysis.category,
      description: analysis.anonymizedSummary,
      source: 'Reporte ciudadano',
    };

    const categories = {
      security: existing?.categories.security ?? 0,
      weather: existing?.categories.weather ?? 0,
      infrastructure: existing?.categories.infrastructure ?? 0,
    };
    categories[analysis.category] += 1;

    const baseScore = existing?.riskScore ?? 20;
    const reportImpact = analysis.severity * 9;
    const updatedScore = Math.min(
      100,
      Math.max(0, Math.round(Math.max(baseScore + 8, reportImpact))),
    );
    const updatedRiskLevel = scoreToRiskLevel(updatedScore);

    const record = HexagonRiskRecordSchema.parse({
      h3Index,
      lat: request.lat,
      lng: request.lng,
      city: locationMeta.city,
      neighborhood: locationMeta.neighborhood,
      country: locationMeta.country,
      riskLevel: updatedRiskLevel,
      riskScore: updatedScore,
      aiSummary: `Actualización por reporte ciudadano en ${analysis.extractedLocation}: ${analysis.anonymizedSummary}`,
      preventiveAdvice: analysis.preventiveAdvice,
      categories,
      recentEvents: [newEvent, ...(existing?.recentEvents ?? [])].slice(0, 10),
      sources: existing?.sources ?? [],
      weather,
      updatedAt: new Date().toISOString(),
    });

    await this.repository.save(record);
    const neighbors = await loadNeighborHexes(h3Index, this.repository);

    return {
      accepted: true,
      message: 'Reporte anonimizado e incorporado al radar situacional.',
      analysis,
      record,
      cacheHit: false,
      latencyMs: Date.now() - startTime,
      boundary,
      neighbors,
    };
  }
}
