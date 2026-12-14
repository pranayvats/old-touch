import { useEffect, useMemo, useRef, useState } from "react";
import { SearchArea } from "@/components/SearchArea";
import { MapplsMap } from "@/components/MapplsMap";
import { MapplsDirections } from "@/components/MapplsDirections";
import { describeLocationError, getCurrentPosition, type Coordinates } from "@/lib/nearby";
import { findMapplsNearby, type MapplsPlace } from "@/lib/mappls";

const categories = [
  { label: "Hospitals", keyword: "HLSHSP" },
  { label: "Pharmacies", keyword: "HLSCHM" },
  { label: "Restaurants", keyword: "FODRES" },
  { label: "Community places", keyword: "community centre" },
];
const noPlaces: MapplsPlace[] = [];

export function NearbyPlacesMap() {
  const locationRequest = useRef(0);
  const [center, setCenter] = useState<Coordinates>();
  const [category, setCategory] = useState("HLSHSP");
  const [places, setPlaces] = useState(noPlaces);
  const [locating, setLocating] = useState(false);
  const [loading, setLoading] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [searchError, setSearchError] = useState("");
  const markers = useMemo(() => places.flatMap(({ position }) => position ? [position] : []), [places]);

  const locate = async () => {
    const request = ++locationRequest.current;
    setLocating(true);
    setLocationError("");
    try {
      const { coords } = await getCurrentPosition();
      if (request !== locationRequest.current) return;
      setCenter({ lat: coords.latitude, lng: coords.longitude });
    } catch (error) {
      if (request === locationRequest.current) setLocationError(describeLocationError(error));
    } finally {
      if (request === locationRequest.current) setLocating(false);
    }
  };

  useEffect(() => { void locate(); }, []);
  useEffect(() => {
    if (!center) return;
    let cancelled = false;
    setLoading(true);
    setSearchError("");
    setPlaces(noPlaces);
    void findMapplsNearby(category, center).then((results) => {
      if (!cancelled) setPlaces(results);
    }).catch((error: Error) => {
      if (!cancelled) setSearchError(error.message);
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [category, center]);

  return (
    <div className="space-y-4">
      <button type="button" onClick={() => void locate()} disabled={locating} className="min-h-12 rounded-xl bg-primary px-4 py-2 font-bold text-primary-foreground disabled:opacity-50">
        {locating ? "Getting your location…" : center ? "Update location" : "Use my location"}
      </button>
      <SearchArea onSelect={(point) => {
        locationRequest.current += 1;
        setLocating(false);
        setLocationError("");
        setCenter(point);
      }} />
      <div className="grid gap-2 sm:grid-cols-2">
        {categories.map(({ label, keyword }) => (
          <button key={keyword} type="button" aria-pressed={category === keyword} onClick={() => setCategory(keyword)} className={`min-h-12 rounded-2xl border p-3 text-left font-bold ${category === keyword ? "border-primary bg-primary/10" : "bg-card"}`}>
            {label}
          </button>
        ))}
      </div>
      <MapplsMap center={center} places={markers} />
      {(locationError || searchError) && <p role="alert" className="rounded-2xl bg-muted p-4 font-bold">{locationError || searchError}</p>}
      {loading && <p role="status">Finding places near you…</p>}
      {center && !loading && !searchError && !places.length && <p>No matching places found nearby.</p>}
      {places.map((place) => (
        <div key={place.id} className="space-y-3 rounded-2xl border bg-card p-4">
          <h3 className="text-xl font-black">{place.name}</h3>
          {place.address && <p>{place.address}</p>}
          {center && <MapplsDirections origin={center} place={place} />}
        </div>
      ))}
    </div>
  );
}
