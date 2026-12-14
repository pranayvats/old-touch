export function PlaceDirections({ place }: { place: { lat: number; lng: number } }) {
  const destination = encodeURIComponent(`${place.lat},${place.lng}`);
  const button = "flex min-h-14 items-center justify-center rounded-2xl px-4 py-2 text-center text-lg font-bold";

  return (
    <div className="grid gap-2">
      <a
        href={`https://www.google.com/maps/dir/?api=1&destination=${destination}`}
        target="_blank"
        rel="noopener noreferrer"
        className={`${button} bg-primary text-primary-foreground`}
      >
        Open in Google Maps
      </a>
      <a
        href={`https://maps.apple.com/directions?destination=${destination}`}
        target="_blank"
        rel="noopener noreferrer"
        className={`${button} border-2 border-border bg-background text-foreground`}
      >
        Open in Apple Maps
      </a>
    </div>
  );
}
