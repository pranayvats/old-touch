import test from "node:test";
import assert from "node:assert/strict";
import {
  mapsProvider,
  externalPlaceLink,
  externalAreaLink,
} from "../src/lib/external-maps.ts";

test("uses Apple Maps only for iOS and iPadOS, including desktop-mode iPads", () => {
  assert.equal(mapsProvider({ nativePlatform: "ios" }), "apple");
  assert.equal(
    mapsProvider({ nativePlatform: "android", userAgent: "iPhone" }),
    "google",
  );
  assert.equal(mapsProvider({ userAgent: "Mozilla iPhone Safari" }), "apple");
  assert.equal(
    mapsProvider({ platform: "MacIntel", maxTouchPoints: 5 }),
    "apple",
  );
  assert.equal(
    mapsProvider({ platform: "MacIntel", maxTouchPoints: 0 }),
    "google",
  );
  assert.equal(mapsProvider({ userAgent: "Android" }), "google");
  assert.equal(mapsProvider({ platform: "Win32" }), "google");
});
test("uses exact destination coordinates for directions, without sending current location", () => {
  const place = { position: { lat: 28.5, lng: 77.3 }, name: "Hospital" };
  const google = externalPlaceLink("google", place);
  const apple = externalPlaceLink("apple", place);
  assert.equal(google.directions, true);
  assert.equal(apple.directions, true);
  const g = new URL(google.href),
    a = new URL(apple.href);
  assert.equal(g.hostname, "www.google.com");
  assert.equal(g.pathname, "/maps/dir/");
  assert.equal(g.searchParams.get("api"), "1");
  assert.equal(g.searchParams.get("destination"), "28.5,77.3");
  assert.equal(g.searchParams.has("origin"), false);
  assert.equal(a.hostname, "maps.apple.com");
  assert.equal(a.searchParams.get("daddr"), "28.5,77.3");
});
test("pin-only results search by name and address without pretending an exact route", () => {
  const place = {
    position: null,
    name: "A&B clinic",
    address: "Sector 10, Noida",
    pin: "MAP123",
  };
  for (const provider of ["google", "apple"]) {
    const output = externalPlaceLink(provider, place);
    const url = new URL(output.href);
    assert.equal(output.directions, false);
    assert.equal(
      url.searchParams.get(provider === "apple" ? "q" : "query"),
      "A&B clinic, Sector 10, Noida",
    );
    assert.equal(output.href.includes("MAP123"), false);
  }
});
test("rejects invalid coordinates and allows a search when location is shared", () => {
  assert.equal(
    externalPlaceLink("google", { position: { lat: 999, lng: 77 } }),
    null,
  );
  assert.equal(externalAreaLink("apple", { lat: 28, lng: NaN }), null);
  const link = externalPlaceLink(
    "google",
    { position: { lat: 28, lng: 77 } },
    "search",
  );
  assert.equal(new URL(link.href).searchParams.get("query"), "28,77");
  assert.equal(link.directions, false);
});
test("external area fallback preserves center and zoom", () => {
  const google = new URL(
    externalAreaLink("google", { lat: 28.5, lng: 77.3 }, 12),
  );
  const apple = new URL(
    externalAreaLink("apple", { lat: 28.5, lng: 77.3 }, 12),
  );
  assert.equal(google.searchParams.get("center"), "28.5,77.3");
  assert.equal(google.searchParams.get("zoom"), "12");
  assert.equal(google.searchParams.get("map_action"), "map");
  assert.equal(apple.searchParams.get("ll"), "28.5,77.3");
  assert.equal(apple.searchParams.get("z"), "12");
});
