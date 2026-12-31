import test from "node:test";
import assert from "node:assert/strict";
import { getNativePosition, describeLocationError } from "../src/lib/nearby.ts";

const denied = { location: "prompt", coarseLocation: "prompt" };
const approx = { location: "denied", coarseLocation: "granted" };
const position = { coords: { latitude: 28.5, longitude: 77.3 } };
test("native location waits for user permission and accepts approximate location", async () => {
  const events = [];
  let grant;
  const plugin = {
    checkPermissions: async () => denied,
    requestPermissions: async (options) => {
      events.push(options);
      return new Promise((resolve) => {
        grant = resolve;
      });
    },
    getCurrentPosition: async (options) => {
      events.push(options);
      return position;
    },
  };
  const pending = getNativePosition(plugin);
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(events, [{ permissions: ["location"] }]);
  grant(approx);
  assert.deepEqual(await pending, position);
  assert.equal(events[1].enableHighAccuracy, false);
});
test("denied native permission does not collect any coordinates", async () => {
  let reads = 0;
  await assert.rejects(
    getNativePosition({
      checkPermissions: async () => denied,
      requestPermissions: async () => ({ location: "denied", coarseLocation: "denied" }),
      getCurrentPosition: async () => {
        reads++;
        return position;
      },
    }),
    (error) => error.code === 1,
  );
  assert.equal(reads, 0);
  assert.match(describeLocationError({ code: "OS-PLUG-GLOC-0003" }), /Allow it in phone settings/);
});
test("native timeout retries once but already granted permission is not requested again", async () => {
  const calls = [];
  const plugin = {
    checkPermissions: async () => ({ location: "granted", coarseLocation: "granted" }),
    requestPermissions: async () => {
      throw new Error("unexpected permission prompt");
    },
    getCurrentPosition: async (options) => {
      calls.push(options);
      if (calls.length === 1) throw { code: "OS-PLUG-GLOC-0010" };
      return position;
    },
  };
  assert.deepEqual(await getNativePosition(plugin), position);
  assert.equal(calls.length, 2);
  assert.equal(calls[1].maximumAge, 0);
});
