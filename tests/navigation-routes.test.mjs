import assert from "node:assert/strict";
import test from "node:test";
import { activeMobileTab, isAuthRoute } from "../src/lib/navigation-routes.ts";

test("each of the five primary destinations is selected exactly", () => {
  for (const route of [
    "/",
    "/social",
    "/emergency",
    "/social-messages",
    "/profile",
  ])
    assert.equal(activeMobileTab(route), route);
});
test("related screens keep their parent tab", () => {
  for (const route of [
    "/social-profile",
    "/community",
    "/host-event",
    "/host-event/details",
  ])
    assert.equal(activeMobileTab(route), "/social");
  for (const route of [
    "/emergency/contact",
    "/emergency/contacts",
    "/emergency/",
  ])
    assert.equal(activeMobileTab(route), "/emergency");
  for (const route of [
    "/near-me",
    "/healthy-food",
    "/book-a-cab",
    "/notifications",
  ])
    assert.equal(activeMobileTab(route), "/");
});
test("matching is segment-based and auth routes remain outside nav", () => {
  assert.equal(activeMobileTab("/social-messages/"), "/social-messages");
  assert.equal(activeMobileTab("/socialized"), "/");
  for (const route of [
    "/login",
    "/signup/",
    "/reset-password",
    "/forgot-password",
    "/setup",
  ])
    assert.equal(isAuthRoute(route), true);
  assert.equal(isAuthRoute("/emergency"), false);
});
