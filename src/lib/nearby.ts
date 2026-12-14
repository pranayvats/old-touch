export type Coordinates = { lat: number; lng: number };

/** Asks the browser for the current position with a friendly timeout. */
export function getCurrentPosition(): Promise<GeolocationPosition> {
  if (!navigator.geolocation) {
    return Promise.reject(new Error("This device cannot share your location."));
  }
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (callback: (value: any) => void, value: unknown) => {
      if (settled) return;
      settled = true;
      callback(value);
    };
    const timer = window.setTimeout(
      () =>
        finish(
          reject,
          new Error(
            "Finding your location is taking too long. Check your location permission and press Try again.",
          ),
        ),
      9000,
    );
    navigator.geolocation.getCurrentPosition(
      (position) => {
        window.clearTimeout(timer);
        finish(resolve, position);
      },
      (error) => {
        window.clearTimeout(timer);
        finish(reject, error);
      },
      { enableHighAccuracy: false, maximumAge: 60000, timeout: 8000 },
    );
  });
}

/** Turns any location failure into a sentence an older adult can act on. */
export function describeLocationError(error: unknown): string {
  if (
    typeof GeolocationPositionError !== "undefined" &&
    error instanceof GeolocationPositionError
  ) {
    if (error.code === error.PERMISSION_DENIED) {
      return "Old Touch does not have permission to see your location. Allow location in your phone or browser settings, then press Try again.";
    }
    if (error.code === error.POSITION_UNAVAILABLE) {
      return "Your location could not be found. Turn on location (GPS) and press Try again.";
    }
    return "Finding your location took too long. Press Try again.";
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
