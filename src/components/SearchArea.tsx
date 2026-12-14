import { useState } from "react";
import { MapplsMap } from "@/components/MapplsMap";
import type { Coordinates } from "@/lib/nearby";

const mapCenter = { lat: 22.5, lng: 79 };
const noMarkers: Coordinates[] = [];
const cities = [
  { name: "Noida", lat: 28.5355, lng: 77.391 },
  { name: "Ghaziabad", lat: 28.6692, lng: 77.4538 },
  { name: "New Delhi", lat: 28.6139, lng: 77.209 },
];

export function SearchArea({ onSelect }: { onSelect: (point: Coordinates) => void }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-3">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="min-h-12 w-full rounded-xl border-2 bg-card px-4 py-2 font-bold">
        {open ? "Close area picker" : "Choose an area instead"}
      </button>
      {open && <>
        <div className="flex flex-wrap gap-2">
          {cities.map(({ name, lat, lng }) => (
            <button key={name} type="button" onClick={() => { onSelect({ lat, lng }); setOpen(false); }} className="min-h-12 rounded-xl border-2 bg-card px-3 font-bold">
              {name}
            </button>
          ))}
        </div>
        <p>For another area, zoom in and tap the map.</p>
        <MapplsMap center={mapCenter} zoom={5} places={noMarkers} onSelect={(point) => { onSelect(point); setOpen(false); }} />
      </>}
    </div>
  );
}
