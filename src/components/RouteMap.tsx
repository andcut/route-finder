import { Fragment, useEffect, useMemo } from "react";
import {
  CircleMarker,
  MapContainer,
  Polyline,
  Popup,
  TileLayer,
  ZoomControl,
  useMap,
} from "react-leaflet";
import { latLngBounds } from "leaflet";
import type { Airport, OriginWithAirport } from "../lib/types";

const DEFAULT_CENTER: [number, number] = [20, 0];
const DEFAULT_ZOOM = 2;

const MapFocus = ({
  destination,
  bounds,
}: {
  destination: Airport | null;
  bounds: ReturnType<typeof latLngBounds> | null;
}) => {
  const map = useMap();

  useEffect(() => {
    if (!destination) {
      map.setView(DEFAULT_CENTER, DEFAULT_ZOOM, { animate: false });
      return;
    }
    if (bounds) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 5, animate: true });
      return;
    }
    map.setView([destination.lat, destination.lon], 4, { animate: true });
  }, [bounds, destination, map]);

  return null;
};

type RouteMapProps = {
  destination: Airport | null;
  origins: OriginWithAirport[];
};

const RouteMap = ({ destination, origins }: RouteMapProps) => {
  const bounds = useMemo(() => {
    if (!destination || origins.length === 0) return null;
    const points: [number, number][] = origins.map((origin) => [
      origin.airport.lat,
      origin.airport.lon,
    ]);
    points.push([destination.lat, destination.lon]);
    return latLngBounds(points);
  }, [destination, origins]);

  return (
    <div className="map-frame">
      <MapContainer
        center={DEFAULT_CENTER}
        zoom={DEFAULT_ZOOM}
        zoomControl={false}
        className="route-map"
        preferCanvas={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ZoomControl position="bottomright" />
        <MapFocus destination={destination} bounds={bounds} />

        {destination && (
          <CircleMarker
            center={[destination.lat, destination.lon]}
            radius={8}
            pathOptions={{ color: "#d1495b", fillColor: "#d1495b", fillOpacity: 0.9 }}
          >
            <Popup>
              <strong>{destination.name}</strong>
              <br />
              {destination.city}, {destination.country}
              <br />
              {destination.iata ? `${destination.iata} / ${destination.icao}` : destination.icao}
            </Popup>
          </CircleMarker>
        )}

        {destination &&
          origins.map((origin) => (
            <Fragment key={origin.src}>
              <Polyline
                positions={[
                  [origin.airport.lat, origin.airport.lon],
                  [destination.lat, destination.lon],
                ]}
                pathOptions={{ color: "#1b998b", weight: 2, opacity: 0.5 }}
              />
              <CircleMarker
                center={[origin.airport.lat, origin.airport.lon]}
                radius={4}
                pathOptions={{ color: "#16324f", fillColor: "#16324f", fillOpacity: 0.8 }}
              >
                <Popup>
                  <strong>{origin.airport.name}</strong>
                  <br />
                  {origin.airport.city}, {origin.airport.country}
                  <br />
                  {origin.airport.iata
                    ? `${origin.airport.iata} / ${origin.airport.icao}`
                    : origin.airport.icao}
                  <br />
                  Observed flights: {origin.n.toLocaleString()}
                </Popup>
              </CircleMarker>
            </Fragment>
          ))}
      </MapContainer>
      {!destination && (
        <div className="map-overlay">
          <p>Select a destination airport to draw observed direct routes.</p>
        </div>
      )}
    </div>
  );
};

export default RouteMap;
