import { z } from 'zod';

export interface ParsedCoordinates {
  lat: number;
  lng: number;
  source: 'coordinates' | 'google-maps-url' | 'geocoding';
}

export class LocationResolutionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LocationResolutionError';
  }
}

const NominatimSearchResultSchema = z.array(
  z.object({
    lat: z.string(),
    lon: z.string(),
  }),
);

function isValidCoordinatePair(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

function buildResult(
  latStr: string,
  lngStr: string,
  source: ParsedCoordinates['source'],
): ParsedCoordinates | null {
  const lat = Number.parseFloat(latStr);
  const lng = Number.parseFloat(lngStr);
  if (!isValidCoordinatePair(lat, lng)) {
    return null;
  }
  return { lat, lng, source };
}

export function parseCoordinatesOrMapsUrl(rawInput: string): ParsedCoordinates | null {
  const input = rawInput.trim();
  if (!input) {
    return null;
  }

  const directCoordMatch = input.match(
    /^\(?\s*(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*\)?$/,
  );
  if (directCoordMatch) {
    return buildResult(directCoordMatch[1], directCoordMatch[2], 'coordinates');
  }

  const bangPatternMatch = input.match(/!3d(-?\d{1,2}(?:\.\d+)?)!4d(-?\d{1,3}(?:\.\d+)?)/);
  if (bangPatternMatch) {
    return buildResult(bangPatternMatch[1], bangPatternMatch[2], 'google-maps-url');
  }

  const atPatternMatch = input.match(/@(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)/);
  if (atPatternMatch) {
    return buildResult(atPatternMatch[1], atPatternMatch[2], 'google-maps-url');
  }

  const queryParamMatch = input.match(
    /[?&](?:q|query|ll)=(-?\d{1,2}(?:\.\d+)?)(?:%2C|,)\s*(-?\d{1,3}(?:\.\d+)?)/i,
  );
  if (queryParamMatch) {
    return buildResult(queryParamMatch[1], queryParamMatch[2], 'google-maps-url');
  }

  return null;
}

const SHORT_MAPS_URL_REGEX =
  /https:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps)\/[^\s"'<>]+/i;

export function isAllowedShortMapsUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) {
    return false;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }

  if (parsed.protocol !== 'https:') {
    return false;
  }

  if (parsed.username !== '' || parsed.password !== '' || parsed.port !== '') {
    return false;
  }

  const hostname = parsed.hostname.toLowerCase();
  if (hostname === 'maps.app.goo.gl') {
    return parsed.pathname.length > 1;
  }

  if (hostname === 'goo.gl') {
    return parsed.pathname.startsWith('/maps/') && parsed.pathname.length > '/maps/'.length;
  }

  return false;
}

function extractAllowedShortMapsUrl(rawInput: string): string | null {
  const match = SHORT_MAPS_URL_REGEX.exec(rawInput);
  if (!match) {
    return null;
  }
  const candidate = match[0].replace(/[.,;)\]]+$/, '');
  return isAllowedShortMapsUrl(candidate) ? candidate : null;
}

export async function resolveLocationInput(
  rawInput: string,
  fetchImpl: typeof fetch = fetch,
): Promise<ParsedCoordinates> {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new LocationResolutionError('Debe proporcionar una ubicación o coordenadas válidas.');
  }

  const parsed = parseCoordinatesOrMapsUrl(trimmed);
  if (parsed) {
    return parsed;
  }

  const shortMapsUrl = extractAllowedShortMapsUrl(trimmed);
  if (shortMapsUrl) {
    const redirectResponse = await fetchImpl(shortMapsUrl, {
      redirect: 'follow',
      signal: AbortSignal.timeout(6000),
    });

    const expandedUrl = redirectResponse.url ?? '';
    const expandedParsed = parseCoordinatesOrMapsUrl(expandedUrl);
    if (expandedParsed) {
      return expandedParsed;
    }

    try {
      const decodedParsed = parseCoordinatesOrMapsUrl(decodeURIComponent(expandedUrl));
      if (decodedParsed) {
        return decodedParsed;
      }
    } catch {
      // Ignore malformed percent-encoding in redirected URL.
    }

    throw new LocationResolutionError(
      'No se pudieron extraer coordenadas del enlace de Google Maps.',
    );
  }

  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(trimmed)}`;
  const response = await fetchImpl(url, {
    headers: {
      'User-Agent': 'DaParaIr-SituationalRadar/1.0',
      'Accept-Language': 'es',
    },
    signal: AbortSignal.timeout(6000),
  });

  if (!response.ok) {
    throw new LocationResolutionError(
      'No fue posible geocodificar la ubicación ingresada en este momento.',
    );
  }

  const payload: unknown = await response.json();
  const validated = NominatimSearchResultSchema.safeParse(payload);
  if (!validated.success || validated.data.length === 0) {
    throw new LocationResolutionError(
      'No se encontraron coordenadas para la ubicación ingresada.',
    );
  }

  const first = validated.data[0];
  const resolved = buildResult(first.lat, first.lon, 'geocoding');
  if (!resolved) {
    throw new LocationResolutionError('Las coordenadas devueltas por el geocodificador son inválidas.');
  }

  return resolved;
}
