export type Airport = {
  icao: string;
  iata?: string;
  name: string;
  city: string;
  country: string;
  lat: number;
  lon: number;
};

export type RouteOrigin = {
  src: string;
  n: number;
};

export type RoutesByDest = Record<string, RouteOrigin[]>;

export type Meta = {
  window: string;
  generated_at: string;
  airports_count?: number;
  routes_count?: number;
  days_present?: number;
  days_expected?: number;
  source?: string;
};

export type OriginWithAirport = RouteOrigin & {
  airport: Airport;
};
