import { useState } from "react";
import { MapplsMap } from "@/components/MapplsMap";
import { findMapplsPlaces, type MapplsPlace } from "@/lib/mappls";
import type { Coordinates } from "@/lib/nearby";

const mapCenter = { lat: 22.5, lng: 79 };
const noMarkers: Coordinates[] = [];
const cities = [
  { name: "Noida", lat: 28.5355, lng: 77.391 },
  { name: "Ghaziabad", lat: 28.6692, lng: 77.4538 },
  { name: "New Delhi", lat: 28.6139, lng: 77.209 },
];

export function SearchArea({
  onSelect,
}: {
  onSelect: (point: Coordinates) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<MapplsPlace[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const search = async () => {
    if (!query.trim() || busy) return;
    setBusy(true);
    setError("");
    setResults([]);
    try {
      const places = (await findMapplsPlaces(query.trim())).filter(
        (p) => p.position,
      );
      setResults(places);
      if (!places.length)
        setError(
          "No matching areas with coordinates. Choose a city or tap the map.",
        );
    } catch {
      setError(
        "Area search is unavailable. Choose a city or tap the map below.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="min-h-12 w-full rounded-xl border-2 bg-card px-4 py-2 font-bold"
      >
        {open ? "Close area picker" : "Choose an area"}
      </button>
      {open && (
        <>
          <form
            className="flex flex-wrap gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void search();
            }}
          >
            <input
              className="min-h-12 min-w-0 flex-1 rounded-xl border bg-background px-3"
              aria-label="Town, city or area"
              placeholder="Search area"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button
              type="submit"
              disabled={busy || !query.trim()}
              className="rounded-xl bg-primary px-3 font-semibold text-primary-foreground disabled:opacity-50"
            >
              {busy ? "Searching…" : "Search"}
            </button>
          </form>
          {error && (
            <p role="status" className="text-sm">
              {error}
            </p>
          )}
          {results.map((place) => (
            <button
              key={place.id}
              type="button"
              className="min-h-12 w-full rounded-xl border p-3 text-left"
              onClick={() => {
                if (place.position) {
                  onSelect(place.position);
                  setOpen(false);
                }
              }}
            >
              {place.name}
              <span className="block text-sm text-muted-foreground">
                {place.address}
              </span>
            </button>
          ))}
          <div className="flex flex-wrap gap-2">
            {cities.map(({ name, lat, lng }) => (
              <button
                key={name}
                type="button"
                onClick={() => {
                  onSelect({ lat, lng });
                  setOpen(false);
                }}
                className="min-h-12 rounded-xl border-2 bg-card px-3 font-bold"
              >
                {name}
              </button>
            ))}
          </div>
          <p>For another area, zoom in and tap the map.</p>
          <MapplsMap
            center={mapCenter}
            zoom={5}
            places={noMarkers}
            onSelect={(point) => {
              onSelect(point);
              setOpen(false);
            }}
          />
        </>
      )}
    </div>
  );
}
