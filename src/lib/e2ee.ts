// Standard JOSE envelopes: JWS ES256 inside multi-recipient JWE ECDH-ES+A256KW/A256GCM.
// No private keys are exported or sent to the server.
import {
  CompactSign,
  compactVerify,
  decodeProtectedHeader,
  exportJWK,
  generateKeyPair,
  GeneralEncrypt,
  generalDecrypt,
  importJWK,
  base64url,
  type GeneralJWE,
  type JWK,
} from "jose";

export type PublicKey = { kty: "EC"; crv: "P-256"; x: string; y: string };
export type Device = {
  id: string;
  user_id: string;
  encryption_key: PublicKey;
  signing_key: PublicKey;
  revoked_at: string | null;
};
export type Identity = {
  device: Device;
  encryption: CryptoKey;
  signing: CryptoKey;
};
export type Kind = "text" | "image" | "gif" | "audio" | "location";
export type Context = { id: string; sender: string; conversation: string };
export type Payload = Context & {
  version: 1;
  kind: Kind;
  content: string;
  attachment?: { path: string; key: string; iv: string; mime: string };
  latitude?: number;
  longitude?: number;
};
const enc = new TextEncoder();
const dec = new TextDecoder();
const KEY_ALG = "ECDH-ES+A256KW";
const CONTENT_ALG = "A256GCM";
const SIGN_ALG = "ES256";
const publicOnly = (key: JWK): PublicKey => {
  if (key.kty !== "EC" || key.crv !== "P-256" || !key.x || !key.y)
    throw new Error("Invalid device key");
  return { kty: "EC", crv: "P-256", x: key.x, y: key.y };
};
export async function newIdentity(user: string): Promise<Identity> {
  const [e, s] = await Promise.all([
    generateKeyPair(KEY_ALG),
    generateKeyPair(SIGN_ALG),
  ]);
  return {
    device: {
      id: crypto.randomUUID(),
      user_id: user,
      encryption_key: publicOnly(await exportJWK(e.publicKey)),
      signing_key: publicOnly(await exportJWK(s.publicKey)),
      revoked_at: null,
    },
    encryption: e.privateKey,
    signing: s.privateKey,
  };
}
export async function fingerprint(device: Device): Promise<string> {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    enc.encode(
      JSON.stringify([
        device.user_id,
        device.id,
        ...Object.values(publicOnly(device.encryption_key)),
        ...Object.values(publicOnly(device.signing_key)),
      ]),
    ),
  );
  return Array.from(new Uint8Array(bytes), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
export const conversationId = (group: boolean, me: string, other: string) =>
  group ? "group:" + other : "direct:" + [me, other].sort().join(":");
export async function seal(
  payload: Payload,
  identity: Identity,
  recipients: Device[],
): Promise<GeneralJWE> {
  if (
    payload.sender !== identity.device.user_id ||
    !recipients.some((d) => d.id === identity.device.id) ||
    recipients.length > 100 ||
    recipients.length === 0 ||
    recipients.some((d) => d.revoked_at)
  )
    throw new Error("Device list is incomplete.");
  const unique = new Set(recipients.map((d) => d.id));
  if (unique.size !== recipients.length)
    throw new Error("Duplicate device keys.");
  const signed = await new CompactSign(enc.encode(JSON.stringify(payload)))
    .setProtectedHeader({
      alg: SIGN_ALG,
      kid: identity.device.id,
      typ: "old-touch-message-v1",
    })
    .sign(identity.signing);
  const jwe = new GeneralEncrypt(enc.encode(signed)).setProtectedHeader({
    enc: CONTENT_ALG,
    typ: "old-touch-message-v1",
  });
  for (const d of recipients) {
    jwe
      .addRecipient(await importJWK(publicOnly(d.encryption_key), KEY_ALG))
      .setUnprotectedHeader({ alg: KEY_ALG, kid: d.id });
  }
  return jwe.encrypt();
}
export async function unseal(
  envelope: GeneralJWE,
  identity: Identity,
  context: Context,
  trusted: Device[],
): Promise<Payload> {
  if (!Array.isArray(envelope.recipients) || envelope.recipients.length > 100)
    throw new Error("Invalid encrypted message.");
  const recipients = envelope.recipients.filter(
    (r) => r.header?.kid === identity.device.id,
  );
  if (recipients.length !== 1)
    throw new Error("Message was not encrypted to this device.");
  const { plaintext, protectedHeader } = await generalDecrypt(
    { ...envelope, recipients },
    identity.encryption,
    {
      keyManagementAlgorithms: [KEY_ALG],
      contentEncryptionAlgorithms: [CONTENT_ALG],
    },
  );
  if (protectedHeader?.typ !== "old-touch-message-v1")
    throw new Error("Unknown message format.");
  const signed = dec.decode(plaintext);
  const header = decodeProtectedHeader(signed);
  const sender = trusted.find(
    (d) => d.id === header.kid && d.user_id === context.sender,
  );
  if (
    !sender ||
    header.typ !== "old-touch-message-v1" ||
    header.alg !== SIGN_ALG
  )
    throw new Error("Sender device is not trusted.");
  const { payload } = await compactVerify(
    signed,
    await importJWK(publicOnly(sender.signing_key), SIGN_ALG),
    { algorithms: [SIGN_ALG] },
  );
  const p: Payload = JSON.parse(dec.decode(payload));
  if (
    p.version !== 1 ||
    p.id !== context.id ||
    p.sender !== context.sender ||
    p.conversation !== context.conversation ||
    !["text", "image", "gif", "audio", "location"].includes(p.kind) ||
    typeof p.content !== "string" ||
    p.content.length > 5000
  )
    throw new Error("Invalid message context.");
  if (
    p.kind === "location" &&
    (!Number.isFinite(p.latitude) ||
      !Number.isFinite(p.longitude) ||
      Math.abs(p.latitude!) > 90 ||
      Math.abs(p.longitude!) > 180)
  )
    throw new Error("Invalid location.");
  if (["image", "gif", "audio"].includes(p.kind) !== !!p.attachment)
    throw new Error("Invalid attachment.");
  return p;
}
export async function encryptAttachment(
  file: Blob,
  context: Context,
  path: string,
) {
  const raw = crypto.getRandomValues(new Uint8Array(32));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, [
    "encrypt",
  ]);
  const ciphertext = await crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv,
      additionalData: enc.encode(
        JSON.stringify([
          context.id,
          context.sender,
          context.conversation,
          path,
        ]),
      ),
    },
    key,
    await file.arrayBuffer(),
  );
  const attachment = {
    path,
    key: base64url.encode(raw),
    iv: base64url.encode(iv),
    mime: file.type.split(";")[0] ?? "",
  };
  raw.fill(0);
  return {
    attachment,
    ciphertext: new Blob([ciphertext], { type: "application/octet-stream" }),
  };
}
export async function decryptAttachment(
  blob: Blob,
  payload: Payload,
): Promise<Blob> {
  const a = payload.attachment;
  if (
    !a ||
    !/^(image\/(jpeg|png|webp|gif)|audio\/(webm|ogg|mp4|mpeg|wav))$/.test(
      a.mime,
    )
  )
    throw new Error("Unsupported encrypted attachment.");
  const key = await crypto.subtle.importKey(
    "raw",
    new Uint8Array(base64url.decode(a.key)),
    "AES-GCM",
    false,
    ["decrypt"],
  );
  const plain = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: new Uint8Array(base64url.decode(a.iv)),
      additionalData: enc.encode(
        JSON.stringify([
          payload.id,
          payload.sender,
          payload.conversation,
          a.path,
        ]),
      ),
    },
    key,
    await blob.arrayBuffer(),
  );
  return new Blob([plain], { type: a.mime });
}
