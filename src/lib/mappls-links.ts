import type { Coordinates } from "./nearby";

const labels: Record<string, string> = {
  HLSHSP: "hospitals",
  HLSCHM: "pharmacy",
  FODRES: "restaurants",
  "community centre": "community centre",
  "vegetarian restaurant": "vegetarian restaurant",
};
export function mapplsNearbyLink(keyword: string, center?: Coordinates) {
  if (!center) return "https://mappls.com/";
  const category = labels[keyword] ?? keyword;
  return `https://mappls.com/${encodeURIComponent(category)}/near/${center.lat},${center.lng}`;
}
