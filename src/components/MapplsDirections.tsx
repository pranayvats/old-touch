import { PlaceDirections } from "@/components/PlaceDirections";
import type { Coordinates } from "@/lib/nearby";
import type { MapplsPlace } from "@/lib/mappls";

export function MapplsDirections({ origin, place }: { origin: Coordinates; place: MapplsPlace }) {
  const destination = place.position ? `${place.position.lat},${place.position.lng}` : place.pin;
  const route = new URLSearchParams({ places: `${origin.lat},${origin.lng};${destination}` });
  return (
    <div className="grid gap-2">
      <a href={`https://mappls.com/direction?${route}`} target="_blank" rel="noopener noreferrer" className="flex min-h-14 items-center justify-center rounded-2xl bg-primary px-4 py-2 text-center text-lg font-bold text-primary-foreground">
        Open in Mappls
      </a>
      {place.position && <PlaceDirections place={place.position} />}
    </div>
  );
}
