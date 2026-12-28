import { useEffect, useId, useState } from "react";
import { loadMapplsMap } from "@/lib/mappls";
import type { Coordinates } from "@/lib/nearby";

const DEFAULT_CENTER = { lat: 28.6139, lng: 77.209 };

export function MapplsMap({ center = DEFAULT_CENTER, places, onSelect, zoom = 14 }: {
  center?: Coordinates | undefined;
  places: readonly Coordinates[];
  zoom?: number;
  onSelect?: (point: Coordinates) => void;
}) {
  const id = `mappls-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [error, setError] = useState("");
  useEffect(() => {
    let cancelled = false;
    let dispose: (() => void) | undefined;
    setError("");
    void loadMapplsMap().then((sdk) => {
      if (cancelled) return;
      const map = new sdk.Map(id, { center, zoom });
      dispose = () => map.remove();
      if (onSelect) map.addListener("click", ({ lngLat }) => {
        if (!cancelled && lngLat && Number.isFinite(lngLat.lat) && Number.isFinite(lngLat.lng)) {
          onSelect({ lat: lngLat.lat, lng: lngLat.lng });
        }
      });
      map.addListener("load", () => {
        if (cancelled) return;
        places.forEach((position) => { new sdk.Marker({ map, position }); });
      });
    }).catch((error: Error) => { if (!cancelled) setError(error.message.startsWith("Maps are not configured") ? error.message : "Could not load the map. You can still use the place list or open Mappls."); });
    return () => { cancelled = true; dispose?.(); };
  }, [center, id, onSelect, places, zoom]);

  return <>
    <div id={id} hidden={Boolean(error)} className="h-[360px] w-full overflow-hidden rounded-3xl border-2 border-border" aria-label="Mappls map" />
    {error && <p role="status" className="rounded-2xl bg-muted p-4 font-bold">{error}</p>}
  </>;
}

