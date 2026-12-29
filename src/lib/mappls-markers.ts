import type { Coordinates } from "./nearby";
import type { MapplsPlace } from "./mappls-results";

type ResultMarker = { index: number; popupHtml: string };
export type CoordinateMarker = ResultMarker & { position: Coordinates };
export type PinMarker = ResultMarker & { pin: string };

function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character] ?? character,
  );
}

/** Never guess coordinates for a Mappls Pin. Use its documented marker plugin. */
export function planMapMarkers(results: readonly MapplsPlace[]) {
  const coordinateMarkers: CoordinateMarker[] = [];
  const pinMarkers: PinMarker[] = [];
  const seen = new Set<string>();
  results.forEach((place, i) => {
    const position = place.position;
    const pin = place.pin.trim();
    const validPin = /^[a-z0-9]{6}$/i.test(pin);
    const validPosition =
      !!position &&
      Number.isFinite(position.lat) &&
      Number.isFinite(position.lng) &&
      Math.abs(position.lat) <= 90 &&
      Math.abs(position.lng) <= 180;
    if (!validPosition && !validPin) return;
    const key = validPin ? pin.toLowerCase() : place.id;
    if (seen.has(key)) return;
    seen.add(key);
    const index = i + 1;
    const popupHtml = `<div style="color:#192820;background:#fff;padding:4px"><strong>${index}. ${escapeHtml(place.name)}</strong>${place.address ? `<p>${escapeHtml(place.address)}</p>` : ""}</div>`;
    if (validPosition) coordinateMarkers.push({ index, position, popupHtml });
    else pinMarkers.push({ index, pin, popupHtml });
  });
  return { coordinateMarkers, pinMarkers };
}

/** Visible, high-contrast numbers match the accessible result list. */
export function markerLabel(index: number) {
  return `<span style="display:grid;place-items:center;min-width:28px;height:28px;border:2px solid white;border-radius:50%;background:#176b45;color:white;font:700 14px sans-serif;box-shadow:0 1px 4px #0005">${index}</span>`;
}
