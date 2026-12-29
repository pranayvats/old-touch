import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { MapPin, Phone, RefreshCw, Leaf, LoaderCircle } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/PageHeader";
import { Card } from "@/components/Card";
import { SearchArea } from "@/components/SearchArea";
import { MapplsMap } from "@/components/MapplsMap";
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
const EMPTY_RESULTS: FoodPlace[] = [];

export const Route = createFileRoute("/healthy-food")({
  head: () => ({
    meta: [
      { title: "Healthy Food — Old Touch" },
      {
        name: "description",
        content:
          "Find real restaurants near you with distance, directions and phone numbers.",
      },
      { property: "og:title", content: "Healthy Food — Old Touch" },
      {
        property: "og:description",
        content:
          "Find real restaurants near you with distance, directions and phone numbers.",
      },
    ],
  }),
  component: HealthyFoodScreen,
});

function HealthyFoodScreen() {
  const locationRequest = useRef(0);
  const [center, setCenter] = useState<Coordinates>();
  const [places, setPlaces] = useState<FoodPlace[]>([]);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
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

  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!center) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    setStatus("Looking for restaurants near you…");
    setPlaces(EMPTY_RESULTS);
    void findMapplsNearby(vegOnly ? "vegetarian restaurant" : "FODRES", center)
      .then((results) => {
        if (cancelled) return;
        const sorted = results
          .map((place) => ({
            ...place,
            origin: center,
            distanceKm:
              place.distanceKm ??
              (place.position ? distanceKm(place.position, center) : null),
          }))
          .sort(
            (a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity),
          );
        setPlaces(sorted.slice(0, 25));
      })
      .catch((error: Error) => {
        if (!cancelled) {
          setPlaces([]);
          setError(error.message);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [center, retry, vegOnly]);

  const shown = places;

  return (
    <AppShell>
      <PageHeader title="Healthy Food" />
      <main className="workspace-page workspace-split workspace-split--side gap-3 p-4">
        <section
          className="workspace-panel workspace-stack"
          aria-label="Restaurant search"
        >
          <h2 className="hidden text-xl font-semibold md:block">
            Search & filters
          </h2>
          <div className="grid gap-2">
            <button
              type="button"
              onClick={() =>
                center ? setRetry((count) => count + 1) : void locate()
              }
              disabled={loading}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-3 py-2 text-base font-extrabold text-primary-foreground disabled:opacity-50"
            >
              {center ? (
                <RefreshCw className="h-5 w-5 shrink-0" aria-hidden="true" />
              ) : (
                <MapPin className="h-5 w-5 shrink-0" aria-hidden="true" />
              )}{" "}
              {loading
                ? "Please wait…"
                : center
                  ? "Refresh results"
                  : "Use my location"}
            </button>
            <button
              type="button"
              onClick={() => setVegOnly((value) => !value)}
              aria-pressed={vegOnly}
              className={`flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 px-3 py-2 text-base font-extrabold ${
                vegOnly
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-card"
              }`}
            >
              <Leaf className="h-5 w-5 shrink-0" aria-hidden="true" />{" "}
              Vegetarian only
            </button>
          </div>

          <SearchArea
            onSelect={(point) => {
              locationRequest.current += 1;
              setError("");
              setCenter(point);
            }}
          />
        </section>
        <section
          className="workspace-stack min-w-0"
          aria-label="Restaurant results"
        >
          <h2 className="hidden text-xl font-semibold md:block">
            Restaurants nearby
          </h2>
          <p aria-live="polite" className="sr-only">
            {loading ? status : error || `${shown.length} restaurants found`}
          </p>

          {center && (
            <MapplsMap
              center={center}
              results={loading ? EMPTY_RESULTS : shown}
              zoom={12}
            />
          )}
          {loading && (
            <Card>
              <p
                role="status"
                className="flex items-center gap-2 text-base font-bold"
              >
                <LoaderCircle
                  className="size-5 shrink-0 motion-safe:animate-spin"
                  aria-hidden="true"
                />
                {status}
              </p>
            </Card>
          )}

          {!loading && error && (
            <div className="rounded-2xl border border-border bg-card p-3">
              <p
                role="alert"
                className="text-base font-semibold text-foreground"
              >
                {error}
              </p>
              <a
                href={mapplsNearbyLink(
                  vegOnly ? "vegetarian restaurant" : "FODRES",
                  center,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 block min-h-12 rounded-xl border p-2.5 text-center text-base font-bold"
              >
                Search restaurants in Mappls
              </a>
            </div>
          )}

          {!loading && !error && !center && (
            <p className="text-sm text-muted-foreground">
              Use your location or choose an area to find restaurants.
            </p>
          )}
          {!loading && !error && center && shown.length === 0 && (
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
            shown.map((place, index) => (
              <Card key={place.id}>
                <div className="flex items-start justify-between gap-3">
                  <p className="flex items-baseline gap-2 text-xl font-extrabold text-foreground">
                    <span className="inline-grid size-7 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                      {index + 1}
                    </span>
                    {place.name}
                  </p>
                </div>

                <p className="mt-1 text-base font-medium text-muted-foreground">
                  {place.address}
                </p>

                <div className="mt-2 flex flex-wrap items-center gap-4 text-lg font-semibold text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-5 w-5" aria-hidden="true" />{" "}
                    {place.distanceKm === null
                      ? "Distance unavailable"
                      : formatDistance(place.distanceKm)}
                  </span>
                </div>

                <div className="mt-4 grid gap-3">
                  <MapplsDirections place={place} />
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
        </section>
      </main>
    </AppShell>
  );
}
