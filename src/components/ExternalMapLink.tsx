import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { ExternalLink } from "lucide-react";
import {
  externalPlaceLink,
  externalAreaLink,
  mapsProvider,
  type MapsProvider,
} from "@/lib/external-maps";
import type { Coordinates } from "@/lib/nearby";

type Props = {
  place?: { position?: Coordinates | null; name?: string; address?: string };
  center?: Coordinates;
  zoom?: number;
  compact?: boolean;
  action?: "directions" | "search";
  label?: string;
};

export function ExternalMapLink({
  place,
  center,
  zoom = 14,
  compact = false,
  action = "directions",
  label,
}: Props) {
  const [device, setDevice] = useState<{
    provider: MapsProvider;
    native: boolean;
  }>({ provider: "google", native: false });
  useEffect(() => {
    setDevice({
      provider: mapsProvider({
        nativePlatform: Capacitor.getPlatform(),
        userAgent: navigator.userAgent,
        platform: navigator.platform,
        maxTouchPoints: navigator.maxTouchPoints,
      }),
      native: Capacitor.isNativePlatform(),
    });
  }, []);
  const providerName =
    device.provider === "apple" ? "Apple Maps" : "Google Maps";
  const link = place ? externalPlaceLink(device.provider, place, action) : null;
  const href = place
    ? link?.href
    : center
      ? externalAreaLink(device.provider, center, zoom)
      : null;
  if (!href) return null;
  return (
    <a
      href={href}
      target={device.native ? "_self" : "_blank"}
      rel="noopener noreferrer"
      className={
        compact
          ? "inline-flex min-h-11 items-center gap-2 font-semibold underline"
          : "flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-3 py-2 text-center font-bold text-primary-foreground"
      }
    >
      <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
      {label
        ? `${label} in ${providerName}`
        : link?.directions
          ? `Directions in ${providerName}`
          : `Open in ${providerName}`}
    </a>
  );
}
