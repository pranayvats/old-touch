import { useEffect, useId, useRef, useState } from "react";
import {
  loadMapplsMap,
  loadMapplsPinMarkers,
  type MapplsPlace,
  type MapInstance,
  type MapMarker,
} from "@/lib/mappls";
import { planMapMarkers, markerLabel } from "@/lib/mappls-markers";
import type { Coordinates } from "@/lib/nearby";

const NO_COORDINATES: readonly Coordinates[] = [];
const NO_RESULTS: readonly MapplsPlace[] = [];
const DEFAULT_CENTER = { lat: 28.6139, lng: 77.209 };
type MapState = "loading" | "ready" | "unavailable";

export function MapplsMap({
  center = DEFAULT_CENTER,
  places = NO_COORDINATES,
  results = NO_RESULTS,
  onSelect,
  zoom = 14,
}: {
  center?: Coordinates | undefined;
  places?: readonly Coordinates[];
  results?: readonly MapplsPlace[];
  zoom?: number;
  onSelect?: (point: Coordinates) => void;
}) {
  const id = `mappls-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [state, setState] = useState<MapState>("loading");
  const [retry, setRetry] = useState(0);
  const [markerStatus, setMarkerStatus] = useState("");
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
          if (marker.remove) marker.remove();
          else if (map) sdkRef.current?.remove?.({ map, layer: marker });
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
    let cancelled = false;
    let pinLayer: MapMarker | undefined;
    let timer: number | undefined;
    const remove = (marker: MapMarker) => {
      try {
        if (marker.remove) marker.remove();
        else sdk.remove?.({ map, layer: marker });
      } catch {
        /* SDK already disposed */
      }
    };
    markers.current.forEach(remove);
    markers.current = [];
    setMarkerStatus("");
    const plan = planMapMarkers(results);
    const active = () => !cancelled && currentMap.current === map;
    for (const position of places) {
      try {
        markers.current.push(new sdk.Marker({ map, position }));
      } catch {
        /* picker remains usable */
      }
    }
    let failedCoordinates = false;
    for (const marker of plan.coordinateMarkers) {
      try {
        markers.current.push(
          new sdk.Marker({
            map,
            position: marker.position,
            html: markerLabel(marker.index),
            popupHtml: marker.popupHtml,
            popupOptions: true,
          }),
        );
      } catch {
        failedCoordinates = true;
      }
    }
    if (failedCoordinates)
      setMarkerStatus(
        "Some places could not be marked. You can still use the list below.",
      );
    if (
      plan.coordinateMarkers.length > 0 &&
      !plan.pinMarkers.length &&
      sdk.fitBounds
    ) {
      try {
        const Fit = sdk.fitBounds;
        const bounds: [number, number][] = [
          [center.lng, center.lat],
          ...plan.coordinateMarkers.map(
            ({ position }) => [position.lng, position.lat] as [number, number],
          ),
        ];
        new Fit({
          map,
          cType: 0,
          bounds,
          options: { padding: 40, duration: 0 },
        });
      } catch {
        /* Keep the existing map view */
      }
    }
    if (plan.pinMarkers.length) {
      setMarkerStatus("Adding places to the map…");
      timer = window.setTimeout(() => {
        if (active())
          setMarkerStatus(
            "Some places may not appear on the map. Use the list below.",
          );
      }, 18000);
      void loadMapplsPinMarkers()
        .then((plugin) => {
          if (!active()) return;
          pinLayer = plugin.pinMarker!(
            {
              map,
              pin: plan.pinMarkers.map((m) => m.pin),
              html: plan.pinMarkers.map((m) => markerLabel(m.index)),
              popupHtml: plan.pinMarkers.map((m) => m.popupHtml),
            },
            (data) => {
              // Callbacks may arrive after the next search or unmount.
              queueMicrotask(() => {
                if (!active()) {
                  if (pinLayer) remove(pinLayer);
                  return;
                }
                window.clearTimeout(timer);
                const failure =
                  data &&
                  typeof data === "object" &&
                  ("error" in data ||
                    ("statusCode" in data && Number(data.statusCode) >= 400));
                if (failure || failedCoordinates) {
                  setMarkerStatus(
                    "Some places could not be marked. You can still use the list below.",
                  );
                  return;
                }
                setMarkerStatus("");
                if (!plan.coordinateMarkers.length) {
                  try {
                    pinLayer?.fitbounds?.({ padding: 40 });
                  } catch {
                    /* keep current view */
                  }
                }
              });
            },
          );
          if (pinLayer) markers.current.push(pinLayer);
        })
        .catch(() => {
          if (!active()) return;
          window.clearTimeout(timer);
          setMarkerStatus(
            "Some places could not be marked. You can still use the list below.",
          );
        });
    }
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (currentMap.current === map) {
        markers.current.forEach(remove);
        markers.current = [];
      }
    };
  }, [places, results, state, center.lat, center.lng]);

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
      {state === "ready" && markerStatus && (
        <p role="status" className="text-sm text-muted-foreground">
          {markerStatus}
        </p>
      )}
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
