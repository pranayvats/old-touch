export type MapplsPlace = { id: string; name: string; address: string; phone: string | null; position: { lat: number; lng: number } | null; pin: string; distanceKm: number | null };

export function providerError(value: unknown): Error {
  const raw = typeof value === "string" ? value : "";
  if (/401|403|passport|unauthori[sz]ed|forbidden|invalid.{0,12}(token|key)|access denied/i.test(raw))
    return new Error("Mappls search access is unavailable. Please try again later.");
  if (/429|quota|rate limit/i.test(raw))
    return new Error("Mappls is busy. Please try again in a few minutes.");
  if (/timeout|timed out/i.test(raw))
    return new Error("Mappls took too long. Please try again.");
  return new Error("Mappls could not return places. Try again or open Mappls directly.");
}

function records(response: unknown, depth = 0): unknown[] {
  if (depth > 4) throw providerError("");
  if (Array.isArray(response)) return response;
  if (!response || typeof response !== "object") throw providerError(response);
  const data = response as Record<string, unknown>;
  if (data["error"]) throw providerError(data["error"]);
  for (const field of ["suggestedLocations", "suggested", "results", "data"]) {
    if (data[field] != null) return records(data[field], depth + 1);
  }
  if (data["placeName"] || data["name"]) return [data];
  throw providerError("");
}

const text = (value: unknown) => typeof value === "string" ? value.trim() : "";
const coordinate = (value: unknown) => typeof value === "number" || text(value) ? Number(value) : NaN;

export function readPlaces(response: unknown): MapplsPlace[] {
  const seen = new Set<string>();
  return records(response).flatMap((value) => {
    if (!value || typeof value !== "object") return [];
    const row = value as Record<string, unknown>;
    const lat = coordinate(row["latitude"] ?? row["lat"]);
    const lng = coordinate(row["longitude"] ?? row["lng"] ?? row["lon"]);
    const name = text(row["placeName"] ?? row["name"]) || text(row["placeAddress"]);
    const position = Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
    const pin = text(row["mapplsPin"] ?? row["eLoc"]);
    if (!name || (!position && !pin)) return [];
    const id = pin || `${lat},${lng},${name}`;
    if (seen.has(id)) return [];
    seen.add(id);
    const distance = coordinate(row["distance"]);
    const phone = text(row["phone"] ?? row["phoneNo"]) || text(row["mobileNo"]) || text(row["landlineNo"]);
    return [{ id, name, address: text(row["placeAddress"] ?? row["address"]), position, pin, distanceKm: Number.isFinite(distance) && distance >= 0 ? distance / 1000 : null, phone: phone || null }];
  });
}
