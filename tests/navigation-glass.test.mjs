import assert from "node:assert/strict";
import test from "node:test";
import { glideRect, NAVIGATION_GLIDE_MS } from "../src/lib/navigation-glass.ts";

const home = { x: 8, y: 0, w: 84, h: 54 };
const map = { x: 184, y: 0, w: 88, h: 54 };
const desktop = { x: 0, y: 200, w: 184, h: 48 };

test("glide starts at the previous tab and settles in 580ms", () => {
  assert.equal(NAVIGATION_GLIDE_MS, 580);
  assert.deepEqual(glideRect(home, map, 0).rect, home);
  assert.deepEqual(glideRect(home, map, 580), { rect: map, complete: true });
  assert.deepEqual(glideRect(home, map, 800).rect, map);
});
test("rapid retarget starts from the displayed geometry without a jump", () => {
  const partial = glideRect(home, map, 160).rect;
  assert.ok(partial.x > home.x && partial.x < map.x);
  assert.deepEqual(glideRect(partial, desktop, 0).rect, partial);
  assert.deepEqual(glideRect(partial, desktop, 580).rect, desktop);
});
test("reduced motion snaps and negative elapsed time does not extrapolate", () => {
  assert.deepEqual(glideRect(home, desktop, 0, true).rect, desktop);
  assert.deepEqual(glideRect(home, map, -20).rect, home);
});
