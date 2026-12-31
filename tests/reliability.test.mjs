import { test } from "node:test";
import assert from "node:assert/strict";
import { readPlaces } from "../src/lib/mappls-results.ts";
import { readDraft, writeDraft, clearDrafts } from "../src/lib/session-drafts.ts";
test("reads a pin-only nearby result and normalizes phone and distance", () => {
  const [p] = readPlaces({
    suggestedLocations: [
      { eLoc: "ABC123", placeName: "Test clinic", distance: 500, mobileNo: "1234567890" },
    ],
  });
  assert.equal(p.pin, "ABC123");
  assert.equal(p.distanceKm, 0.5);
  assert.equal(p.phone, "1234567890");
  assert.equal(p.position, null);
});
test("accepts nested results and removes duplicate places", () => {
  const row = { name: "Test", lat: 28, lng: 77 };
  assert.equal(readPlaces({ data: { results: [row, row] } }).length, 1);
});
test("keeps empty result distinct from errors and never exposes raw provider secrets", () => {
  assert.deepEqual(readPlaces({ suggestedLocations: [] }), []);
  assert.throws(
    () => readPlaces({ error: "Passport invalid-responsecode:401 SECRET" }),
    (e) => !e.message.includes("SECRET") && /access/.test(e.message),
  );
  assert.throws(() => readPlaces({ error: "429 quota" }), /busy/);
});
test("ignores impossible coordinates and unsupported entries", () => {
  assert.deepEqual(readPlaces([{ placeName: "bad", latitude: 100, longitude: 0 }]), []);
});
test("drafts stay separate per account and conversation and clear on sign-out", () => {
  const values = new Map();
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: {
      get length() {
        return values.size;
      },
      key: (i) => [...values.keys()][i],
      getItem: (k) => values.get(k),
      setItem: (k, v) => values.set(k, v),
      removeItem: (k) => values.delete(k),
    },
  });
  assert.equal(writeDraft("one", "message:two", "hello"), true);
  assert.equal(readDraft("one", "message:two"), "hello");
  assert.equal(readDraft("two", "message:two"), "");
  assert.equal(readDraft("one", "message:three"), "");
  clearDrafts();
  assert.equal(readDraft("one", "message:two"), "");
});
test("reads JSON-encoded plugin responses and nested errors", () => {
  const row = { mapplsPin: "ABC123", placeName: "Clinic", latitude: "28.5", longitude: "77.3" };
  assert.equal(readPlaces(JSON.stringify({ response: { results: [row] } }))[0].pin, "ABC123");
  assert.throws(
    () => readPlaces({ error: { statusCode: 403, message: "private credential" } }),
    (e) => /access/.test(e.message) && !e.message.includes("private credential"),
  );
  assert.throws(() => readPlaces({ responseCode: 400, results: [] }), /rejected/);
  assert.deepEqual(readPlaces({ responseCode: 204 }), []);
});
import { mapplsNearbyLink } from "../src/lib/mappls-links.ts";
test("Mappls fallback keeps the selected category and coordinates", () => {
  assert.equal(
    mapplsNearbyLink("HLSHSP", { lat: 28.5, lng: 77.3 }),
    "https://mappls.com/hospitals/near/28.5,77.3",
  );
  assert.equal(
    mapplsNearbyLink("vegetarian restaurant", { lat: 28.5, lng: 77.3 }),
    "https://mappls.com/vegetarian%20restaurant/near/28.5,77.3",
  );
  assert.equal(mapplsNearbyLink("FODRES"), "https://mappls.com/");
});
import { getCurrentPosition } from "../src/lib/nearby.ts";
test("geolocation retries with GPS after a network fix fails, but not after permission denial", async () => {
  const prevNavigator = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  const prevWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const calls = [];
  try {
    Object.defineProperty(globalThis, "window", { configurable: true, value: globalThis });
    Object.defineProperty(globalThis, "navigator", {
      configurable: true,
      value: {
        geolocation: {
          getCurrentPosition(ok, fail, opts) {
            calls.push(opts.enableHighAccuracy);
            if (opts.enableHighAccuracy) ok({ coords: { latitude: 28.5, longitude: 77.3 } });
            else fail({ code: 3 });
          },
        },
      },
    });
    assert.equal((await getCurrentPosition()).coords.latitude, 28.5);
    assert.deepEqual(calls, [false, true]);
    globalThis.navigator.geolocation.getCurrentPosition = (_ok, fail) => {
      calls.push("denied");
      fail({ code: 1 });
    };
    await assert.rejects(getCurrentPosition(), (e) => e.code === 1);
    assert.deepEqual(calls, [false, true, "denied"]);
  } finally {
    if (prevNavigator) Object.defineProperty(globalThis, "navigator", prevNavigator);
    else delete globalThis.navigator;
    if (prevWindow) Object.defineProperty(globalThis, "window", prevWindow);
    else delete globalThis.window;
  }
});
