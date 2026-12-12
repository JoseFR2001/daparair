export interface DataSourceAdapter<T> {
  fetchZoneSignals(lat: number, lng: number): Promise<T>;
}

export interface LocationMetadata {
  city: string;
  neighborhood: string;
  country: string;
  isLand: boolean;
}
