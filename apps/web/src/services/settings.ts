import Dexie, { type Table } from "dexie";
import { db } from "./db";
import { desktop } from "./desktop";
import { keys, identity, configSchema } from "../features/ai/providers";
import type { MailRequest } from "./mail";

export type Profile = {
  provider: "gmail" | "smtp" | "local";
  from: string;
  to: string;
  server: MailRequest["server"];
};
type Settings = {
  prefs: Record<string, string>;
  tokens: Record<string, string>;
  mail?: Profile;
};
type Sealed = { iv: string; data: string };
type Device = { id: string; key: CryptoKey; route?: Sealed; cache?: Sealed };
const vault = new Dexie("templora-connections") as Dexie & {
  profiles: Table<Device, string>;
};
vault.version(1).stores({ profiles: "" });
export const localService =
  !desktop && ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
export let storageMode = localService ? "Local JSON" : "Browser";
export let warning = "";
export let savedMail: Profile | undefined;
const encode = (bytes: Uint8Array) => {
  let result = "";
  for (let i = 0; i < bytes.length; i += 8192)
    result += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(result);
};
const decode = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function seal(key: CryptoKey, value: unknown): Promise<Sealed> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(JSON.stringify(value)),
  );
  return { iv: encode(iv), data: encode(new Uint8Array(cipher)) };
}
async function open<T>(key: CryptoKey, value: Sealed): Promise<T> {
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: decode(value.iv) },
    key,
    decode(value.data),
  );
  return JSON.parse(new TextDecoder().decode(plain));
}
async function device() {
  const saved = await vault.profiles.get("default");
  if (saved) return saved;
  const next: Device = {
    id: Array.from(crypto.getRandomValues(new Uint8Array(32)), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join(""),
    key: await crypto.subtle.generateKey(
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"],
    ),
  };
  await vault.profiles.add(next, "default");
  return next;
}
async function request(
  id: string,
  uri?: string,
  value?: Sealed,
): Promise<Sealed | null> {
  const response = await fetch("/__templora/settings", {
    method: "POST",
    credentials: "omit",
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
    headers: { "Content-Type": "application/json", "X-Templora-Settings": "1" },
    body: JSON.stringify({ id, uri, value }),
  });
  if (
    !response.ok ||
    !response.headers.get("content-type")?.includes("application/json")
  )
    throw Error(
      response.status === 400
        ? "Check the MongoDB URL and supported options."
        : uri
          ? "MongoDB unavailable. Check credentials, network access and database permissions."
          : "Local settings service unavailable. Check the Studio server and file permissions.",
    );
  return (await response.json()).value;
}
async function read(d: Device, uri?: string): Promise<Settings> {
  const stored = localService ? await request(d.id, uri) : d.cache;
  if (stored) return open<Settings>(d.key, stored);
  if (d.cache)
    throw Error(
      "Settings file missing. Use Settings to restore the encrypted cache.",
    );
  return {
    prefs: Object.fromEntries(
      (await db.prefs.toArray()).map((r) => [r.key, r.value]),
    ),
    tokens: {},
  };
}
async function restore(data: Settings) {
  keys.clear();
  for (const [name, value] of Object.entries(data.prefs)) {
    if (!name.startsWith("provider/")) continue;
    const id = identity(configSchema.parse(JSON.parse(value)));
    if (data.tokens[id]) keys.set(id, data.tokens[id]);
  }
  savedMail = data.mail;
  await db.transaction("rw", db.prefs, async () => {
    await db.prefs.clear();
    await db.prefs.bulkPut(
      Object.entries(data.prefs).map(([key, value]) => ({ key, value })),
    );
  });
}
function lock<T>(task: () => Promise<T>) {
  return navigator.locks
    ? navigator.locks.request("templora-settings", task)
    : task();
}
export async function initialize() {
  try {
    await lock(async () => {
      const d = await vault.profiles.get("default");
      if (!d) return;
      if (d.route) storageMode = "MongoDB";
      try {
        await restore(
          await read(
            d,
            d.route ? await open<string>(d.key, d.route) : undefined,
          ),
        );
      } catch {
        if (d.cache) await restore(await open<Settings>(d.key, d.cache));
        warning =
          "Settings storage unavailable. Using the last local copy. Check Settings before saving.";
      }
    });
  } catch {
    warning = "Could not unlock saved connections in this browser.";
  }
}
export function saveSettings(
  mutate: (data: Settings) => void,
  destination?: string,
) {
  return lock(async () => {
    const d = await device();
    const uri = d.route ? await open<string>(d.key, d.route) : undefined;
    const next = destination === undefined ? uri : destination || undefined;
    const data =
      destination !== undefined && d.cache
        ? await open<Settings>(d.key, d.cache)
        : await read(d, uri);
    mutate(data);
    const value = await seal(d.key, data);
    if (localService) await request(d.id, next, value);
    await vault.profiles.put(
      { ...d, route: next ? await seal(d.key, next) : undefined, cache: value },
      "default",
    );
    await restore(data);
    storageMode = next ? "MongoDB" : localService ? "Local JSON" : "Browser";
    warning = "";
  });
}
export const preference = (key: string, value: string) =>
  saveSettings((data) => {
    data.prefs[key] = value;
  });
export async function testMongo(uri: string) {
  if (!uri) throw Error("Enter a MongoDB connection URL.");
  await request((await device()).id, uri);
}
