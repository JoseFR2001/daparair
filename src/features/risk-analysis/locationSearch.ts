import { z } from 'zod';
import { isWaterBodyFeature } from './adapters/nominatimAdapter';
import {
  isAllowedShortMapsUrl,
  parseCoordinatesOrMapsUrl,
} from './locationParser';
import {
  LocationSearchResponseSchema,
  LocationSuggestionSchema,
  type LocationSearchResponse,
  type LocationSuggestion,
} from './types';

export const LocationSearchQuerySchema = z.string().trim().min(3).max(120);

const NominatimSearchItemSchema = z.object({
  place_id: z.union([z.number(), z.string()]).optional(),
  lat: z.string(),
  lon: z.string(),
  name: z.string().optional(),
  display_name: z.string().optional(),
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
      county: z.string().optional(),
      state_district: z.string().optional(),
      state: z.string().optional(),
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

const NominatimSearchListSchema = z.array(NominatimSearchItemSchema);

function normalizeText(value: string): string {
  return value.trim().toLowerCase();
}

function buildSuggestionLabel(parts: Array<string | undefined>): string {
  const seen = new Set<string>();
  const uniqueParts: string[] = [];

  for (const part of parts) {
    const trimmed = part?.trim();
    if (!trimmed) {
      continue;
    }
    const key = normalizeText(trimmed);
    if (!seen.has(key)) {
      seen.add(key);
      uniqueParts.push(trimmed);
    }
  }

  return uniqueParts.join(', ');
}

export async function searchLocationSuggestions(
  rawQuery: string,
  fetchImpl: typeof fetch = fetch,
): Promise<LocationSearchResponse> {
  const parsedQuery = LocationSearchQuerySchema.safeParse(rawQuery);
  if (!parsedQuery.success) {
    return { suggestions: [] };
  }

  const query = parsedQuery.data;
  if (parseCoordinatesOrMapsUrl(query) || isAllowedShortMapsUrl(query)) {
    return { suggestions: [] };
  }

  const url =
    'https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=6' +
    `&q=${encodeURIComponent(query)}`;

  try {
    const response = await fetchImpl(url, {
      headers: {
        'User-Agent': 'DaParaIr-SituationalRadar/1.0',
        'Accept-Language': 'es',
      },
      signal: AbortSignal.timeout(4000),
    });

    if (!response.ok) {
      return { suggestions: [] };
    }

    const payload: unknown = await response.json();
    const parsedItems = NominatimSearchListSchema.safeParse(payload);
    if (!parsedItems.success) {
      return { suggestions: [] };
    }

    const suggestions: LocationSuggestion[] = [];
    const seenLabels = new Set<string>();

    for (const item of parsedItems.data) {
      if (suggestions.length >= 5) {
        break;
      }

      if (isWaterBodyFeature(item)) {
        continue;
      }

      const addr = item.address;
      const country = addr?.country?.trim();
      if (!addr || !country) {
        continue;
      }

      const lat = Number.parseFloat(item.lat);
      const lng = Number.parseFloat(item.lon);
      if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        lat < -90 ||
        lat > 90 ||
        lng < -180 ||
        lng > 180
      ) {
        continue;
      }

      const city =
        addr.city ??
        addr.town ??
        addr.village ??
        addr.municipality ??
        addr.county ??
        addr.state_district ??
        addr.state ??
        item.name ??
        country;

      const neighborhood =
        addr.neighbourhood ??
        addr.suburb ??
        addr.quarter ??
        addr.hamlet ??
        addr.city_district ??
        addr.road ??
        city;

      const label = buildSuggestionLabel([
        neighborhood,
        city,
        addr.state,
        country,
      ]);

      const normalizedLabel = normalizeText(label);
      if (!normalizedLabel || seenLabels.has(normalizedLabel)) {
        continue;
      }

      const id =
        item.place_id !== undefined
          ? String(item.place_id)
          : `${lat.toFixed(5)},${lng.toFixed(5)}`;

      const candidate = LocationSuggestionSchema.safeParse({
        id,
        label,
        city,
        neighborhood,
        country,
        lat,
        lng,
      });

      if (candidate.success) {
        seenLabels.add(normalizedLabel);
        suggestions.push(candidate.data);
      }
    }

    return LocationSearchResponseSchema.parse({ suggestions });
  } catch {
    return { suggestions: [] };
  }
}
