import { useDeferredValue, useEffect, useMemo, useState } from "react";
import Fuse from "fuse.js";
import type { Airport } from "../lib/types";

const MAX_RESULTS = 7;

const formatAirportLabel = (airport: Airport) => {
  const code = airport.iata ? `${airport.iata} / ${airport.icao}` : airport.icao;
  return `${airport.name} (${code})`;
};

type DestinationSearchProps = {
  airports: Airport[];
  selected: Airport | null;
  onSelect: (airport: Airport) => void;
  onClear: () => void;
  countsByIcao?: Record<string, number>;
  disabled?: boolean;
};

const DestinationSearch = ({
  airports,
  selected,
  onSelect,
  onClear,
  countsByIcao,
  disabled,
}: DestinationSearchProps) => {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const deferredQuery = useDeferredValue(query);

  useEffect(() => {
    if (selected) {
      setQuery(formatAirportLabel(selected));
    }
  }, [selected]);

  const fuse = useMemo(() => {
    return new Fuse(airports, {
      keys: ["name", "city", "country", "icao", "iata"],
      threshold: 0.35,
      ignoreLocation: true,
    });
  }, [airports]);

  const defaultResults = useMemo(() => {
    if (!countsByIcao) return airports;
    return [...airports].sort(
      (a, b) => (countsByIcao[b.icao] || 0) - (countsByIcao[a.icao] || 0)
    );
  }, [airports, countsByIcao]);

  const results = useMemo(() => {
    if (!deferredQuery.trim()) {
      return defaultResults.slice(0, MAX_RESULTS);
    }
    return fuse.search(deferredQuery.trim(), { limit: MAX_RESULTS }).map((item) => item.item);
  }, [defaultResults, fuse, deferredQuery]);

  const handleSelect = (airport: Airport) => {
    onSelect(airport);
    setOpen(false);
  };

  return (
    <div className="search">
      <label className="search-label" htmlFor="airport-search">
        Destination airport
      </label>
      <div className="search-input">
        <input
          id="airport-search"
          type="text"
          placeholder="Search by name, city, or code"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && results[0]) {
              event.preventDefault();
              handleSelect(results[0]);
            }
          }}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          disabled={disabled}
          autoComplete="off"
        />
        {selected && (
          <button
            type="button"
            className="clear-button"
            onClick={() => {
              setQuery("");
              onClear();
            }}
            aria-label="Clear destination"
          >
            x
          </button>
        )}
      </div>
      {open && results.length > 0 && (
        <ul className="search-results" role="listbox">
          {results.map((airport) => (
            <li key={airport.icao} role="option">
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => handleSelect(airport)}
              >
                <span className="result-name">{airport.name}</span>
                <span className="result-meta">
                  {airport.city}, {airport.country}
                </span>
                <span className="result-code">
                  {airport.iata ? `${airport.iata} / ${airport.icao}` : airport.icao}
                </span>
                {countsByIcao?.[airport.icao] !== undefined && (
                  <span className="result-count">
                    {countsByIcao[airport.icao].toLocaleString()} origins
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
      {open && results.length === 0 && (
        <div className="search-empty">No matching airports found.</div>
      )}
    </div>
  );
};

export default DestinationSearch;
