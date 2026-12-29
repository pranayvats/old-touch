import { useEffect, useRef, useState } from "react";
import { LoaderCircle, MapPin } from "lucide-react";
import { SearchArea } from "@/components/SearchArea";
import { MapplsMap } from "@/components/MapplsMap";
import { ExternalMapLink } from "@/components/ExternalMapLink";
import { MapplsDirections } from "@/components/MapplsDirections";
import {
  describeLocationError,
  getCurrentPosition,
  type Coordinates,
} from "@/lib/nearby";
import { mapplsNearbyLink } from "@/lib/mappls-links";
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
  const [retry, setRetry] = useState(0);
  const [showMap, setShowMap] = useState(true);
  const [category, setCategory] = useState("HLSHSP");
  const [places, setPlaces] = useState(noPlaces);
  const [locating, setLocating] = useState(false);
  const [loading, setLoading] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [searchError, setSearchError] = useState("");

  const locate = async () => {
    const request = ++locationRequest.current;
    setLocating(true);
    setLocationError("");
    try {
      const { coords } = await getCurrentPosition();
      if (request !== locationRequest.current) return;
      setCenter({ lat: coords.latitude, lng: coords.longitude });
    } catch (error) {
      if (request === locationRequest.current)
        setLocationError(describeLocationError(error));
    } finally {
      if (request === locationRequest.current) setLocating(false);
    }
  };

  useEffect(() => {
    if (!center) return;
    let cancelled = false;
    setLoading(true);
    setSearchError("");
    setPlaces(noPlaces);
    void findMapplsNearby(category, center)
      .then((results) => {
        if (!cancelled) setPlaces(results);
      })
      .catch((error: Error) => {
        if (!cancelled) setSearchError(error.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [category, center, retry]);

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => void locate()}
        disabled={locating}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-3 py-2 font-bold text-primary-foreground disabled:opacity-50"
      >
        {locating ? (
          <LoaderCircle
            className="size-5 shrink-0 motion-safe:animate-spin"
            aria-hidden="true"
          />
        ) : (
          <MapPin className="size-5 shrink-0" aria-hidden="true" />
        )}
        {locating
          ? "Getting location…"
          : center
            ? "Update location"
            : "Use my location"}
      </button>
      <SearchArea
        onSelect={(point) => {
          locationRequest.current += 1;
          setLocating(false);
          setLocationError("");
          setCenter(point);
        }}
      />
      <div className="grid grid-cols-2 gap-2">
        {categories.map(({ label, keyword }) => (
          <button
            key={keyword}
            type="button"
            aria-pressed={category === keyword}
            onClick={() => {
              if (category !== keyword) {
                setPlaces(noPlaces);
                setCategory(keyword);
              }
            }}
            className={`min-h-12 rounded-2xl border px-2 py-3 text-center text-base font-semibold ${category === keyword ? "border-primary bg-primary/10" : "bg-card"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {center && (
        <button
          type="button"
          aria-expanded={showMap}
          onClick={() => setShowMap(!showMap)}
          className="min-h-12 rounded-xl border-2 px-4 font-bold"
        >
          {showMap ? "Hide map" : "Show map"}
        </button>
      )}
      {center && <ExternalMapLink center={center} label="View area" />}
      {showMap && center && (
        <MapplsMap center={center} results={places} zoom={12} />
      )}
      {(locationError || searchError) && (
        <p
          role="alert"
          className="rounded-xl border bg-card p-3 text-base font-semibold"
        >
          {locationError || searchError}
        </p>
      )}
      {locationError && !center && (
        <a
          href="https://mappls.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="block min-h-12 rounded-xl border-2 p-3 text-center font-bold"
        >
          Open Mappls directly
        </a>
      )}
      {searchError && (
        <div className="grid gap-2">
          <button
            type="button"
            className="min-h-14 rounded-2xl bg-primary px-4 font-bold text-primary-foreground"
            onClick={() => setRetry((x) => x + 1)}
          >
            Try search again
          </button>
          <a
            href={mapplsNearbyLink(category, center)}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-12 rounded-xl border-2 p-3 text-center font-bold"
          >
            Search this area in Mappls
          </a>
        </div>
      )}
      {loading && (
        <p role="status" className="flex items-center gap-2">
          <LoaderCircle
            className="size-5 shrink-0 motion-safe:animate-spin"
            aria-hidden="true"
          />
          Finding places near you…
        </p>
      )}
      {center && !loading && !searchError && !places.length && (
        <p>No matching places found nearby.</p>
      )}
      {places.map((place, index) => (
        <div
          key={place.id}
          className="space-y-3 rounded-2xl border bg-card p-4"
        >
          <h3 className="flex items-baseline gap-2 text-xl font-black">
            <span className="inline-grid size-7 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
              {index + 1}
            </span>
            {place.name}
          </h3>
          {place.address && <p>{place.address}</p>}
          {center && <MapplsDirections place={place} />}
        </div>
      ))}
    </div>
  );
}
