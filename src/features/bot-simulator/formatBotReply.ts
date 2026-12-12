import type {
  AnalyzeResponse,
  RiskLevel,
  WeatherSnapshot,
} from '@/features/risk-analysis/types';

export interface FormattedBotReply {
  riskLevel: RiskLevel;
  semaphoreBadge: string;
  locationTitle: string;
  aiSummary: string;
  preventiveAdvice: string;
  weatherLine: string | null;
  sourceBadge: string;
  latencyLabel: string;
  cacheHit: boolean;
  riskScore: number;
  coordinatesLabel: string;
}

const SEMAPHORE_LABELS: Record<RiskLevel, string> = {
  LOW: '🟢 Precaución Baja',
  MODERATE: '🟡 Precaución Moderada',
  HIGH: '🔴 Alerta Alta',
};

export function formatSemaphoreBadge(riskLevel: RiskLevel): string {
  return SEMAPHORE_LABELS[riskLevel];
}

export function formatSourceBadge(
  cacheHit: boolean,
  latencyMs: number,
): string {
  if (cacheHit) {
    if (latencyMs < 100) {
      return '< 100ms DynamoDB';
    }
    return `${Math.round(latencyMs)}ms DynamoDB`;
  }
  return 'Bedrock IA';
}

export function formatWeatherLine(
  weather?: WeatherSnapshot,
): string | null {
  if (!weather) {
    return null;
  }

  const temp = `${Math.round(weather.temperatureC)}°C`;
  const wind = `Viento ${Math.round(weather.windSpeedKmh)} km/h`;
  const parts = [`Clima: ${temp}`, weather.conditionLabel, wind];

  if (weather.precipitationMm > 0) {
    parts.push(`Lluvia ${weather.precipitationMm.toFixed(1)} mm`);
  }

  if (weather.isAlert) {
    parts.push('Alerta meteorológica');
  }

  return parts.join(' · ');
}

function formatLocationTitle(
  neighborhood: string,
  city: string,
  country: string,
): string {
  const cleanNeighborhood = neighborhood.trim();
  const cleanCity = city.trim();
  const cleanCountry = country.trim();

  if (
    cleanNeighborhood &&
    cleanCity &&
    cleanNeighborhood.toLowerCase() !== cleanCity.toLowerCase()
  ) {
    return `${cleanNeighborhood}, ${cleanCity}`;
  }

  if (cleanCity && cleanCountry) {
    return `${cleanCity}, ${cleanCountry}`;
  }

  return cleanCity || cleanNeighborhood || cleanCountry || 'Ubicación analizada';
}

export function formatBotReply(response: AnalyzeResponse): FormattedBotReply {
  const { record, cacheHit, latencyMs } = response;
  const roundedLatency = Math.max(0, Math.round(latencyMs));

  return {
    riskLevel: record.riskLevel,
    semaphoreBadge: formatSemaphoreBadge(record.riskLevel),
    locationTitle: formatLocationTitle(
      record.neighborhood,
      record.city,
      record.country,
    ),
    aiSummary: record.aiSummary,
    preventiveAdvice: record.preventiveAdvice,
    weatherLine: formatWeatherLine(record.weather),
    sourceBadge: formatSourceBadge(cacheHit, latencyMs),
    latencyLabel: `${roundedLatency} ms`,
    cacheHit,
    riskScore: Math.round(record.riskScore),
    coordinatesLabel: `${record.lat.toFixed(4)}, ${record.lng.toFixed(4)}`,
  };
}
