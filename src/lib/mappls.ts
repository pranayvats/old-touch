import type { Coordinates } from "./nearby";
import { readPlaces, providerError, type MapplsPlace } from "./mappls-results";
export type { MapplsPlace } from "./mappls-results";

export type MapMarker = {
  remove?: () => void;
  fitbounds?: (options: { padding: number }) => void;
};

export type MapInstance = {
  addListener: (
    event: string,
    callback: (event: { lngLat?: Coordinates; latlng?: Coordinates }) => void,
  ) => void;
  remove: () => void;
  resize?: () => void;
};
type MapplsSdk = {
  Map: new (
    id: string,
    options: { center: Coordinates; zoom: number; geolocation?: boolean },
  ) => MapInstance;
  Marker: new (options: {
    map: MapInstance;
    position: Coordinates;
    html?: string;
    popupHtml?: string;
    popupOptions?: boolean;
  }) => MapMarker;
  pinMarker?: (
    options: {
      map: MapInstance;
      pin: string[];
      html: string[];
      popupHtml: string[];
    },
    callback: (data: unknown) => void,
  ) => MapMarker;
  remove?: (options: { map: MapInstance; layer: MapMarker }) => void;
  fitBounds?: new (options: {
    map: MapInstance;
    cType: number;
    bounds: [number, number][];
    options: { padding: number; duration: number };
  }) => unknown;
  nearby: (
    options: {
      keywords: string;
      refLocation: [number, number] | string;
      geolocation: boolean;
    },
    callback: (result: unknown) => void,
  ) => unknown;
  search: new (
    query: string,
    options: { geolocation: boolean },
    callback: (result: unknown) => void,
  ) => unknown;
};

let mapPromise: Promise<MapplsSdk> | undefined;
let sdkPromise: Promise<MapplsSdk> | undefined;
let pinPromise: Promise<MapplsSdk> | undefined;

function loadScript(url: string) {
  return new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    const timeout = window.setTimeout(() => fail(), 15000);
    const fail = () => {
      window.clearTimeout(timeout);
      script.remove();
      reject(new Error("Mappls could not load. Please try again."));
    };
    script.referrerPolicy = "origin";
    script.src = url;
    script.onload = () => {
      window.clearTimeout(timeout);
      resolve();
    };
    script.onerror = fail;
    document.head.append(script);
  });
}

function getKey() {
  return import.meta.env["VITE_MAPPLS_WEB_KEY"]?.trim();
}
const getSdk = () => (window as Window & { mappls?: MapplsSdk }).mappls;

function waitForMapSdk(): Promise<MapplsSdk> {
  return new Promise((resolve, reject) => {
    const started = performance.now();
    const check = () => {
      const sdk = getSdk();
      if (typeof sdk?.Map === "function") resolve(sdk);
      else if (performance.now() - started >= 6000)
        reject(new Error("Mappls map SDK is not ready."));
      else window.setTimeout(check, 100);
    };
    check();
  });
}

export function loadMapplsMap(): Promise<MapplsSdk> {
  const key = getKey();
  if (!key)
    return Promise.reject(
      new Error(
        "Maps are not configured in this app build. Please install an updated version.",
      ),
    );
  if (!mapPromise) {
    const params = new URLSearchParams({
      v: "3.0",
      access_token: key,
      layer: "vector",
    });
    mapPromise = (async () => {
      if (!getSdk()?.Map)
        await loadScript(`https://sdk.mappls.com/map/sdk/web?${params}`);
      return waitForMapSdk();
    })().catch((error) => {
      mapPromise = undefined;
      throw error;
    });
  }
  return mapPromise;
}

export function loadMappls(method: "nearby" | "search"): Promise<MapplsSdk> {
  const key = getKey();
  if (!key)
    return Promise.reject(
      new Error(
        "Maps are not configured in this app build. Please install an updated version.",
      ),
    );
  const available = getSdk();
  if (available?.[method]) return Promise.resolve(available);
  if (!sdkPromise) {
    const params = new URLSearchParams({
      v: "3.0",
      access_token: key,
      libraries: "nearby,search",
    });
    sdkPromise = (async () => {
      // Initialize the SDK, not a WebGL map; search does not require a map instance.
      await loadMapplsMap().catch(() => undefined);
      if (!getSdk()?.nearby || !getSdk()?.search) {
        await loadScript(`https://sdk.mappls.com/map/sdk/plugins?${params}`);
      }
      const loaded = getSdk();
      if (!loaded?.nearby && !loaded?.search)
        throw new Error("Mappls place search could not load.");
      return loaded;
    })().finally(() => {
      sdkPromise = undefined;
    });
  }
  return sdkPromise;
}

/** The documented marker plugin renders Mappls Pins without inventing coordinates.
 * Reuse the search plugin if it already exposes pinMarker. */
export function loadMapplsPinMarkers(): Promise<MapplsSdk> {
  if (getSdk()?.pinMarker) return Promise.resolve(getSdk()!);
  if (!pinPromise) {
    pinPromise = (async () => {
      await loadMapplsMap();
      if (sdkPromise) await sdkPromise.catch(() => undefined);
      if (!getSdk()?.pinMarker) {
        const key = getKey();
        if (!key) throw new Error("Mappls is not configured.");
        const params = new URLSearchParams({ v: "3.0", access_token: key });
        await loadScript(`https://sdk.mappls.com/map/sdk/plugins?${params}`);
      }
      const sdk = getSdk();
      if (typeof sdk?.pinMarker !== "function")
        throw new Error("Mappls pin markers are unavailable.");
      return sdk;
    })().catch((error) => {
      pinPromise = undefined;
      throw error;
    });
  }
  return pinPromise;
}

function requestPlaces(start: (callback: (result: unknown) => void) => void) {
  return new Promise<MapplsPlace[]>((resolve, reject) => {
    const timeout = window.setTimeout(
      () => reject(new Error("Mappls search timed out. Please try again.")),
      14000,
    );
    try {
      start((result) => {
        window.clearTimeout(timeout);
        try {
          resolve(readPlaces(result));
        } catch (error) {
          reject(error);
        }
      });
    } catch (error) {
      window.clearTimeout(timeout);
      reject(providerError(error instanceof Error ? error.message : error));
    }
  });
}

export async function findMapplsNearby(keywords: string, center: Coordinates) {
  const sdk = await loadMappls("nearby");
  if (!sdk.nearby)
    throw new Error(
      "Mappls nearby search is unavailable. Open Mappls directly.",
    );
  const categoryNames: Record<string, string> = {
    HLSHSP: "hospital",
    HLSCHM: "pharmacy",
    FODRES: "restaurant",
  };
  const query = categoryNames[keywords] ?? keywords;
  // The standalone plugin supports ordinary search terms; avoid passing a raw
  // category code as free text. Retain the documented coordinate pair.
  return requestPlaces((callback) => {
    sdk.nearby(
      {
        keywords: query,
        refLocation: [center.lat, center.lng],
        geolocation: false,
      },
      callback,
    );
  });
}

export async function findMapplsPlaces(query: string) {
  const sdk = await loadMappls("search");
  if (!sdk.search)
    throw new Error(
      "Mappls address search is unavailable. Enter the address manually.",
    );
  return requestPlaces((callback) => {
    new sdk.search(query, { geolocation: false }, callback);
  });
}
