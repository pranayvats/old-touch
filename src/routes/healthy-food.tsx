import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { MapPin, Phone, RefreshCw, Leaf } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/PageHeader";
import { Card } from "@/components/Card";
import { SearchArea } from "@/components/SearchArea";
import { MapplsDirections } from "@/components/MapplsDirections";
import {
  describeLocationError,
  formatDistance,
  getCurrentPosition,
  distanceKm,
  type Coordinates,
} from "@/lib/nearby";

import { mapplsNearbyLink } from "@/lib/mappls-links";
import { findMapplsNearby, type MapplsPlace } from "@/lib/mappls";

type FoodPlace = MapplsPlace & { origin: Coordinates };

export const Route = createFileRoute("/healthy-food")({
  head: () => ({
    meta: [
      { title: "Healthy Food — Old Touch" },
      {
        name: "description",
        content: "Find real restaurants near you with distance, directions and phone numbers.",
      },
      { property: "og:title", content: "Healthy Food — Old Touch" },
      {
        property: "og:description",
        content: "Find real restaurants near you with distance, directions and phone numbers.",
      },
    ],
  }),
  component: HealthyFoodScreen,
});

function HealthyFoodScreen() {
  const locationRequest = useRef(0);
  const [center, setCenter] = useState<Coordinates>();
  const [places, setPlaces] = useState<FoodPlace[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("Finding your location…");
  const [error, setError] = useState("");
  const [vegOnly, setVegOnly] = useState(false);

  const locate = useCallback(async () => {
    const request = ++locationRequest.current;
    setLoading(true);
    setError("");
    setStatus("Finding your location…");
    try {
      const { coords } = await getCurrentPosition();
      if (request === locationRequest.current) {
        setCenter({ lat: coords.latitude, lng: coords.longitude });
      }
    } catch (error) {
      if (request === locationRequest.current) {
        setError(describeLocationError(error));
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => { void locate(); }, [locate]);

  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!center) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    setStatus("Looking for restaurants near you…");
    void findMapplsNearby(vegOnly ? "vegetarian restaurant" : "FODRES", center).then((results) => {
      if (cancelled) return;
      const sorted = results.map((place) => ({
        ...place,
        origin: center,
        distanceKm: place.distanceKm ?? (place.position ? distanceKm(place.position, center) : null),
      })).sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
      setPlaces(sorted.slice(0, 25));
    }).catch((error: Error) => {
      if (!cancelled) { setPlaces([]); setError(error.message); }
    }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [center, retry, vegOnly]);

  const shown = places;

  return (
    <AppShell>
      <PageHeader title="Healthy Food" subtitle="Real restaurants near you" />
      <main className="flex flex-col gap-4 p-5">
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setVegOnly((value) => !value)}
            aria-pressed={vegOnly}
            className={`flex min-h-14 flex-1 items-center justify-center gap-2 rounded-2xl border-2 px-4 text-lg font-extrabold ${
              vegOnly ? "border-primary bg-primary/10 text-primary" : "border-border bg-card"
            }`}
          >
            <Leaf className="h-6 w-6" aria-hidden="true" /> Vegetarian
          </button>
          <button
            type="button"
            onClick={() => center ? setRetry((count) => count + 1) : void locate()}
            disabled={loading}
            className="flex min-h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-primary px-4 text-lg font-extrabold text-primary-foreground disabled:opacity-50"
          >
            <RefreshCw className="h-6 w-6" aria-hidden="true" /> Try again
          </button>
        </div>

        <SearchArea onSelect={(point) => {
          locationRequest.current += 1;
          setCenter(point);
        }} />

        <p aria-live="polite" className="sr-only">
          {loading ? status : error || `${shown.length} restaurants found`}
        </p>

        {loading && (
          <Card>
            <p className="text-lg font-bold">{status}</p>
          </Card>
        )}

        {!loading && error && (
          <div className="rounded-3xl border-2 border-destructive bg-destructive/10 p-5">
            <p className="text-lg font-bold text-destructive">{error}</p>
            <a href={mapplsNearbyLink(vegOnly ? "vegetarian restaurant" : "FODRES", center)} target="_blank" rel="noopener noreferrer" className="mt-3 block min-h-12 rounded-xl border-2 p-3 text-center font-bold">Search restaurants in Mappls</a>
          </div>
        )}

        {!loading && !error && shown.length === 0 && (
          <Card>
            <p className="text-lg font-semibold">
              No restaurants are listed near you on Mappls.
            </p>
            <p className="mt-1 text-base font-medium text-muted-foreground">
              {vegOnly
                ? "Turn off the Vegetarian filter to see all nearby places."
                : "Press Try again, or check back later."}
            </p>
          </Card>
        )}

        {!loading &&
          shown.map((place) => (
            <Card key={place.id}>
              <div className="flex items-start justify-between gap-3">
                <p className="text-xl font-extrabold text-foreground">{place.name}</p>

              </div>

              <p className="mt-1 text-base font-medium text-muted-foreground">
                {place.address}
              </p>

              <div className="mt-2 flex flex-wrap items-center gap-4 text-lg font-semibold text-muted-foreground">
                <span className="flex items-center gap-1">
                  <MapPin className="h-5 w-5" aria-hidden="true" />{" "}
                  {place.distanceKm === null ? "Distance unavailable" : formatDistance(place.distanceKm)}
                </span>
              </div>

              <div className="mt-4 grid gap-3">
                <MapplsDirections origin={place.origin} place={place} />
                {place.phone && (
                  <a
                    href={`tel:${place.phone.replace(/[^\d+]/g, "")}`}
                    className="flex min-h-14 items-center justify-center gap-2 rounded-2xl border-2 border-border bg-background px-4 text-lg font-bold text-foreground"
                  >
                    <Phone className="h-5 w-5" aria-hidden="true" /> Call
                  </a>
                )}
              </div>
            </Card>
          ))}

        <p className="text-sm font-medium text-muted-foreground">
          Place information from Mappls.
        </p>
      </main>
    </AppShell>
  );
}

