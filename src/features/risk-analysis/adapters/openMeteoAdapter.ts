import { z } from 'zod';
import {
  WeatherSnapshotSchema,
  type WeatherSnapshot,
} from '@/features/risk-analysis/types';
import type { DataSourceAdapter } from './types';

const OpenMeteoResponseSchema = z.object({
  current: z.object({
    temperature_2m: z.number(),
    precipitation: z.number(),
    wind_speed_10m: z.number(),
    weather_code: z.number(),
  }),
});

export interface WmoWeatherMapping {
  label: string;
  isSevereCode: boolean;
}

const WMO_WEATHER_MAP: Record<number, WmoWeatherMapping> = {
  0: { label: 'Despejado', isSevereCode: false },
  1: { label: 'Mayormente despejado', isSevereCode: false },
  2: { label: 'Parcialmente nublado', isSevereCode: false },
  3: { label: 'Nublado', isSevereCode: false },
  45: { label: 'Niebla', isSevereCode: false },
  48: { label: 'Niebla con escarcha', isSevereCode: true },
  51: { label: 'Llovizna leve', isSevereCode: false },
  53: { label: 'Llovizna moderada', isSevereCode: false },
  55: { label: 'Llovizna intensa', isSevereCode: false },
  56: { label: 'Llovizna helada leve', isSevereCode: false },
  57: { label: 'Llovizna helada intensa', isSevereCode: true },
  61: { label: 'Lluvia leve', isSevereCode: false },
  63: { label: 'Lluvia moderada', isSevereCode: false },
  65: { label: 'Lluvia intensa', isSevereCode: true },
  66: { label: 'Lluvia helada leve', isSevereCode: true },
  67: { label: 'Lluvia helada intensa', isSevereCode: true },
  71: { label: 'Nieve leve', isSevereCode: false },
  73: { label: 'Nieve moderada', isSevereCode: false },
  75: { label: 'Nieve intensa', isSevereCode: true },
  77: { label: 'Granizo fino', isSevereCode: true },
  80: { label: 'Chaparrones leves', isSevereCode: false },
  81: { label: 'Chaparrones moderados', isSevereCode: false },
  82: { label: 'Chaparrones intensos', isSevereCode: true },
  85: { label: 'Chaparrones de nieve leves', isSevereCode: false },
  86: { label: 'Chaparrones de nieve intensos', isSevereCode: true },
  95: { label: 'Tormenta eléctrica', isSevereCode: true },
  96: { label: 'Tormenta eléctrica fuerte (posible caída de granizo)', isSevereCode: true },
  99: { label: 'Tormenta eléctrica severa (posible caída de granizo)', isSevereCode: true },
};

export function mapWmoCodeToWeather(code: number): WmoWeatherMapping {
  return (
    WMO_WEATHER_MAP[code] ?? {
      label: 'Condición climática variable',
      isSevereCode: code >= 95,
    }
  );
}

export class OpenMeteoAdapter implements DataSourceAdapter<WeatherSnapshot | undefined> {
  constructor(private readonly fetchImpl: typeof fetch = fetch) {}

  async fetchZoneSignals(lat: number, lng: number): Promise<WeatherSnapshot | undefined> {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(String(lat))}` +
      `&longitude=${encodeURIComponent(String(lng))}` +
      '&current=temperature_2m,precipitation,wind_speed_10m,weather_code&timezone=auto';

    try {
      const response = await this.fetchImpl(url, {
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) {
        return undefined;
      }

      const payload: unknown = await response.json();
      const parsed = OpenMeteoResponseSchema.safeParse(payload);
      if (!parsed.success) {
        return undefined;
      }

      const { temperature_2m, precipitation, wind_speed_10m, weather_code } =
        parsed.data.current;
      const mapped = mapWmoCodeToWeather(weather_code);
      const isExtremeHeat = temperature_2m >= 38;
      const isAlert =
        mapped.isSevereCode ||
        precipitation >= 10 ||
        wind_speed_10m >= 50 ||
        isExtremeHeat;
      const conditionLabel = isExtremeHeat
        ? `${mapped.label} · Calor extremo`
        : mapped.label;

      return WeatherSnapshotSchema.parse({
        temperatureC: temperature_2m,
        precipitationMm: precipitation,
        windSpeedKmh: wind_speed_10m,
        weatherCode: weather_code,
        conditionLabel,
        isAlert,
      });
    } catch {
      return undefined;
    }
  }
}
