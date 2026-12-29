import type { MapplsPlace } from "@/lib/mappls";
import { ExternalMapLink } from "@/components/ExternalMapLink";

/** Mappls finds places; the user's preferred map app handles navigation. */
export function MapplsDirections({ place }: { place: MapplsPlace }) {
  return <ExternalMapLink place={place} />;
}
