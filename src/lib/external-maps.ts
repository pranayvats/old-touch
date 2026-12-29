import type { Coordinates } from "./nearby";

export type MapsProvider = "apple" | "google";
type Device = {
  nativePlatform?: string;
  userAgent?: string;
  platform?: string;
  maxTouchPoints?: number;
};
type Destination = {
  position?: Coordinates | null;
  name?: string;
  address?: string;
};

/** iPad Safari can report a desktop Mac user agent. Real Macs use Google. */
export function mapsProvider(device: Device): MapsProvider {
  if (device.nativePlatform === "ios") return "apple";
  if (device.nativePlatform === "android") return "google";
  if (/iPhone|iPad|iPod/i.test(device.userAgent ?? "")) return "apple";
  if (
    /Mac/i.test(device.platform ?? device.userAgent ?? "") &&
    (device.maxTouchPoints ?? 0) > 1
  )
    return "apple";
  return "google";
}

function validCoordinates(point?: Coordinates | null): point is Coordinates {
  return (
    !!point &&
    Number.isFinite(point.lat) &&
    Number.isFinite(point.lng) &&
    Math.abs(point.lat) <= 90 &&
    Math.abs(point.lng) <= 180
  );
}

/** Mappls pins are not Google or Apple place IDs. Search by name/address if needed. */
export function externalPlaceLink(
  provider: MapsProvider,
  place: Destination,
  action: "directions" | "search" = "directions",
) {
  const point = validCoordinates(place.position) ? place.position : null;
  const text = [place.name?.trim(), place.address?.trim()]
    .filter(Boolean)
    .join(", ");
  const query = point ? `${point.lat},${point.lng}` : text;
  if (!query) return null;
  const directions = action === "directions" && !!point;
  const url = new URL(
    provider === "apple"
      ? "https://maps.apple.com/"
      : directions
        ? "https://www.google.com/maps/dir/"
        : "https://www.google.com/maps/search/",
  );
  if (provider === "apple") {
    url.searchParams.set(directions ? "daddr" : "q", query);
  } else {
    url.searchParams.set("api", "1");
    url.searchParams.set(directions ? "destination" : "query", query);
  }
  return { href: url.toString(), directions };
}

export function externalAreaLink(
  provider: MapsProvider,
  center: Coordinates,
  zoom = 14,
) {
  if (!validCoordinates(center)) return null;
  const point = `${center.lat},${center.lng}`;
  const url = new URL(
    provider === "apple"
      ? "https://maps.apple.com/"
      : "https://www.google.com/maps/@",
  );
  if (provider === "apple") {
    url.searchParams.set("ll", point);
    url.searchParams.set("z", String(zoom));
  } else {
    url.searchParams.set("api", "1");
    url.searchParams.set("map_action", "map");
    url.searchParams.set("center", point);
    url.searchParams.set("zoom", String(zoom));
  }
  return url.toString();
}
