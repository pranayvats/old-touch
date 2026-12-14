import type { Coordinates } from "./nearby";

type MapInstance = {
  addListener: (event: string, callback: (event: { lngLat?: Coordinates }) => void) => void;
  remove: () => void;
};
type MapplsSdk = {
  Map: new (id: string, options: { center: Coordinates; zoom: number }) => MapInstance;
  Marker: new (options: { map: MapInstance; position: Coordinates }) => unknown;
  nearby: (options: { keywords: string; refLocation: [number, number]; geolocation: boolean }, callback: (result: unknown) => void) => unknown;
  search: new (query: string, options: { geolocation: boolean }, callback: (result: unknown) => void) => unknown;
};

export type MapplsPlace = { id: string; name: string; address: string; phone: string | null; position: Coordinates | null; pin: string; distanceKm: number | null };

let sdkPromise: Promise<MapplsSdk> | undefined;

function loadScript(url: string) {
  return new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    const timeout = window.setTimeout(() => fail(), 15000);
    const fail = () => {
      window.clearTimeout(timeout);
      script.remove();
      reject(new Error("Mappls could not load. Please try again."));
    };
    script.src = url;
    script.onload = () => { window.clearTimeout(timeout); resolve(); };
    script.onerror = fail;
    document.head.append(script);
  });
}

export function loadMappls(): Promise<MapplsSdk> {
  const key = import.meta.env["VITE_MAPPLS_WEB_KEY"]?.trim();
  if (!key) return Promise.reject(new Error("Mappls is unavailable on this deployment."));
  if (!sdkPromise) {
    const params = new URLSearchParams({ v: "3.0", access_token: key });
    sdkPromise = (async () => {
      const sdk = () => (window as Window & { mappls?: MapplsSdk }).mappls;
      if (!sdk()?.Map) await loadScript(`https://sdk.mappls.com/map/sdk/web?${params}`);
      if (!sdk()?.nearby || !sdk()?.search) {
        params.set("libraries", "nearby,search");
        await loadScript(`https://sdk.mappls.com/map/sdk/plugins?${params}`);
      }
      const loaded = sdk();
      if (!loaded?.Map || !loaded.nearby || !loaded.search) {
        throw new Error("Mappls maps and search could not load.");
      }
      return loaded;
    })().catch((error) => {
      sdkPromise = undefined;
      throw error;
    });
  }
  return sdkPromise;
}

function records(response: unknown): unknown[] {
  if (Array.isArray(response)) return response;
  if (!response || typeof response !== "object") throw new Error("Mappls could not return places.");
  const data = response as Record<string, unknown>;
  for (const field of ["suggestedLocations", "results", "data"]) {
    if (data[field] != null) return records(data[field]);
  }
  throw new Error("Mappls could not return places.");
}

const text = (value: unknown) => typeof value === "string" ? value.trim() : "";
const coordinate = (value: unknown) =>
  typeof value === "number" || text(value) ? Number(value) : NaN;

function readPlaces(response: unknown): MapplsPlace[] {
  return records(response).flatMap((value) => {
    if (!value || typeof value !== "object") return [];
    const row = value as Record<string, unknown>;
    const lat = coordinate(row["latitude"] ?? row["lat"]);
    const lng = coordinate(row["longitude"] ?? row["lng"] ?? row["lon"]);
    const name = text(row["placeName"] ?? row["name"]) || text(row["placeAddress"]);
    const position = Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
    const pin = text(row["mapplsPin"] ?? row["eLoc"]);
    if (!name || (!position && !pin)) return [];
    const distance = coordinate(row["distance"]);
    return [{
      id: pin || `${lat},${lng},${name}`,
      name,
      address: text(row["placeAddress"] ?? row["address"]),
      position,
      pin,
      distanceKm: Number.isFinite(distance) && distance >= 0 ? distance / 1000 : null,
      phone: text(row["phone"] ?? row["phoneNo"]) || null,
    }];
  });
}

function requestPlaces(start: (callback: (result: unknown) => void) => void) {
  return new Promise<MapplsPlace[]>((resolve, reject) => {
    const timeout = window.setTimeout(() => reject(new Error("Mappls search timed out. Please try again.")), 14000);
    try {
      start((result) => {
        window.clearTimeout(timeout);
        try { resolve(readPlaces(result)); } catch (error) { reject(error); }
      });
    } catch (error) {
      window.clearTimeout(timeout);
      reject(error);
    }
  });
}

export async function findMapplsNearby(keywords: string, center: Coordinates) {
  const sdk = await loadMappls();
  return requestPlaces((callback) => {
    sdk.nearby({ keywords, refLocation: [center.lat, center.lng], geolocation: false }, callback);
  });
}

export async function findMapplsPlaces(query: string) {
  const sdk = await loadMappls();
  return requestPlaces((callback) => { new sdk.search(query, { geolocation: false }, callback); });
}
