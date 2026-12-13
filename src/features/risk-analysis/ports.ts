import type {
  BedrockAnalysisOutput,
  HexagonRiskRecord,
  RecentEvent,
  RiskLevel,
  SourceLink,
  WeatherSnapshot,
} from './types';

export interface RiskReader {
  getByH3Index(h3Index: string): Promise<HexagonRiskRecord | null>;
  getManyByH3Indices(
    h3Indices: string[],
  ): Promise<Map<string, HexagonRiskRecord>>;
}

export interface RiskWriter {
  save(record: HexagonRiskRecord): Promise<void>;
}

export interface HexagonRepository extends RiskReader, RiskWriter {}

export interface ZoneAnalysisInput {
  lat: number;
  lng: number;
  city: string;
  neighborhood: string;
  country: string;
  weather?: WeatherSnapshot;
  sources: SourceLink[];
  existingEvents: RecentEvent[];
}

export interface ZoneAnalysisOutput {
  riskLevel: RiskLevel;
  riskScore: number;
  aiSummary: string;
  preventiveAdvice: string;
  recentEvents: RecentEvent[];
}

export type ZoneAnalysisResult = ZoneAnalysisOutput;

export interface ReportAnalysisInput {
  lat: number;
  lng: number;
  city: string;
  neighborhood: string;
  description: string;
  preferredCategory?: 'security' | 'weather' | 'infrastructure';
}

export interface AiAnalyzer {
  analyzeZone(input: ZoneAnalysisInput): Promise<ZoneAnalysisOutput>;
  analyzeReport(input: ReportAnalysisInput): Promise<BedrockAnalysisOutput>;
}
