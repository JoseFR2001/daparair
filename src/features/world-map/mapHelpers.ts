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
    label: 'Formosa, Argentina',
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
  subtitle: string;
  shortLabel: string;
  hex: string;
  inkHex: string;
  surfaceHex: string;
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
    label: 'Da para ir',
    subtitle: 'Sin alertas públicas recientes',
    shortLabel: 'Baja',
    hex: '#0D9488',
    inkHex: '#0F766E',
    surfaceHex: '#ECFDF5',
    fillOpacity: 0.2,
    strokeWeight: 2.5,
    badgeClass: 'bg-[#ECFDF5] text-[#0F766E] border-[#0D9488]/30',
    textClass: 'text-[#0F766E]',
    borderClass: 'border-[#0D9488]/35',
    dotClass: 'bg-[#0D9488]',
    ringBg: 'rgba(13, 148, 136, 0.22)',
  },
  MODERATE: {
    level: 'MODERATE',
    label: 'Ir con cuidado',
    subtitle: 'Alertas o antecedentes recientes en la zona',
    shortLabel: 'Moderada',
    hex: '#D97706',
    inkHex: '#B45309',
    surfaceHex: '#FFFBEB',
    fillOpacity: 0.22,
    strokeWeight: 2.5,
    badgeClass: 'bg-[#FFFBEB] text-[#B45309] border-[#D97706]/35',
    textClass: 'text-[#B45309]',
    borderClass: 'border-[#D97706]/35',
    dotClass: 'bg-[#D97706]',
    ringBg: 'rgba(217, 119, 6, 0.24)',
  },
  HIGH: {
    level: 'HIGH',
    label: 'Mejor evitar',
    subtitle: 'Incidentes graves o alerta climática activa',
    shortLabel: 'Alta',
    hex: '#E11D48',
    inkHex: '#BE123C',
    surfaceHex: '#FFF1F2',
    fillOpacity: 0.24,
    strokeWeight: 3,
    badgeClass: 'bg-[#FFF1F2] text-[#BE123C] border-[#E11D48]/35',
    textClass: 'text-[#BE123C]',
    borderClass: 'border-[#E11D48]/35',
    dotClass: 'bg-[#E11D48]',
    ringBg: 'rgba(225, 29, 72, 0.26)',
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
    dotClass: 'bg-[#E11D48]',
    chipClass: 'border-[#E11D48]/25 bg-[#FFF1F2] text-[#BE123C]',
  },
  weather: {
    key: 'weather',
    label: 'Clima',
    dotClass: 'bg-[#1D4ED8]',
    chipClass: 'border-[#1D4ED8]/25 bg-[#EFF6FF] text-[#1E40AF]',
  },
  infrastructure: {
    key: 'infrastructure',
    label: 'Infraestructura',
    dotClass: 'bg-[#D97706]',
    chipClass: 'border-[#D97706]/25 bg-[#FFFBEB] text-[#B45309]',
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
    const detail = rounded < 100 ? `${rounded} ms` : `${rounded} ms`;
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

export interface NavigationLinks {
  googleMaps: string;
  uber: string;
  waze: string;
}

export function buildNavigationLinks(
  lat: number,
  lng: number,
  label: string,
): NavigationLinks {
  return {
    googleMaps: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
    uber: `https://m.uber.com/ul/?action=setPickup&pickup=my_location&dropoff[latitude]=${lat}&dropoff[longitude]=${lng}&dropoff[nickname]=${encodeURIComponent(label)}`,
    waze: `https://waze.com/ul?ll=${lat},${lng}&navigate=yes`,
  };
}

export function extractShareTargetRequest(search: string): AnalyzeRequest | null {
  if (!search) {
    return null;
  }

  const params = new URLSearchParams(search);
  const rawLat = params.get('lat');
  const rawLng = params.get('lng');

  if (rawLat !== null && rawLng !== null) {
    const lat = Number.parseFloat(rawLat);
    const lng = Number.parseFloat(rawLng);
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

  for (const key of ['url', 'text', 'q'] as const) {
    const value = params.get(key)?.trim();
    if (value) {
      return buildAnalyzePayload(value);
    }
  }

  return null;
}

export interface AnalysisSourceBadge {
  isCached: boolean;
  label: string;
  title: string;
}

export function formatAnalysisSourceBadge(
  cacheHit: boolean,
  latencyMs: number,
): AnalysisSourceBadge {
  const safeMs = Math.max(1, Math.round(latencyMs));
  const durationLabel =
    safeMs >= 1000 ? `${(safeMs / 1000).toFixed(1)} s` : `${safeMs} ms`;

  if (cacheHit) {
    return {
      isCached: true,
      label: `Índice H3 · ${durationLabel}`,
      title: `Lectura pre-indexada desde Amazon DynamoDB en ${durationLabel}`,
    };
  }

  return {
    isCached: false,
    label: `Bedrock IA · ${durationLabel}`,
    title: `Zona sintetizada en vivo con Amazon Bedrock en ${durationLabel}`,
  };
}
