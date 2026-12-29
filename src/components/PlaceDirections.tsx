import { ExternalMapLink } from "@/components/ExternalMapLink";

export function PlaceDirections({
  place,
}: {
  place: { lat: number; lng: number };
}) {
  return <ExternalMapLink place={{ position: place }} />;
}
