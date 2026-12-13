import { z } from 'zod';
import type { DataSourceAdapter, LocationMetadata } from './types';

export const WATER_BODY_TYPES = new Set([
  'waterway',
  'river',
  'stream',
  'canal',
  'water',
  'lake',
  'reservoir',
  'pond',
  'bay',
  'sea',
  'ocean',
  'strait',
  'estuary',
  'wetland',
  'reef',
  'coastline',
]);

export interface NominatimFeatureClassification {
  category?: string;
  class?: string;
  type?: string;
  addresstype?: string;
}

export function isWaterBodyFeature(
  feature: NominatimFeatureClassification,
): boolean {
  const fields = [
    feature.category,
    feature.class,
    feature.type,
    feature.addresstype,
  ];

  for (const field of fields) {
    if (field && WATER_BODY_TYPES.has(field.trim().toLowerCase())) {
      return true;
    }
  }

  return false;
}

const NominatimReverseResponseSchema = z.object({
  error: z.string().optional(),
  category: z.string().optional(),
  class: z.string().optional(),
  type: z.string().optional(),
  addresstype: z.string().optional(),
  address: z
    .object({
      city: z.string().optional(),
      town: z.string().optional(),
      village: z.string().optional(),
      municipality: z.string().optional(),
      state: z.string().optional(),
      state_district: z.string().optional(),
      county: z.string().optional(),
      road: z.string().optional(),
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
      if (
        parsed.data.error ||
        !addr ||
        !country ||
        isWaterBodyFeature(parsed.data)
      ) {
        return NON_LAND_LOCATION;
      }

      const hasLandReference = Boolean(
        addr.city ||
          addr.town ||
          addr.village ||
          addr.municipality ||
          addr.state ||
          addr.state_district ||
          addr.county ||
          addr.road,
      );
      if (!hasLandReference) {
        return NON_LAND_LOCATION;
      }

      const city =
        addr.city ??
        addr.town ??
        addr.village ??
        addr.municipality ??
        addr.county ??
        addr.state_district ??
        addr.state ??
        addr.road ??
        DEFAULT_LOCATION.city;

      const neighborhood =
        addr.neighbourhood ??
        addr.suburb ??
        addr.quarter ??
        addr.hamlet ??
        addr.city_district ??
        addr.road ??
        city;

      return { city, neighborhood, country, isLand: true };
    } catch {
      return DEFAULT_LOCATION;
    }
  }
}
