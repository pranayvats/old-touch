import { supabase } from "@/lib/supabase";
import {
  fingerprint,
  newIdentity,
  type Device,
  type Identity,
} from "@/lib/e2ee";

const DB = "old-touch-encryption-v1";
const fields = "id,user_id,encryption_key,signing_key,revoked_at";
function db(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore("keys");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function read<T>(key: string): Promise<T | undefined> {
  const d = await db();
  try {
    return await new Promise((resolve, reject) => {
      const req = d.transaction("keys").objectStore("keys").get(key);
      req.onsuccess = () => resolve(req.result as T | undefined);
      req.onerror = () => reject(req.error);
    });
  } finally {
    d.close();
  }
}
async function write(key: string, value: unknown, add = false) {
  const d = await db();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = d.transaction("keys", "readwrite");
      const store = tx.objectStore("keys");
      if (add) store.add(value, key);
      else store.put(value, key);
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    d.close();
  }
}
export async function loadIdentity(user: string): Promise<Identity> {
  if (!crypto.subtle || !indexedDB)
    throw new Error(
      "This device cannot use encrypted chats. Try a newer browser.",
    );
  const key = "identity:" + user;
  let identity = await read<Identity>(key);
  if (!identity) {
    const generated = await newIdentity(user);
    try {
      await write(key, generated, true);
      identity = generated;
    } catch {
      identity = await read<Identity>(key);
      if (!identity)
        throw new Error("Could not save encryption keys on this device.");
    }
  }
  // Retry registration if a previous attempt failed after IndexedDB committed.
  let existing = await supabase
    .from("chat_devices")
    .select(fields)
    .eq("id", identity.device.id)
    .maybeSingle<Device>();
  if (existing.error) throw existing.error;
  if (!existing.data) {
    const inserted = await supabase
      .from("chat_devices")
      .insert(identity.device);
    if (inserted.error && inserted.error.code !== "23505") throw inserted.error;
    existing = await supabase
      .from("chat_devices")
      .select(fields)
      .eq("id", identity.device.id)
      .maybeSingle<Device>();
  }
  if (
    existing.error ||
    !existing.data ||
    existing.data.revoked_at ||
    (await fingerprint(existing.data)) !== (await fingerprint(identity.device))
  )
    throw new Error("This device key is no longer valid.");
  return identity;
}
export async function conversationUsers(
  user: string,
  chat: { id: string; group: boolean },
): Promise<string[]> {
  if (!chat.group) return [user, chat.id];
  const { data, error } = await supabase
    .from("chat_group_members")
    .select("user_id")
    .eq("group_id", chat.id);
  if (error) throw error;
  const ids = [...new Set((data ?? []).map((row) => row.user_id as string))];
  if (!ids.includes(user) || ids.length < 2)
    throw new Error("Group membership could not be verified.");
  return ids;
}
export type CheckedDevice = Device & { code: string; trusted: boolean };
type Pins = Record<string, string>;
async function pinOne(account: string, device: CheckedDevice) {
  const key = "pin:" + account + ":" + device.user_id + ":" + device.id;
  const existing = await read<string>(key);
  if (existing && existing !== device.code)
    throw new Error("A device key has changed. Do not send messages.");
  if (!existing) {
    try {
      await write(key, device.code, true);
    } catch {
      if ((await read<string>(key)) !== device.code)
        throw new Error("A device key has changed.");
    }
  }
}
export async function checkedDevices(
  account: string,
  users: string[],
): Promise<CheckedDevice[]> {
  const { data, error } = await supabase
    .from("chat_devices")
    .select(fields)
    .in("user_id", users);
  if (error) throw error;
  const devices = (data ?? []) as Device[];
  if (devices.length > 100) throw new Error("Too many devices in this chat.");
  const result: CheckedDevice[] = [];
  for (const user of users) {
    const list = await Promise.all(
      devices
        .filter((d) => d.user_id === user)
        .map(async (d) => ({
          ...d,
          code: await fingerprint(d),
          trusted: false,
        })),
    );
    // First contact is trust-on-first-use. Persist the snapshot atomically so
    // a second tab cannot silently accept a different first key set.
    const marker = "first:" + account + ":" + user;
    let initial = await read<Pins>(marker);
    if (!initial && list.length) {
      const snapshot = Object.fromEntries(list.map((d) => [d.id, d.code]));
      try {
        await write(marker, snapshot, true);
      } catch {
        /* another tab won */
      }
      initial = await read<Pins>(marker);
      if (!initial) throw new Error("Could not store device trust.");
    }
    for (const d of list) {
      const pinned = await read<string>(
        "pin:" + account + ":" + user + ":" + d.id,
      );
      d.trusted = (pinned ?? initial?.[d.id]) === d.code;
      result.push(d);
    }
  }
  return result;
}
export async function approveDevice(account: string, device: CheckedDevice) {
  const initial = await read<Pins>("first:" + account + ":" + device.user_id);
  if (initial?.[device.id] && initial[device.id] !== device.code)
    throw new Error("An existing device key was replaced. Do not trust it.");
  await pinOne(account, device);
}
export async function revokeDevice(account: string, id: string) {
  const { error } = await supabase
    .from("chat_devices")
    .update({ revoked_at: new Date().toISOString() })
    .eq("user_id", account)
    .eq("id", id)
    .is("revoked_at", null);
  if (error) throw error;
}

// On confirmed account deletion, erase locally retained private keys and trust records.
export async function forgetDeviceKeys(account: string) {
  if (!account || typeof indexedDB === "undefined") return;
  const d = await db();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = d.transaction("keys", "readwrite");
      const store = tx.objectStore("keys");
      const cursor = store.openCursor();
      cursor.onsuccess = () => {
        const item = cursor.result;
        if (!item) return;
        const name = String(item.key);
        if (
          name === "identity:" + account ||
          name.startsWith("first:" + account + ":") ||
          name.startsWith("pin:" + account + ":")
        )
          item.delete();
        item.continue();
      };
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    d.close();
  }
}
