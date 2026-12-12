import type { AnalyzeRequest, RiskLevel } from '@/features/risk-analysis/types';

export interface DemoPreset {
  id: string;
  label: string;
  subtitle: string;
  lat: number;
  lng: number;
}

export const DEMO_PRESETS: readonly DemoPreset[] = [
  {
    id: 'formosa-centro',
    label: 'Formosa Centro',
    subtitle: 'Argentina',
    lat: -26.1849,
    lng: -58.1731,
  },
  {
    id: 'palermo-ba',
    label: 'Palermo, Buenos Aires',
    subtitle: 'Argentina',
    lat: -34.5889,
    lng: -58.4305,
  },
  {
    id: 'cdmx-centro',
    label: 'CDMX Centro',
    subtitle: 'México',
    lat: 19.4326,
    lng: -99.1332,
  },
] as const;

export interface RiskVisualConfig {
  level: RiskLevel;
  label: string;
  shortLabel: string;
  hex: string;
  fillOpacity: number;
  strokeWeight: number;
  badgeClass: string;
  textClass: string;
  borderClass: string;
  dotClass: string;
  ringBg: string;
}

const RISK_VISUAL_MAP: Record<RiskLevel, RiskVisualConfig> = {
  LOW: {
    level: 'LOW',
    label: 'Precaución Baja',
    shortLabel: 'Baja',
    hex: '#10B981',
    fillOpacity: 0.22,
    strokeWeight: 2.5,
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    textClass: 'text-emerald-400',
    borderClass: 'border-emerald-500/35',
    dotClass: 'bg-emerald-400',
    ringBg: 'rgba(16, 185, 129, 0.28)',
  },
  MODERATE: {
    level: 'MODERATE',
    label: 'Precaución Moderada',
    shortLabel: 'Moderada',
    hex: '#F59E0B',
    fillOpacity: 0.26,
    strokeWeight: 2.5,
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    textClass: 'text-amber-400',
    borderClass: 'border-amber-500/35',
    dotClass: 'bg-amber-400',
    ringBg: 'rgba(245, 158, 11, 0.30)',
  },
  HIGH: {
    level: 'HIGH',
    label: 'Alerta Alta',
    shortLabel: 'Alta',
    hex: '#F43F5E',
    fillOpacity: 0.32,
    strokeWeight: 3,
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
    textClass: 'text-rose-400',
    borderClass: 'border-rose-500/40',
    dotClass: 'bg-rose-400',
    ringBg: 'rgba(244, 63, 94, 0.34)',
  },
};

export function getRiskVisualConfig(level: RiskLevel): RiskVisualConfig {
  return RISK_VISUAL_MAP[level];
}

export type ReportableCategory = 'security' | 'weather' | 'infrastructure';

export interface CategoryMeta {
  key: ReportableCategory;
  label: string;
  dotClass: string;
  chipClass: string;
}

const CATEGORY_META_MAP: Record<ReportableCategory, CategoryMeta> = {
  security: {
    key: 'security',
    label: 'Seguridad',
    dotClass: 'bg-rose-400',
    chipClass: 'border-rose-500/30 bg-rose-500/10 text-rose-200',
  },
  weather: {
    key: 'weather',
    label: 'Clima',
    dotClass: 'bg-sky-400',
    chipClass: 'border-sky-500/30 bg-sky-500/10 text-sky-200',
  },
  infrastructure: {
    key: 'infrastructure',
    label: 'Infraestructura',
    dotClass: 'bg-amber-400',
    chipClass: 'border-amber-500/30 bg-amber-500/10 text-amber-200',
  },
};

export function getCategoryMeta(category: ReportableCategory): CategoryMeta {
  return CATEGORY_META_MAP[category];
}

export function formatCoordinates(lat: number, lng: number): string {
  const latHemisphere = lat >= 0 ? 'N' : 'S';
  const lngHemisphere = lng >= 0 ? 'E' : 'O';
  return `${Math.abs(lat).toFixed(4)}° ${latHemisphere}, ${Math.abs(lng).toFixed(4)}° ${lngHemisphere}`;
}

export function formatLatencyPill(
  cacheHit: boolean,
  latencyMs: number,
): { label: string; detail: string; isCached: boolean } {
  const rounded = Math.max(1, Math.round(latencyMs));
  if (cacheHit) {
    const detail = rounded < 100 ? `${rounded} ms · <100ms` : `${rounded} ms`;
    return {
      label: 'DynamoDB <100ms',
      detail,
      isCached: true,
    };
  }

  const detail =
    rounded >= 1000
      ? `${(Math.round(rounded / 100) / 10).toFixed(1)} s`
      : `${rounded} ms`;
  return {
    label: 'Bedrock IA',
    detail,
    isCached: false,
  };
}

export function formatLocationTitle(
  neighborhood: string,
  city: string,
  country: string,
): string {
  const parts: string[] = [];
  for (const raw of [neighborhood, city, country]) {
    const clean = raw.trim();
    if (
      clean.length > 0 &&
      !parts.some((existing) => existing.toLowerCase() === clean.toLowerCase())
    ) {
      parts.push(clean);
    }
  }
  return parts.length > 0 ? parts.join(', ') : 'Ubicación analizada';
}

export function isValidBoundary(
  boundary: ReadonlyArray<readonly [number, number]>,
): boolean {
  if (boundary.length < 3) {
    return false;
  }
  return boundary.every(
    ([lat, lng]) =>
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      lat >= -90 &&
      lat <= 90 &&
      lng >= -180 &&
      lng <= 180,
  );
}

const DIRECT_COORDS_REGEX =
  /^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/;

export function buildAnalyzePayload(rawInput: string): AnalyzeRequest {
  const trimmed = rawInput.trim();
  const match = DIRECT_COORDS_REGEX.exec(trimmed);
  if (match) {
    const lat = Number(match[1]);
    const lng = Number(match[2]);
    if (
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      lat >= -90 &&
      lat <= 90 &&
      lng >= -180 &&
      lng <= 180
    ) {
      return { lat, lng };
    }
  }
  return { input: trimmed };
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
