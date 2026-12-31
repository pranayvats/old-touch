import { test } from "node:test";
import assert from "node:assert/strict";
import {
  newIdentity,
  fingerprint,
  seal,
  unseal,
  conversationId,
  encryptAttachment,
  decryptAttachment,
} from "../src/lib/e2ee.ts";

const alice = await newIdentity("alice");
const bob = await newIdentity("bob");
const bobPhone = await newIdentity("bob");
const carol = await newIdentity("carol");
const attacker = await newIdentity("attacker");
const context = {
  id: crypto.randomUUID(),
  sender: "alice",
  conversation: conversationId(false, "alice", "bob"),
};
const msg = { ...context, version: 1, kind: "text", content: "This is a private message." };
const trusted = [alice.device, bob.device, bobPhone.device, carol.device];

test("private device keys cannot be exported", async () => {
  assert.equal(alice.encryption.extractable, false);
  assert.equal(alice.signing.extractable, false);
  await assert.rejects(crypto.subtle.exportKey("jwk", alice.encryption));
  assert.equal("d" in alice.device.encryption_key, false);
  assert.equal("d" in alice.device.signing_key, false);
  assert.equal((await fingerprint(alice.device)).length, 64);
  assert.notEqual(await fingerprint(bob.device), await fingerprint(bobPhone.device));
});
test("direct message decrypts on sender and both recipient devices, not on another account", async () => {
  const envelope = await seal(msg, alice, [alice.device, bob.device, bobPhone.device]);
  assert.ok(!JSON.stringify(envelope).includes(msg.content));
  for (const device of [alice, bob, bobPhone])
    assert.deepEqual(await unseal(envelope, device, context, trusted), msg);
  await assert.rejects(unseal(envelope, carol, context, trusted));
  await assert.rejects(unseal(envelope, attacker, context, trusted));
});
test("group message decrypts for each intended participant", async () => {
  const group = { ...msg, conversation: conversationId(true, "alice", "group-1") };
  const envelope = await seal(group, alice, trusted);
  for (const device of [alice, bob, bobPhone, carol])
    assert.deepEqual(await unseal(envelope, device, group, trusted), group);
  await assert.rejects(unseal(envelope, attacker, group, trusted));
});
test("tampering, unknown sender keys and replay into another chat fail", async () => {
  const envelope = await seal(msg, alice, [alice.device, bob.device]);
  const tampered = structuredClone(envelope);
  tampered.ciphertext = (tampered.ciphertext[0] === "a" ? "b" : "a") + tampered.ciphertext.slice(1);
  await assert.rejects(unseal(tampered, bob, context, trusted));
  await assert.rejects(unseal(envelope, bob, { ...context, id: crypto.randomUUID() }, trusted));
  await assert.rejects(unseal(envelope, bob, { ...context, conversation: "group:other" }, trusted));
  await assert.rejects(unseal(envelope, bob, { ...context, sender: "carol" }, trusted));
  await assert.rejects(unseal(envelope, bob, context, [bob.device]));
});
test("cannot send to revoked devices or forge another sender", async () => {
  await assert.rejects(seal(msg, alice, [alice.device, { ...bob.device, revoked_at: "now" }]));
  await assert.rejects(seal({ ...msg, sender: "bob" }, alice, [alice.device, bob.device]));
});
test("media is encrypted before upload and only decrypts with signed payload key and matching context", async () => {
  for (const mime of ["image/png", "image/gif", "audio/webm"]) {
    const file = new Blob(["private media data"], { type: mime });
    const { attachment, ciphertext } = await encryptAttachment(
      file,
      context,
      "direct/alice/bob/media.enc",
    );
    assert.equal(ciphertext.type, "application/octet-stream");
    assert.notEqual(await ciphertext.text(), await file.text());
    const payload = {
      ...msg,
      kind: mime.startsWith("audio") ? "audio" : mime === "image/gif" ? "gif" : "image",
      attachment,
    };
    const wire = await seal(payload, alice, [alice.device, bob.device]);
    const opened = await unseal(wire, bob, context, trusted);
    assert.equal(await (await decryptAttachment(ciphertext, opened)).text(), await file.text());
    await assert.rejects(decryptAttachment(ciphertext, { ...opened, id: "wrong" }));
    const bad = new Uint8Array(await ciphertext.arrayBuffer());
    bad[0] ^= 1;
    await assert.rejects(decryptAttachment(new Blob([bad]), opened));
  }
});
test("shared coordinates are only inside ciphertext", async () => {
  const p = {
    ...msg,
    kind: "location",
    latitude: 28.123456,
    longitude: 77.654321,
    content: "Location",
  };
  const wire = await seal(p, alice, [alice.device, bob.device]);
  assert.ok(!JSON.stringify(wire).includes("28.123456"));
  assert.deepEqual(await unseal(wire, bob, context, trusted), p);
});
