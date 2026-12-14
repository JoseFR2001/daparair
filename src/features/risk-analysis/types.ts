import { z } from 'zod';

export const RiskLevelSchema = z.enum(['LOW', 'MODERATE', 'HIGH']);
export type RiskLevel = z.infer<typeof RiskLevelSchema>;

export const EventCategorySchema = z.enum([
  'security',
  'weather',
  'infrastructure',
  'irrelevant',
]);
export type EventCategory = z.infer<typeof EventCategorySchema>;

export const HttpUrlSchema = z
  .string()
  .url()
  .refine((u) => /^https?:\/\//i.test(u), 'Only http/https URLs are allowed');

export const RecentEventSchema = z.object({
  date: z.string(),
  type: z.enum(['security', 'weather', 'infrastructure']),
  description: z.string(),
  source: z.string(),
  url: HttpUrlSchema.optional(),
  createdAt: z.string().optional(),
});
export type RecentEvent = z.infer<typeof RecentEventSchema>;

export const SourceLinkSchema = z.object({
  title: z.string(),
  url: HttpUrlSchema,
  source: z.string(),
  publishedAt: z.string().optional(),
  category: z.enum(['security', 'weather', 'infrastructure']),
});
export type SourceLink = z.infer<typeof SourceLinkSchema>;

export const WeatherSnapshotSchema = z.object({
  temperatureC: z.number(),
  precipitationMm: z.number(),
  windSpeedKmh: z.number(),
  weatherCode: z.number(),
  conditionLabel: z.string(),
  isAlert: z.boolean(),
});
export type WeatherSnapshot = z.infer<typeof WeatherSnapshotSchema>;

export const CategoriesCountSchema = z.object({
  security: z.number().int().nonnegative(),
  weather: z.number().int().nonnegative(),
  infrastructure: z.number().int().nonnegative(),
});
export type CategoriesCount = z.infer<typeof CategoriesCountSchema>;

export const HexagonRiskRecordSchema = z.object({
  h3Index: z.string().min(1),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  city: z.string(),
  neighborhood: z.string(),
  country: z.string(),
  riskLevel: RiskLevelSchema,
  riskScore: z.number().min(0).max(100),
  aiSummary: z.string(),
  preventiveAdvice: z.string(),
  categories: CategoriesCountSchema,
  recentEvents: z.array(RecentEventSchema),
  sources: z.array(SourceLinkSchema),
  weather: WeatherSnapshotSchema.optional(),
  weatherUpdatedAt: z.string().optional(),
  updatedAt: z.string(),
});
export type HexagonRiskRecord = z.infer<typeof HexagonRiskRecordSchema>;

export const AnalyzeRequestSchema = z.object({
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  input: z.string().trim().min(1).max(500).optional(),
  forceRefresh: z.boolean().optional(),
});
export type AnalyzeRequest = z.infer<typeof AnalyzeRequestSchema>;

export const NeighborHexSchema = z.object({
  h3Index: z.string(),
  lat: z.number(),
  lng: z.number(),
  boundary: z.array(z.tuple([z.number(), z.number()])),
  riskLevel: RiskLevelSchema.optional(),
  riskScore: z.number().min(0).max(100).optional(),
  neighborhood: z.string().optional(),
});
export type NeighborHex = z.infer<typeof NeighborHexSchema>;

export const AnalyzeResponseSchema = z.object({
  record: HexagonRiskRecordSchema,
  cacheHit: z.boolean(),
  latencyMs: z.number().nonnegative(),
  boundary: z.array(z.tuple([z.number(), z.number()])),
  neighbors: z.array(NeighborHexSchema).optional(),
});
export type AnalyzeResponse = z.infer<typeof AnalyzeResponseSchema>;

export const ReportRequestSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  description: z.string().trim().min(8).max(1000),
  category: z.enum(['security', 'weather', 'infrastructure']).optional(),
});
export type ReportRequest = z.infer<typeof ReportRequestSchema>;

export const BedrockAnalysisOutputSchema = z.object({
  isRelevant: z.boolean(),
  category: EventCategorySchema,
  severity: z.number().min(1).max(10),
  extractedLocation: z.string(),
  anonymizedSummary: z.string(),
  preventiveAdvice: z.string(),
});
export type BedrockAnalysisOutput = z.infer<typeof BedrockAnalysisOutputSchema>;

export const SubmitReportResponseSchema = z.object({
  accepted: z.boolean(),
  message: z.string(),
  analysis: BedrockAnalysisOutputSchema,
  record: HexagonRiskRecordSchema.optional(),
  cacheHit: z.boolean(),
  latencyMs: z.number().nonnegative(),
  boundary: z.array(z.tuple([z.number(), z.number()])),
  neighbors: z.array(NeighborHexSchema).optional(),
});
export type SubmitReportResponse = z.infer<typeof SubmitReportResponseSchema>;

export const CompareNeighborsRequestSchema = z.object({
  h3Index: z.string().trim().min(1),
});
export type CompareNeighborsRequest = z.infer<
  typeof CompareNeighborsRequestSchema
>;

export const CompareNeighborsResponseSchema = z.object({
  neighbors: z.array(NeighborHexSchema),
  analyzedCount: z.number().int().nonnegative(),
  cachedCount: z.number().int().nonnegative(),
});
export type CompareNeighborsResponse = z.infer<
  typeof CompareNeighborsResponseSchema
>;

export const LocationSuggestionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  city: z.string().min(1),
  neighborhood: z.string().min(1),
  country: z.string().min(1),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});
export type LocationSuggestion = z.infer<typeof LocationSuggestionSchema>;

export const LocationSearchResponseSchema = z.object({
  suggestions: z.array(LocationSuggestionSchema).max(5),
});
export type LocationSearchResponse = z.infer<
  typeof LocationSearchResponseSchema
>;
