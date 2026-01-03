import type { CSSProperties } from "react";
import type { Airport, OriginWithAirport } from "../lib/types";

const formatter = new Intl.NumberFormat("en-US");

type RouteListProps = {
  destination: Airport | null;
  origins: OriginWithAirport[];
  totalOrigins: number;
  originQuery: string;
  onOriginQueryChange: (value: string) => void;
  sortBy: "count" | "alpha";
  onSortChange: (value: "count" | "alpha") => void;
  showMore: boolean;
  onShowMore: () => void;
};

const RouteList = ({
  destination,
  origins,
  totalOrigins,
  originQuery,
  onOriginQueryChange,
  sortBy,
  onSortChange,
  showMore,
  onShowMore,
}: RouteListProps) => {
  if (!destination) {
    return (
      <div className="list-empty">
        <h2>Pick a destination</h2>
        <p>
          Use the search above to choose an airport. Connecting airports will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="route-list">
      <div className="list-header">
        <div>
          <h2>Direct flights to {destination.city}</h2>
          <p>
            {destination.name} ({destination.iata ? destination.iata : destination.icao})
          </p>
        </div>
        <span className="list-count">{formatter.format(totalOrigins)} airports</span>
      </div>

      <div className="list-controls">
        <label className="control">
          <span>Filter origins</span>
          <input
            type="search"
            value={originQuery}
            onChange={(event) => onOriginQueryChange(event.target.value)}
            placeholder="Search city, airport, or code"
          />
        </label>
        <label className="control">
          <span>Sort by</span>
          <select
            value={sortBy}
            onChange={(event) => onSortChange(event.target.value as "count" | "alpha")}
          >
            <option value="count">Flights</option>
            <option value="alpha">Alphabetical</option>
          </select>
        </label>
      </div>

      <div className="list-items">
        {origins.length === 0 && (
          <p className="panel-note">
            {originQuery.trim()
              ? "No airports match this filter."
              : "No flights in this data window."}
          </p>
        )}
        {origins.map((origin, index) => (
          <article
            key={origin.src}
            className="list-item"
            style={{ "--delay": `${index * 45}ms` } as CSSProperties}
          >
            <div>
              <h3>{origin.airport.city}</h3>
              <p className="list-meta">{origin.airport.name}</p>
              <p className="list-meta">
                {origin.airport.country} -{" "}
                {origin.airport.iata
                  ? `${origin.airport.iata} / ${origin.airport.icao}`
                  : origin.airport.icao}
              </p>
            </div>
            <div className="list-count-chip">
              <span>Flights</span>
              <strong>{formatter.format(origin.n)}</strong>
            </div>
          </article>
        ))}
      </div>

      {showMore && (
        <button type="button" className="show-more" onClick={onShowMore}>
          Show more
        </button>
      )}
    </div>
  );
};

export default RouteList;
