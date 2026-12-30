# Old Touch encrypted chat pilot

## What is protected
The updated client signs every payload (ES256) and encrypts it using the JOSE General JWE JSON format (ECDH-ES+A256KW, A256GCM). A fresh content key is wrapped to every active, trusted device in the conversation. Attachments use a separate random AES-256-GCM key, included only in the encrypted signed message. Message ID, sender and conversation are authenticated inside the signature. Location coordinates and attachment paths are part of the encrypted payload. Private P-256 keys are non-extractable Web Crypto keys stored in IndexedDB, scoped to the signed-in account. No private keys are uploaded.

The server still sees participant IDs, timing, group membership, media object path, and approximate ciphertext size. Existing plaintext history is not magically protected. Initial device trust is trust-on-first-use: compare the full security codes out of band to detect first-contact substitution. Additional devices require explicit trust. Removing a device prevents future messages from being encrypted to it; it does not erase copies already held by it. New devices do not automatically gain access to historical messages. Browser data clearing can permanently lose old encrypted messages. No server-side recovery, forward secrecy, post-compromise security or external cryptographic audit is provided. A compromised client, malicious web deployment, or device compromise is outside the guarantees.

## Release gates
1. Run unit tests, typecheck and production/mobile builds.
2. Apply the additive pilot migration to a test project or controlled preview. Review table grants, RLS for the public-key directory and storage ACLs.
3. Use two disposable accounts, multiple browsers and a physical Android device. Test text, group messages, images, GIFs, audio, locations, rapid sends, offline recovery, revocation, device changes, and account deletion. Inspect message and storage records for ciphertext only. Confirm that unauthorized accounts cannot access the private data and old messages are clearly marked.
4. Arrange an independent security review and address findings. Test browser/Android key persistence and consider a vetted recovery and ratcheting protocol before wider rollout.
5. Release updated clients. Then enforce encrypted-only writes (below) so old APKs cannot continue to send plaintext. Communicate that those clients must update before sending messages.

Do not run the cutover until the updated clients have passed integration tests. Preserve existing message rows; do not claim historical messages are encrypted.

```sql
-- Reject new plaintext message rows; existing rows remain readable.
alter table public.social_messages add constraint direct_encrypted_only
  check (encrypted_payload is not null) not valid;
alter table public.chat_group_messages add constraint group_encrypted_only
  check (encrypted_payload is not null) not valid;
-- Reject plaintext uploads; keep existing objects readable.
update storage.buckets
set allowed_mime_types = array['application/octet-stream']
where id = 'old-touch-chat-media';
```

A schema constraint cannot verify that arbitrary payloads are valid ciphertext; the app must encrypt before upload, and recipients must validate both encryption and signature. The server must never log plaintext or decryption keys. No message search term is sent to the server; the pilot searches only chat names and the loaded, decrypted messages in the open chat.
