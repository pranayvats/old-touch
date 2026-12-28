export type Coordinates = { lat: number; lng: number };

/** Try a quick cached/network fix first, then GPS if the provider times out. */
export async function getCurrentPosition(): Promise<GeolocationPosition> {
  if (!navigator.geolocation) throw new Error("This device cannot share your location.");
  const attempt = (highAccuracy: boolean, timeout: number) => new Promise<GeolocationPosition>((resolve, reject) => {
    let settled = false;
    const finish = (callback: () => void) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      callback();
    };
    const timer = window.setTimeout(() => finish(() => reject({ code: 3 })), timeout + 500);
    try {
      navigator.geolocation.getCurrentPosition(
        position => finish(() => resolve(position)),
        error => finish(() => reject(error)),
        { enableHighAccuracy: highAccuracy, maximumAge: highAccuracy ? 0 : 60000, timeout },
      );
    } catch (error) { finish(() => reject(error)); }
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
  if (
    error !== null && typeof error === "object" && "code" in error
  ) {
    if (error.code === 1) {
      return "Old Touch does not have permission to see your location. Allow location in your phone or browser settings, then press Try again.";
    }
    if (error.code === 2) {
      return "Your location could not be found. Turn on location (GPS) and press Try again.";
    }
    return "Your device took too long to share its location. Choose an area instead.";
  }
  return error instanceof Error
    ? error.message
    : "Your location could not be found.";
}

/** Distance in kilometres between two points. */
export function distanceKm(a: Coordinates, b: Coordinates) {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const earth = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.sin(dLng / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  return 2 * earth * Math.asin(Math.sqrt(h));
}

export function formatDistance(km: number) {
  if (!Number.isFinite(km)) return "";
  if (km < 1) return `${Math.round(km * 1000)} m away`;
  return `${km.toFixed(1)} km away`;
}

