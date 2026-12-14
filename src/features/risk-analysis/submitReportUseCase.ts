import type { AiAnalyzer, HexagonRepository } from './ports';
import { scoreToRiskLevel } from './scoring';
import { NominatimAdapter } from './adapters/nominatimAdapter';
import { OpenMeteoAdapter } from './adapters/openMeteoAdapter';
import type { DataSourceAdapter, LocationMetadata } from './adapters/types';
import {
  CITIZEN_REPORT_SOURCE,
  countCategories,
  filterActiveRecentEvents,
  loadNeighborHexes,
  NonLandLocationError,
} from './analyzeZoneUseCase';
import { h3ToBoundary, latLngToH3 } from './h3Utils';
import {
  HexagonRiskRecordSchema,
  SubmitReportResponseSchema,
  type RecentEvent,
  type ReportRequest,
  type SubmitReportResponse,
  type WeatherSnapshot,
} from './types';

export interface SubmitReportDependencies {
  repository: HexagonRepository;
  analyzer: AiAnalyzer;
  weatherAdapter?: DataSourceAdapter<WeatherSnapshot | undefined>;
  geocodeAdapter?: DataSourceAdapter<LocationMetadata>;
}

export type SubmitReportResult = SubmitReportResponse;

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

    if (!locationMeta.isLand) {
      throw new NonLandLocationError();
    }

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
      return SubmitReportResponseSchema.parse({
        accepted: false,
        message:
          'El reporte no contiene señales relevantes de riesgo urbano o climático.',
        analysis,
        record: existing ?? undefined,
        cacheHit: Boolean(existing),
        latencyMs: Date.now() - startTime,
        boundary,
        neighbors,
      });
    }

    const nowIso = new Date().toISOString();
    const newEvent: RecentEvent = {
      date: nowIso.slice(0, 10),
      type: analysis.category,
      description: analysis.anonymizedSummary,
      source: CITIZEN_REPORT_SOURCE,
      createdAt: nowIso,
    };

    const allEvents = [newEvent, ...(existing?.recentEvents ?? [])].slice(0, 10);
    const activeEvents = filterActiveRecentEvents(allEvents);
    const categories = countCategories(activeEvents, existing?.sources ?? []);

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
      recentEvents: allEvents,
      sources: existing?.sources ?? [],
      weather,
      weatherUpdatedAt: existing?.weatherUpdatedAt ?? nowIso,
      updatedAt: nowIso,
    });

    await this.repository.save(record);
    const neighbors = await loadNeighborHexes(h3Index, this.repository);

    return SubmitReportResponseSchema.parse({
      accepted: true,
      message: 'Reporte anonimizado e incorporado al radar situacional.',
      analysis,
      record,
      cacheHit: false,
      latencyMs: Date.now() - startTime,
      boundary,
      neighbors,
    });
  }
}
