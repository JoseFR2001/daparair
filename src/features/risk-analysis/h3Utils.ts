import { cellToBoundary, latLngToCell } from 'h3-js';

export const H3_RESOLUTION = 8;

export function latLngToH3(lat: number, lng: number): string {
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    throw new RangeError(`Invalid latitude: ${lat}`);
  }
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
    throw new RangeError(`Invalid longitude: ${lng}`);
  }
  return latLngToCell(lat, lng, H3_RESOLUTION);
}

export function h3ToBoundary(h3Index: string): Array<[number, number]> {
  const boundary = cellToBoundary(h3Index);
  return boundary.map(([lat, lng]) => [lat, lng]);
}
