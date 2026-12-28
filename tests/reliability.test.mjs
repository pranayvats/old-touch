import { test } from "node:test";
import assert from "node:assert/strict";
import { readPlaces } from "../src/lib/mappls-results.ts";
import { readDraft, writeDraft, clearDrafts } from "../src/lib/session-drafts.ts";
test("reads a pin-only nearby result and normalizes phone and distance", () => {
 const [p] = readPlaces({ suggestedLocations: [{ eLoc: "ABC123", placeName: "Test clinic", distance: 500, mobileNo: "1234567890" }] });
 assert.equal(p.pin, "ABC123"); assert.equal(p.distanceKm, 0.5); assert.equal(p.phone, "1234567890"); assert.equal(p.position, null);
});
test("accepts nested results and removes duplicate places", () => {
 const row = { name: "Test", lat: 28, lng: 77 };
 assert.equal(readPlaces({ data: { results: [row, row] } }).length, 1);
});
test("keeps empty result distinct from errors and never exposes raw provider secrets", () => {
 assert.deepEqual(readPlaces({ suggestedLocations: [] }), []);
 assert.throws(() => readPlaces({ error: "Passport invalid-responsecode:401 SECRET" }), e => !e.message.includes("SECRET") && /access/.test(e.message));
 assert.throws(() => readPlaces({ error: "429 quota" }), /busy/);
});
test("ignores impossible coordinates and unsupported entries", () => {
 assert.deepEqual(readPlaces([{ placeName: "bad", latitude: 100, longitude: 0 }]), []);
});
test("drafts stay separate per account and conversation and clear on sign-out", () => {
 const values=new Map();
 Object.defineProperty(globalThis,"sessionStorage",{configurable:true,value:{get length(){return values.size},key:i=>[...values.keys()][i],getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)}});
 assert.equal(writeDraft("one","message:two","hello"),true);
 assert.equal(readDraft("one","message:two"),"hello");
 assert.equal(readDraft("two","message:two"),"");
 assert.equal(readDraft("one","message:three"),"");
 clearDrafts(); assert.equal(readDraft("one","message:two"),"");
});
