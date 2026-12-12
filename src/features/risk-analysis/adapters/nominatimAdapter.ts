import { z } from 'zod';
import type { DataSourceAdapter, LocationMetadata } from './types';

const NominatimReverseResponseSchema = z.object({
  error: z.string().optional(),
  address: z
    .object({
      city: z.string().optional(),
      town: z.string().optional(),
      village: z.string().optional(),
      municipality: z.string().optional(),
      state: z.string().optional(),
      neighbourhood: z.string().optional(),
      suburb: z.string().optional(),
      quarter: z.string().optional(),
      hamlet: z.string().optional(),
      city_district: z.string().optional(),
      country: z.string().optional(),
    })
    .optional(),
});

const DEFAULT_LOCATION: LocationMetadata = {
  city: 'Zona sin identificar',
  neighborhood: 'Área general',
  country: 'Desconocido',
  isLand: true,
};

const NON_LAND_LOCATION: LocationMetadata = {
  city: 'Zona sin identificar',
  neighborhood: 'Área general',
  country: 'Desconocido',
  isLand: false,
};

export class NominatimAdapter implements DataSourceAdapter<LocationMetadata> {
  constructor(private readonly fetchImpl: typeof fetch = fetch) {}

  async fetchZoneSignals(lat: number, lng: number): Promise<LocationMetadata> {
    const url =
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(String(lat))}` +
      `&lon=${encodeURIComponent(String(lng))}&zoom=16&addressdetails=1`;

    try {
      const response = await this.fetchImpl(url, {
        headers: {
          'User-Agent': 'DaParaIr-SituationalRadar/1.0',
          'Accept-Language': 'es',
        },
        signal: AbortSignal.timeout(5000),
      });

      if (!response.ok) {
        return DEFAULT_LOCATION;
      }

      const payload: unknown = await response.json();
      const parsed = NominatimReverseResponseSchema.safeParse(payload);
      if (!parsed.success) {
        return DEFAULT_LOCATION;
      }

      const addr = parsed.data.address;
      const country = addr?.country;
      if (parsed.data.error || !addr || !country) {
        return NON_LAND_LOCATION;
      }

      const city =
        addr.city ??
        addr.town ??
        addr.village ??
        addr.municipality ??
        addr.state ??
        DEFAULT_LOCATION.city;

      const neighborhood =
        addr.neighbourhood ??
        addr.suburb ??
        addr.quarter ??
        addr.hamlet ??
        addr.city_district ??
        city;

      return { city, neighborhood, country, isLand: true };
    } catch {
      return DEFAULT_LOCATION;
    }
  }
}
