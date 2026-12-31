import { test } from "node:test";
import assert from "node:assert/strict";
import { APP_AUTH_CALLBACK, APP_RESET_CALLBACK, readAuthCallback } from "../src/lib/auth-links.ts";

test("accepts only Old Touch's code callbacks", () => {
  assert.deepEqual(readAuthCallback(APP_AUTH_CALLBACK + "?code=one"), {
    code: "one",
    recovery: false,
  });
  assert.deepEqual(readAuthCallback(APP_RESET_CALLBACK + "?code=two"), {
    code: "two",
    recovery: true,
  });
  for (const url of [
    "https://old-touch.vercel.app/login?code=one",
    "in.pranayvats.oldtouch://evil/callback?code=one",
    "in.pranayvats.oldtouch://auth/other?code=one",
    "not a URL",
  ])
    assert.equal(readAuthCallback(url), null);
});
test("rejects token injection, duplicate codes and provider errors", () => {
  for (const suffix of [
    "#access_token=secret",
    "?code=",
    "?code=one&code=two",
    "?error=access_denied",
    "#error_code=denied",
  ])
    assert.deepEqual(readAuthCallback(APP_AUTH_CALLBACK + suffix), { error: true });
});
