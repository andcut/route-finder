import { useDeferredValue, useEffect, useMemo, useState } from "react";
import DestinationSearch from "./DestinationSearch";
import RouteList from "./RouteList";
import RouteMap from "./RouteMap";
import DataBadge from "./DataBadge";
import type { Airport, Meta, OriginWithAirport, RoutesByDest } from "../lib/types";

const DEFAULT_ROUTE_LIMIT = 200;

const fetchJson = async <T,>(url: string): Promise<T> => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load ${url}`);
  }
  return (await response.json()) as T;
};

const App = () => {
  const [airports, setAirports] = useState<Airport[]>([]);
  const [routesByDest, setRoutesByDest] = useState<RoutesByDest>({});
  const [meta, setMeta] = useState<Meta | null>(null);
  const [selectedDest, setSelectedDest] = useState<string | null>(null);
  const [routeLimit, setRouteLimit] = useState(DEFAULT_ROUTE_LIMIT);
  const [hasAutoSelected, setHasAutoSelected] = useState(false);
  const [originQuery, setOriginQuery] = useState("");
  const [sortBy, setSortBy] = useState<"count" | "alpha">("count");
  const deferredOriginQuery = useDeferredValue(originQuery);
  const [recentDestinations, setRecentDestinations] = useState<string[]>([]);
  const [status, setStatus] = useState<{ loading: boolean; error?: string }>({
    loading: true,
  });

  useEffect(() => {
    let isActive = true;
    const load = async () => {
      try {
        const [airportsData, routesData, metaData] = await Promise.all([
          fetchJson<Airport[]>("/data/airports.min.json"),
          fetchJson<RoutesByDest>("/data/routes_by_dest.min.json"),
          fetchJson<Meta>("/data/meta.json"),
        ]);
        if (!isActive) return;
        setAirports(airportsData);
        setRoutesByDest(routesData);
        setMeta(metaData);
        setStatus({ loading: false });
      } catch (error) {
        if (!isActive) return;
        const message = error instanceof Error ? error.message : "Unable to load data.";
        setStatus({ loading: false, error: message });
      }
    };
    load();
    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const stored = window.localStorage.getItem("recentDestinations");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setRecentDestinations(parsed);
        }
      }
    } catch {
      // Ignore storage access issues.
    }
  }, []);

  useEffect(() => {
    if (hasAutoSelected || selectedDest) return;
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("dest")) {
        return;
      }
      try {
        if (window.localStorage.getItem("lastDest")) {
          return;
        }
      } catch {
        // Ignore storage access issues.
      }
    }
    const destinations = Object.keys(routesByDest);
    if (destinations.length > 0) {
      setSelectedDest(destinations[0]);
      setHasAutoSelected(true);
    }
  }, [hasAutoSelected, routesByDest, selectedDest]);

  useEffect(() => {
    setRouteLimit(DEFAULT_ROUTE_LIMIT);
  }, [selectedDest, deferredOriginQuery, sortBy]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (hasAutoSelected || selectedDest) return;
    const params = new URLSearchParams(window.location.search);
    const destParam = params.get("dest");
    if (destParam) {
      const dest = destParam.toUpperCase();
      if (routesByDest[dest]) {
        setSelectedDest(dest);
        setHasAutoSelected(true);
      }
    }
  }, [hasAutoSelected, routesByDest, selectedDest]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (hasAutoSelected || selectedDest) return;
    try {
      const stored = window.localStorage.getItem("lastDest");
      if (stored && routesByDest[stored]) {
        setSelectedDest(stored);
        setHasAutoSelected(true);
      }
    } catch {
      // Ignore storage access issues.
    }
  }, [hasAutoSelected, routesByDest, selectedDest]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (selectedDest) {
      params.set("dest", selectedDest);
      try {
        window.localStorage.setItem("lastDest", selectedDest);
      } catch {
        // Ignore storage access issues.
      }
    } else {
      params.delete("dest");
    }
    const queryString = params.toString();
    const nextUrl = queryString
      ? `${window.location.pathname}?${queryString}`
      : window.location.pathname;
    window.history.replaceState({}, "", nextUrl);
  }, [selectedDest]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!selectedDest) return;
    setRecentDestinations((prev) => {
      const next = [selectedDest, ...prev.filter((item) => item !== selectedDest)].slice(
        0,
        5
      );
      try {
        window.localStorage.setItem("recentDestinations", JSON.stringify(next));
      } catch {
        // Ignore storage access issues.
      }
      return next;
    });
  }, [selectedDest]);

  const airportsByIcao = useMemo(() => {
    return airports.reduce<Record<string, Airport>>((accumulator, airport) => {
      accumulator[airport.icao] = airport;
      return accumulator;
    }, {});
  }, [airports]);

  const destinationSet = useMemo(() => {
    return new Set(Object.keys(routesByDest));
  }, [routesByDest]);

  const searchableAirports = useMemo(() => {
    if (destinationSet.size === 0) return airports;
    return airports.filter((airport) => destinationSet.has(airport.icao));
  }, [airports, destinationSet]);

  const destinationCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const [dest, origins] of Object.entries(routesByDest)) {
      counts[dest] = origins.length;
    }
    return counts;
  }, [routesByDest]);

  const recentAirports = useMemo(() => {
    return recentDestinations
      .map((code) => airportsByIcao[code])
      .filter((airport): airport is Airport => Boolean(airport));
  }, [recentDestinations, airportsByIcao]);

  const destinationAirport = selectedDest ? airportsByIcao[selectedDest] ?? null : null;

  const originRows = useMemo(() => {
    if (!selectedDest) return [] as OriginWithAirport[];
    const routes = routesByDest[selectedDest] ?? [];
    const origins = routes
      .map((route) => {
        const airport = airportsByIcao[route.src];
        if (!airport) return null;
        return { ...route, airport };
      })
      .filter((item): item is OriginWithAirport => Boolean(item))
      .sort((a, b) => b.n - a.n);
    return origins;
  }, [selectedDest, routesByDest, airportsByIcao]);

  const filteredOrigins = useMemo(() => {
    let filtered = originRows;
    const query = deferredOriginQuery.trim().toLowerCase();
    if (query) {
      filtered = filtered.filter(({ airport }) => {
        const searchable = [
          airport.name,
          airport.city,
          airport.country,
          airport.icao,
          airport.iata ?? "",
        ]
          .join(" ")
          .toLowerCase();
        return searchable.includes(query);
      });
    }

    if (sortBy === "alpha") {
      return [...filtered].sort((a, b) => {
        const labelA = `${a.airport.city} ${a.airport.name}`.toLowerCase();
        const labelB = `${b.airport.city} ${b.airport.name}`.toLowerCase();
        return labelA.localeCompare(labelB);
      });
    }

    return filtered;
  }, [deferredOriginQuery, originRows, sortBy]);

  const visibleOrigins = filteredOrigins.slice(0, routeLimit);
  const hasMoreOrigins = filteredOrigins.length > visibleOrigins.length;

  const handleSelect = (airport: Airport) => {
    setSelectedDest(airport.icao);
    setHasAutoSelected(true);
  };

  const handleClear = () => {
    setSelectedDest(null);
    setHasAutoSelected(true);
    setOriginQuery("");
  };

  return (
    <main className="page">
      <header className="masthead">
        <div>
          <p className="kicker">Route Finder</p>
          <h1>Find direct flights</h1>
          <p className="subtitle">
            Pick a destination to see every airport with a direct flight.
          </p>
        </div>
        <DataBadge meta={meta} loading={status.loading} />
      </header>

      <section className="app-grid">
        <div className="search-panel panel">
          <DestinationSearch
            airports={searchableAirports}
            selected={destinationAirport}
            onSelect={handleSelect}
            onClear={handleClear}
            countsByIcao={destinationCounts}
            disabled={status.loading || Boolean(status.error)}
          />
          {recentAirports.length > 0 && (
            <div className="recent">
              <p className="recent-label">Recent destinations</p>
              <div className="recent-list">
                {recentAirports.map((airport) => (
                  <button
                    key={airport.icao}
                    type="button"
                    onClick={() => handleSelect(airport)}
                  >
                    <span>{airport.iata ? airport.iata : airport.icao}</span>
                    <span>{airport.city}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          {status.loading && (
            <p className="panel-note">Loading flight data...</p>
          )}
          {status.error && <p className="panel-note error">{status.error}</p>}
          {!status.loading && !status.error && (
            <p className="panel-note">
              {filteredOrigins.length} airports fly here.
            </p>
          )}
        </div>

        <div className="map-panel">
          <RouteMap destination={destinationAirport} origins={visibleOrigins} />
        </div>

        <div className="list-panel panel">
          <RouteList
            destination={destinationAirport}
            origins={visibleOrigins}
            totalOrigins={filteredOrigins.length}
            originQuery={originQuery}
            onOriginQueryChange={setOriginQuery}
            sortBy={sortBy}
            onSortChange={setSortBy}
            onShowMore={() => setRouteLimit((prev) => prev + DEFAULT_ROUTE_LIMIT)}
            showMore={hasMoreOrigins}
          />
        </div>
      </section>

      <footer className="footer">
        <p>
          Airport data: OurAirports (public domain). Flight data from OpenSky Network
          samples. Historical data, not a live schedule.
        </p>
        <p>
          OpenStreetMap tiles &copy; OpenStreetMap contributors. Map visualization powered
          by Leaflet.
        </p>
        <p>
          OpenSky data is provided under its own data license. Review the OpenSky data
          license before public redistribution.
        </p>
      </footer>
    </main>
  );
};

export default App;
