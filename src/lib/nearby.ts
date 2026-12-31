import { Capacitor } from "@capacitor/core";
import type { GeolocationPlugin } from "@capacitor/geolocation";

export type Coordinates = { lat: number; lng: number };

type LocationResult = { coords: { latitude: number; longitude: number } };
type NativeLocation = Pick<
  GeolocationPlugin,
  "checkPermissions" | "requestPermissions" | "getCurrentPosition"
>;

/** Wait for the actual Android permission dialog before starting the GPS timeout. */
export async function getNativePosition(plugin: NativeLocation): Promise<LocationResult> {
  let permission = await plugin.checkPermissions();
  if (permission.location !== "granted" && permission.coarseLocation !== "granted") {
    permission = await plugin.requestPermissions({ permissions: ["location"] });
  }
  if (permission.location !== "granted" && permission.coarseLocation !== "granted") {
    throw { code: 1 };
  }
  const precise = permission.location === "granted";
  try {
    return await plugin.getCurrentPosition({
      enableHighAccuracy: precise,
      maximumAge: 60000,
      timeout: 10000,
    });
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error ? error.code : undefined;
    if (code !== "OS-PLUG-GLOC-0010" && code !== "OS-PLUG-GLOC-0002") throw error;
    return plugin.getCurrentPosition({
      enableHighAccuracy: precise,
      maximumAge: 0,
      timeout: 18000,
    });
  }
}

/** Native permission and GPS on Android/iOS; browser geolocation on the website. */
export async function getCurrentPosition(): Promise<LocationResult> {
  if (Capacitor.isNativePlatform()) {
    const { Geolocation } = await import("@capacitor/geolocation");
    return getNativePosition(Geolocation);
  }
  if (!navigator.geolocation) throw new Error("This device cannot share your location.");
  const attempt = (highAccuracy: boolean, timeout: number) =>
    new Promise<GeolocationPosition>((resolve, reject) => {
      let settled = false;
      const finish = (callback: () => void) => {
        if (settled) return;
        settled = true;
        callback();
      };
      try {
        navigator.geolocation.getCurrentPosition(
          (position) => finish(() => resolve(position)),
          (error) => finish(() => reject(error)),
          { enableHighAccuracy: highAccuracy, maximumAge: highAccuracy ? 0 : 60000, timeout },
        );
      } catch (error) {
        finish(() => reject(error));
      }
    });
  try {
    return await attempt(false, 7000);
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error ? error.code : undefined;
    if (code !== 2 && code !== 3) throw error;
    return attempt(true, 10000);
  }
}

/** Turns any location failure into a sentence an older adult can act on. */
export function describeLocationError(error: unknown): string {
  const code = error && typeof error === "object" && "code" in error ? error.code : undefined;
  if (code === 1 || code === "OS-PLUG-GLOC-0003" || code === "OS-PLUG-GLOC-0008") {
    return "Location access is off. Allow it in phone settings, or choose an area.";
  }
  if (
    code === 2 ||
    code === "OS-PLUG-GLOC-0007" ||
    code === "OS-PLUG-GLOC-0009" ||
    code === "OS-PLUG-GLOC-0017"
  ) {
    return "Turn on location (GPS), then try again.";
  }
  if (code === 3 || code === "OS-PLUG-GLOC-0010")
    return "Location took too long. Try again or choose an area.";
  return "Could not find your location. Try again or choose an area.";
}

/** Distance in kilometres between two points. */
export function distanceKm(a: Coordinates, b: Coordinates) {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const earth = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.sin(dLng / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  return 2 * earth * Math.asin(Math.sqrt(h));
}

export function formatDistance(km: number) {
  if (!Number.isFinite(km)) return "";
  if (km < 1) return `${Math.round(km * 1000)} m away`;
  return `${km.toFixed(1)} km away`;
}
