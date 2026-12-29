import { useEffect, useId, useRef, useState } from "react";
import { loadMapplsMap, type MapInstance, type MapMarker } from "@/lib/mappls";
import type { Coordinates } from "@/lib/nearby";

const DEFAULT_CENTER = { lat: 28.6139, lng: 77.209 };
type MapState = "loading" | "ready" | "unavailable";

export function MapplsMap({
  center = DEFAULT_CENTER,
  places,
  onSelect,
  zoom = 14,
}: {
  center?: Coordinates | undefined;
  places: readonly Coordinates[];
  zoom?: number;
  onSelect?: (point: Coordinates) => void;
}) {
  const id = `mappls-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [state, setState] = useState<MapState>("loading");
  const [retry, setRetry] = useState(0);
  const holder = useRef<HTMLDivElement>(null);
  const currentMap = useRef<MapInstance | null>(null);
  const markers = useRef<MapMarker[]>([]);
  const sdkRef = useRef<Awaited<ReturnType<typeof loadMapplsMap>> | null>(null);
  const select = useRef(onSelect);
  const selectable = !!onSelect;
  useEffect(() => {
    select.current = onSelect;
  }, [onSelect]);

  // Recreate only when the actual center or zoom changes, not while results
  // arrive, the search field updates or a parent supplies a new callback.
  useEffect(() => {
    let cancelled = false;
    let loaded = false;
    let map: MapInstance | undefined;
    const element = holder.current;
    setState("loading");
    if (element) element.hidden = false;
    const cleanupMap = () => {
      for (const marker of markers.current) {
        try {
          marker.remove?.();
        } catch {
          /* SDK already disposed */
        }
      }
      markers.current = [];
      if (map) {
        try {
          map.remove();
        } catch {
          /* SDK already disposed */
        }
      }
      map = undefined;
      currentMap.current = null;
      sdkRef.current = null;
    };
    const fail = () => {
      if (cancelled) return;
      cancelled = true;
      window.clearTimeout(timer);
      cleanupMap();
      setState("unavailable");
    };
    const timer = window.setTimeout(fail, 22000);
    void loadMapplsMap()
      .then((sdk) => {
        if (cancelled || !element) return;
        sdkRef.current = sdk;
        map = new sdk.Map(id, {
          center: { lat: center.lat, lng: center.lng },
          zoom,
          geolocation: false,
        });
        currentMap.current = map;
        map.addListener("load", () => {
          if (cancelled) return;
          loaded = true;
          window.clearTimeout(timer);
          setState("ready");
          map?.resize?.();
        });
        map.addListener("webglcontextlost", fail);
        // A transient individual tile error should not hide a working map.
        // If the whole map cannot finish loading, the timeout handles it.
        if (selectable)
          map.addListener("click", (event) => {
            const point = event?.lngLat ?? event?.latlng;
            if (
              !cancelled &&
              loaded &&
              point &&
              Number.isFinite(point.lat) &&
              Number.isFinite(point.lng)
            )
              select.current?.({ lat: point.lat, lng: point.lng });
          });
      })
      .catch(fail);
    const observer =
      typeof ResizeObserver !== "undefined" && element
        ? new ResizeObserver(() => {
            if (!cancelled && loaded) currentMap.current?.resize?.();
          })
        : undefined;
    if (element) observer?.observe(element);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      observer?.disconnect();
      cleanupMap();
    };
  }, [center.lat, center.lng, id, retry, selectable, zoom]);

  useEffect(() => {
    if (state !== "ready" || !currentMap.current || !sdkRef.current) return;
    const map = currentMap.current;
    const sdk = sdkRef.current;
    for (const marker of markers.current) {
      try {
        marker.remove?.();
      } catch {
        /* SDK already disposed */
      }
    }
    markers.current = [];
    for (const position of places) {
      try {
        markers.current.push(new sdk.Marker({ map, position }));
      } catch {
        /* A bad marker must not break the map or the results list. */
      }
    }
  }, [places, state]);

  return (
    <section className="space-y-2">
      <div className="relative">
        <div
          ref={holder}
          id={id}
          hidden={state === "unavailable"}
          className="relative h-[280px] w-full overflow-hidden rounded-2xl border md:h-[360px]"
          aria-label="Mappls map"
          aria-busy={state === "loading"}
        />
        {state === "loading" && (
          <div
            role="status"
            className="pointer-events-none absolute inset-0 grid place-items-center rounded-2xl bg-card/90"
          >
            <span className="font-semibold text-muted-foreground">
              Loading map…
            </span>
          </div>
        )}
      </div>
      {state === "unavailable" && (
        <div className="space-y-2 rounded-xl border bg-card p-3">
          <p role="status">
            The map is unavailable. You can still use search results
            {selectable ? " or choose an area above." : "."}
          </p>
          <button
            type="button"
            onClick={() => {
              setState("loading");
              setRetry((x) => x + 1);
            }}
            className="min-h-11 rounded-xl border px-3 font-semibold"
          >
            Try map again
          </button>
        </div>
      )}
    </section>
  );
}
