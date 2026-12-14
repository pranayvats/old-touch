import { useCallback, useMemo, useState, type FormEvent } from "react";
import { MapplsMap } from "@/components/MapplsMap";
import { findMapplsPlaces, type MapplsPlace } from "@/lib/mappls";

export function MapplsPlacePicker({ value, onLocationChange }: {
  value: MapplsPlace | null;
  onLocationChange: (place: MapplsPlace) => void;
}) {
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState<MapplsPlace[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const markers = useMemo(() => value?.position ? [value.position] : [], [value]);

  const selectPoint = useCallback((position: { lat: number; lng: number }) => {
    onLocationChange({ id: `${position.lat},${position.lng}`, name: "Selected location", address: "", phone: null, position, pin: "", distanceKm: null });
  }, [onLocationChange]);

  async function search(event: FormEvent) {
    event.preventDefault();
    if (loading || !query.trim()) return;
    setMessage("");
    setPlaces([]);
    setLoading(true);
    try {
      const results = await findMapplsPlaces(query.trim());
      setPlaces(results);
      if (!results.length) setMessage("No mapped places found. You can enter the address above.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Place search failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <form onSubmit={search} className="flex flex-wrap gap-2">
        <input aria-label="Search Mappls for an event location" placeholder="Search Mappls" value={query} onChange={(event) => setQuery(event.target.value)} className="min-h-12 min-w-0 flex-1 rounded-xl border bg-card px-3" />
        <button type="submit" disabled={loading || !query.trim()} className="min-h-12 rounded-xl bg-primary px-4 font-bold text-primary-foreground disabled:opacity-50">{loading ? "Searching…" : "Search"}</button>
      </form>
      {message && <p role="status">{message}</p>}
      {places.map((place) => (
        <button type="button" key={place.id} onClick={() => { onLocationChange(place); setQuery(place.name); setPlaces([]); }} className="block min-h-12 w-full rounded-xl border bg-card p-3 text-left font-bold">
          {place.name}{place.address && <span className="block font-normal">{place.address}</span>}
        </button>
      ))}
      <MapplsMap center={value?.position ?? undefined} places={markers} onSelect={selectPoint} />
    </div>
  );
}
