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
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [error, setError] = useState("");

  return (
    <div className="space-y-3">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="min-h-12 w-full rounded-xl border-2 bg-card px-4 py-2 font-bold">
        {open ? "Close area picker" : "Choose an area"}
      </button>
      {open && <>
        <div className="flex flex-wrap gap-2">
          {cities.map(({ name, lat, lng }) => (
            <button key={name} type="button" onClick={() => { onSelect({ lat, lng }); setOpen(false); }} className="min-h-12 rounded-xl border-2 bg-card px-3 font-bold">
              {name}
            </button>
          ))}
        </div>
        <p>For another area, tap the map or enter coordinates.</p>
        <form className="grid gap-2" onSubmit={(event) => {
          event.preventDefault();
          const lat = Number(latitude.trim()), lng = Number(longitude.trim());
          if (!latitude.trim() || !longitude.trim() || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
            setError("Enter a valid latitude and longitude."); return;
          }
          setError(""); onSelect({ lat, lng }); setOpen(false);
        }}>
          <label>Latitude <input className="w-full rounded-xl border-2 bg-card p-3" type="number" step="any" inputMode="decimal" value={latitude} onChange={(e) => setLatitude(e.target.value)} /></label>
          <label>Longitude <input className="w-full rounded-xl border-2 bg-card p-3" type="number" step="any" inputMode="decimal" value={longitude} onChange={(e) => setLongitude(e.target.value)} /></label>
          {error && <p role="alert">{error}</p>}
          <button className="min-h-12 rounded-xl bg-primary p-3 font-bold text-primary-foreground">Use these coordinates</button>
        </form>
        <MapplsMap center={mapCenter} zoom={5} places={noMarkers} onSelect={(point) => { onSelect(point); setOpen(false); }} />
      </>}
    </div>
  );
}

