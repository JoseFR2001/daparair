import {
  cellToBoundary,
  cellToLatLng,
  gridDisk,
  isValidCell,
  latLngToCell,
} from 'h3-js';

export const H3_RESOLUTION = 8;

export function isValidH3Cell(h3Index: string): boolean {
  return isValidCell(h3Index);
}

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

export function getNeighborH3Cells(h3Index: string): string[] {
  return gridDisk(h3Index, 1).filter((cell) => cell !== h3Index);
}

export function h3ToCenter(h3Index: string): { lat: number; lng: number } {
  const [lat, lng] = cellToLatLng(h3Index);
  return { lat, lng };
}
