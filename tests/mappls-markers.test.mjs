import test from "node:test";
import assert from "node:assert/strict";
import { planMapMarkers, markerLabel } from "../src/lib/mappls-markers.ts";
import { readPlaces } from "../src/lib/mappls-results.ts";

test("pins Mappls search results even when only an eLoc is returned", () => {
  const results = readPlaces({
    suggestedLocations: [
      {
        placeName: "Hospital A",
        placeAddress: "Noida",
        mapplsPin: "ABC123",
        latitude: 28.5,
        longitude: 77.3,
      },
      { placeName: "Hospital B", placeAddress: "Sector 18", eLoc: "XYZ456" },
    ],
  });
  const plan = planMapMarkers(results);
  assert.deepEqual(
    plan.coordinateMarkers.map(({ index, position }) => ({ index, position })),
    [{ index: 1, position: { lat: 28.5, lng: 77.3 } }],
  );
  assert.deepEqual(
    plan.pinMarkers.map(({ index, pin }) => ({ index, pin })),
    [{ index: 2, pin: "XYZ456" }],
  );
  assert.match(plan.pinMarkers[0].popupHtml, /Hospital B/);
});
test("does not fake coordinates for a pin or plot invalid records", () => {
  const base = { name: "Hospital", address: "", phone: null, distanceKm: null };
  const plan = planMapMarkers([
    { ...base, id: "bad", position: { lat: 100, lng: 77 }, pin: "invalid" },
    { ...base, id: "pin", position: null, pin: "ABC123" },
    { ...base, id: "dupe", position: null, pin: "abc123" },
  ]);
  assert.equal(plan.coordinateMarkers.length, 0);
  assert.equal(plan.pinMarkers.length, 1);
  assert.equal(plan.pinMarkers[0].index, 2);
});
test("the popup treats untrusted names and addresses as text", () => {
  const plan = planMapMarkers([
    {
      id: "p",
      name: "<img src=x onerror=alert(1)>",
      address: "A & B <script>",
      position: { lat: 0, lng: 0 },
      pin: "",
      phone: null,
      distanceKm: null,
    },
  ]);
  const popup = plan.coordinateMarkers[0].popupHtml;
  assert.ok(!popup.includes("<img"));
  assert.ok(!popup.includes("<script>"));
  assert.ok(popup.includes("&lt;img"));
  assert.ok(popup.includes("A &amp; B"));
  assert.match(markerLabel(2), />2<\/span>/);
});
test("each category uses its own set of results and an empty result clears the plan", () => {
  const hospitals = readPlaces([{ name: "Hospital", eLoc: "ABC123" }]);
  const pharmacies = readPlaces([{ name: "Pharmacy", eLoc: "XYZ456" }]);
  assert.equal(planMapMarkers(hospitals).pinMarkers[0].pin, "ABC123");
  assert.equal(planMapMarkers(pharmacies).pinMarkers[0].pin, "XYZ456");
  assert.deepEqual(planMapMarkers([]), {
    coordinateMarkers: [],
    pinMarkers: [],
  });
});
